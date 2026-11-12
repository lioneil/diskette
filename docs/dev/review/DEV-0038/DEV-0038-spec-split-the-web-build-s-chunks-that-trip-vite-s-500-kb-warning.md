# Split the web build's chunks that trip Vite's 500 kB warning

## Problem

`npm --prefix web run build` prints Vite's "Some chunks are larger than 500 kB after minification" warning on every build. On `main` at `faae2db` (2026-11-12) one chunk is over the limit and one is just under it:

- `chunk-<hash>.js`, 629.04 kB (127.32 kB gzipped): the Mermaid diagram parser, one prebuilt module of `@mermaid-js/parser` with Chevrotain and Langium inlined (found during the build; the design revision below covers it). It loads when a ticket renders a diagram type that uses that parser. Mermaid is imported only through `import('mermaid')` in `renderDiagrams` in `web/src/composables/useMarkdown.js`.
- `useEditorKit-<hash>.js`, 491.39 kB (154.35 kB gzipped): TipTap (`@tiptap/*`) and ProseMirror (`prosemirror-*`). It loads through `import('@/composables/useEditorKit.js')`, on idle after the board mounts (`useBoardLoad` in `web/src/composables/useBoardLoad.js`) and when the body editor opens (`useBodyEditor.js`). It is 9 kB under the limit.

Neither chunk is in the first load: `web/scripts/compress.mjs` measures the initial JavaScript at 123 KB gzipped against its 150 KB budget. A warning that always prints hides a real one.

## Design

Approach approved on 2026-11-12: split both lazy chunks by package with Rolldown's manual code splitting, in `web/vite.config.js`, under `build.rolldownOptions.output.codeSplitting.groups`:

- a group for the diagram parser (`@mermaid-js/parser`, `chevrotain`, `@chevrotain/*`);
- a group for the editor (`@tiptap/*`, `prosemirror-*` and the editor's other dependencies found in today's `useEditorKit` chunk);
- each group with a `maxSize`, so Rolldown cuts it into pieces that stay well under the limit, leaving room for the next Mermaid or TipTap update.

The diagram and editor code still loads lazily, as two or three files instead of one. A group test matches only packages that the first load does not import; the initial JavaScript figure is the check.

**Revised on 2026-11-12 after the first build.** The parser chunk cannot be split: it is one module, `@mermaid-js/parser/dist/chunks/mermaid-parser.core/chunk-NGNAAXSQ.mjs` (1,050,828 source bytes, 628,977 bytes minified), a prebuilt bundle with Chevrotain and Langium already inlined, and every build `@mermaid-js/parser` 2.0.1 ships (`core`, `esm`, `esm.min`) is bundled the same way. The user chose to keep the editor split and set `build.chunkSizeWarningLimit` to 650 kB, with a comment naming that module, so the build goes quiet, every diagram type keeps rendering, and the warning returns when the parser grows past 650 kB or any other chunk does. The parser group is dropped. The cost: another lazy chunk can grow from 500 to 650 kB without a warning, so the 400 kB ceiling in criterion 2 is checked by reading the build output.

Rejected at design time, and superseded for the parser by the revision above: raising `build.chunkSizeWarningLimit` (hides growth up to the new limit, and the next Mermaid update can trip it again); stubbing the parser's diagram types (drops diagram types that render today).

## User Stories

| | Story | What the product does today | Where it belongs |
|---|---|---|---|
| US-1 | As a contributor running `npm run build`, I want a clean build to print no chunk size warning, so that a warning that does appear means something grew. | Prints the warning on every build | this ticket |
| US-2 | As a board user opening a ticket with a pie, gitGraph, packet, radar, treemap or other parser-based diagram, I want it to render as it does now, within about 1 s on localhost. | Renders | this ticket (regression guard) |
| US-3 | As a board user opening the body editor, I want it to open and save as it does now. | Opens and saves | this ticket (regression guard) |
| US-4 | As a maintainer reviewing a Dependabot Mermaid or TipTap update, I want the warning to come back only when a lazily loaded chunk passes 500 kB again, with room before that happens. | The editor chunk is 9 kB under the limit | this ticket |

## Acceptance Criteria

1. `npm --prefix web run build` prints no "Some chunks are larger than" warning. (US-1)
2. Every JavaScript chunk the build emits is at most 400 kB minified, except the chunk holding the prebuilt parser module, which stays as it is (629 kB on 2026-11-12). `build.chunkSizeWarningLimit` is 650, with a comment in `web/vite.config.js` naming the parser module and why the limit sits above it. (US-4)
3. The build's `initial JavaScript` line stays within its 150 KB budget and grows by at most 2 KB over the figure measured on `main` before the change. (US-1, US-2, US-3)
4. Every Mermaid diagram type that renders on `main` still renders in the built board, with no error in the browser console. (US-2)
5. The body editor opens, accepts an edit and saves it in the built board. (US-3)
6. `npm run lint`, `npm run lint:rules` and `npm test` in `web/` pass.

## Verification Plan

### VP-1: The build is quiet and within limits (covers AC 1, 2, 3, 6)
- **Preconditions:** `npm ci` in `web/` on the branch; the `initial JavaScript` figure from a build of `main` recorded.
- **Expectations:** the build emits no chunk over 400 kB apart from the parser chunk, and prints no chunk size warning; the initial bundle stays as it was.
- **Verified when:** `npm --prefix web run build` exits 0 with no "Some chunks are larger than" line, every `.js` line in its output other than the parser chunk is at most 400 kB, `initial JavaScript` is at most 150 KB and at most 2 KB over the `main` figure, and lint, lint:rules and test exit 0.

### VP-2: Diagrams render as before (covers AC 4)
- **Preconditions:** the branch's board built and embedded (`npm --prefix web run build`, then `go build ./cmd/diskette`), served from a scratch project with a ticket whose body holds one Mermaid block per diagram type the build ships.
- **Expectations:** each diagram type renders as an SVG; a type that fails on the branch also fails the same way on `main`.
- **Verified when:** opening the ticket shows an SVG for every type that renders on `main`, the browser console has no chunk load error, and the result per type is recorded.

### VP-3: The editor works (covers AC 5)
- **Preconditions:** the same served board and ticket.
- **Expectations:** the body editor loads from its split chunks.
- **Verified when:** opening the body editor shows the editor toolbar, typing a word and saving shows the word in the rendered body after a reload, and the console has no chunk load error.
