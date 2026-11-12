# Split the web build's chunks that trip Vite's 500 kB warning

Feature plan, one phase. Branch: `chore/DEV-0038-split-large-web-chunks`, from `origin/main` at `faae2db`.

## Code grounding

- Modify: `web/vite.config.js`, the `build` object of `defineConfig`: add `rolldownOptions.output.codeSplitting.groups` with a comment saying why.
- Read only: `web/scripts/compress.mjs` (prints `initial JavaScript: N KB gzipped (budget 150 KB)` from the `<script type="module">` and `modulepreload` tags in `dist/index.html`); `web/src/composables/useMarkdown.js` (`renderDiagrams` imports `mermaid` lazily); `web/src/composables/useBoardLoad.js` and `web/src/composables/useBodyEditor.js` (import `useEditorKit.js` lazily).

## Confidence

- Manual groups over a raised warning limit or stubs: approved design. Rolldown's options are typed in `web/node_modules/rolldown/dist/shared/define-config-BoIay7tU.d.mts` (`CodeSplittingGroup`: `name`, `test`, `priority`, `maxSize`, `minSize`, `includeDependenciesRecursively`, `tags`; `OutputOptions.codeSplitting`). Vite 8.3.5 passes `build.rolldownOptions` to Rolldown; the build's own warning names `build.rolldownOptions.output.codeSplitting`.
- Risk: a group captures a module the first load also uses, which moves the whole group into the initial bundle. `includeDependenciesRecursively` defaults to `true`, so a captured module's dependencies come along. The `initial JavaScript` figure before and after is the check.
- Untested while planning: the `maxSize` values. `maxSize` counts the modules' transformed source bytes before minification, so the value is found by building and reading the minified sizes.

## Global Constraints

- Shell: one command per Bash call; no `&&`, `;` or pipes; write files with the Edit or Write tools only.
- Commits: Conventional Commits subject only, no trailers and no AI attribution of any kind; no ticket codes, phase or task labels in commit messages or code comments. No em dash or en dash anywhere.
- Never add a lint suppression or rule exception to make lint pass.
- Do not change any dependency version. `build.chunkSizeWarningLimit` is 650 and no higher.
- Servers run only while needed and are stopped before the agent finishes; none is left running.

## Phase 1: Split the lazy chunks

### Task 1: Code splitting groups

**Kind:** peripheral (build config; the build output and the browser check are the behaviour check)
**Breaking cases:** a group test that also matches a package the first load imports (targets the initial bundle growing; the `initial JavaScript` figure catches it); a single module larger than the target (targets `maxSize` being unable to cut it; report the module and its size).

**Files:**
- Modify: `web/vite.config.js`

- [x] **Step 1: Record the baseline on the unchanged config.** `node /storage/development/lioneil/diskette/web/node_modules/vite/bin/vite.js build /storage/development/lioneil/diskette/web` (Vite alone, so the raw files stay in `web/dist` for inspection), then `node /storage/development/lioneil/diskette/web/scripts/compress.mjs`. Record: every chunk over 300 kB with its size, and the `initial JavaScript` figure (123 KB on 2026-11-12).
- [x] **Step 2: List the packages in the two large chunks.** Rebuild with Vite alone (Step 1's first command) and read which `node_modules` packages end up in the parser chunk (629 kB) and the `useEditorKit` chunk (491 kB). One way: add a temporary `generateBundle(_, bundle)` hook to a throwaway plugin that logs, for each chunk over 300 kB, the package names in `Object.keys(chunk.modules)`; remove it before committing.
- [x] **Step 3: Add the groups** in `web/vite.config.js`, inside `build`:

```js
    chunkSizeWarningLimit: 650,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'editor', test: /[\\/]node_modules[\\/](@tiptap|prosemirror-[^\\/]+)[\\/]/, maxSize: EDITOR_MAX }],
        },
      },
    },
```

Revised on 2026-11-12: the first attempt found the parser chunk is one prebuilt module, `@mermaid-js/parser/dist/chunks/mermaid-parser.core/chunk-NGNAAXSQ.mjs` (1,050,828 source bytes, 628,977 bytes minified), which no group can cut; the user chose the 650 kB limit, and the parser group is dropped. With `maxSize: 300000` the editor group split the editor chunk into pieces of at most about 98 kB. Replace `EDITOR_MAX` with a literal byte count from Step 4. Above the block, a comment in the file's style (the comment above `unavailable` is the model): the editor group cuts the lazily loaded TipTap editor into pieces well under the warning; the limit sits at 650 kB because Mermaid's diagram parser arrives as one prebuilt module of about 630 kB (`@mermaid-js/parser`'s `mermaid-parser.core` chunk, Chevrotain and Langium inlined) that no split can cut, so the warning returns when it or any other chunk grows past that; the first load has its own budget in `scripts/compress.mjs`.
- [x] **Step 4: Tune `maxSize`.** Build with Vite alone and read the chunk sizes. Raise `EDITOR_MAX` from 300000 to the largest value that keeps every editor piece at most 400 kB minified (fewer files). Every `.js` chunk other than the parser chunk must be at most 400 kB.
- [x] **Step 5: Full build**: `npm --prefix /storage/development/lioneil/diskette/web run build` exits 0, prints no "Some chunks are larger than 500 kB" line, and prints `initial JavaScript: N KB gzipped (budget 150 KB)` with N at most 150 and at most 2 above Step 1's figure.
- [x] **Step 6: Lint and tests**: `npm --prefix /storage/development/lioneil/diskette/web run lint`, `npm --prefix /storage/development/lioneil/diskette/web run lint:rules`, `npm --prefix /storage/development/lioneil/diskette/web test`: each exits 0.
- [x] **Step 7: Commit**: `git -C /storage/development/lioneil/diskette add web/vite.config.js`, then `git -C /storage/development/lioneil/diskette commit -m "build(web): split the lazy editor chunk and set the chunk warning above the prebuilt diagram parser"`. `git -C /storage/development/lioneil/diskette status --short` must show nothing else changed (`web/dist` is ignored apart from `.gitkeep`).

Covered by: Step 5's build output, and User Testing Guide steps 3 to 7.

### Testing

- [x] **Unit** · N/A: no source change; the Vitest suite runs in Task 1 Step 6 and does not load the production chunks.
- [x] **Feature** · N/A: chunk loading is only observable in the built board, which the Manual covers.
- [x] **Verification** · Spec VP-1, VP-2, VP-3. 2026-11-12: VP-1 holds (build exit 0 with no chunk warning; largest chunk other than the parser `index` 362.22 kB; parser 629.04 kB; `initial JavaScript: 123 KB gzipped`; lint exit 0; lint:rules all pass; Vitest 1070 passed). VP-2 holds (36 types: 30 render on the branch and the same 30 on `main`; the same 6 fail on both; no chunk load error). VP-3 holds (editor opened with its toolbar, `chunk check` saved and present after reload). Evidence: progress/browser-check.md.

##### Manual *(covers VP-1, VP-2, VP-3)*
1. `npm --prefix /storage/development/lioneil/diskette/web run build`: expect no "Some chunks are larger than" line, no `.js` line above 400 kB except the parser chunk (about 629 kB), and `initial JavaScript` at most 150 KB and at most 2 KB over the baseline recorded in Task 1 Step 1.
2. `go -C /storage/development/lioneil/diskette build -o /tmp/diskette-chunks ./cmd/diskette` (embeds `web/dist`).
3. Make a scratch project: in a new empty folder under the scratchpad, run `/tmp/diskette-chunks init`, then `/tmp/diskette-chunks new "Diagrams"` (it prints the new code, `DEV-0001` in a fresh project), write a body file holding one fenced `mermaid` block per diagram type, each under a `### <type>` heading, and run `/tmp/diskette-chunks edit DEV-0001 --body-file <that file>`. Cover at least: flowchart, sequence, class, state, er, journey, gantt, pie, quadrant, requirement, gitGraph, c4, mindmap, timeline, sankey, xychart, block, packet, kanban, architecture, radar, treemap, info, and every other type whose chunk name appears in the build output (cynefin, wardley, railroad, treeView, eventmodeling, swimlanes, ishikawa, venn, usecase). Take each sample from Mermaid's own syntax (the parser grammars under `web/node_modules/@mermaid-js/parser` and the diagram definitions in `web/node_modules/mermaid/dist`).
4. Run `/tmp/diskette-chunks serve --port 7791` from the scratch folder in the background, open http://127.0.0.1:7791 in the browser, open the Diagrams ticket, and record per type: SVG or error text. Read the console for chunk load errors.
5. For each type that shows an error, check `main`: build `origin/main` in a `git worktree` under the scratchpad (never stash or switch the branch checkout) (`npm ci`, `npm run build`, `go build`), serve the same scratch project with that binary on port 7792, and record whether the type fails there too.
6. Open the body editor on the Diagrams ticket, type `chunk check`, save, reload: expect the word in the rendered body and no console error.
7. Stop every server started; remove the worktree with `git -C /storage/development/lioneil/diskette worktree remove <path>`.

## User Testing Guide

*Rehearsed 2026-11-12: driven once, 0 steps corrected and re-driven (step 6 reworded to say how to open the editor and save).*
*Needs you: nothing.*

### Setup
1. On the branch: `git -C /storage/development/lioneil/diskette switch chore/DEV-0038-split-large-web-chunks`, then `npm --prefix /storage/development/lioneil/diskette/web ci`.

### Walkthrough *(covers VP-1, VP-2, VP-3)*
1. `npm --prefix /storage/development/lioneil/diskette/web run build`. Expect no "Some chunks are larger than" warning, no `.js` line above 400 kB except the diagram parser chunk (about 629 kB, one prebuilt module), and `initial JavaScript: N KB gzipped (budget 150 KB)` with N at most 125.
2. `go -C /storage/development/lioneil/diskette build -o /tmp/diskette-chunks ./cmd/diskette`.
3. Serve the scratch project the agent made: `env -C /tmp/claude-1000/-storage-development-lioneil-diskette/dfb4475c-dfb2-4fa2-a3cd-9173c6ed8401/scratchpad/diagrams-project /tmp/diskette-chunks serve --port 7791`, and open http://127.0.0.1:7791.
4. Open DEV-0001, "Diagrams". Its body has one Mermaid block under a heading per diagram type, 36 in all. Expect 30 rendered diagrams. Six stay as source code, the same as on `main`: `architecture` (its layout engine, cytoscape, is left out of the build on purpose) and `swimlane`, `usecase`, `railroad`, `railroad-abnf` and `railroad-peg` (the samples' syntax is unverified, and they fail identically on `main`).
5. Open the browser console. Expect no "Failed to fetch dynamically imported module" or other chunk load error.
6. Click the ticket's body to open the editor, type a word at the top, click Save. Expect the word in the rendered body.
7. Reload the page. Expect the word still there.

### Cleanup
1. Stop the server with Ctrl+C. The scratch project is in the session scratchpad and needs no cleanup.
