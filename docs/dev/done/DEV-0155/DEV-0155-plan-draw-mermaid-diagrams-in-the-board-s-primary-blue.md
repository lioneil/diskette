# Draw Mermaid diagrams in the board's primary blue

Feature plan, one phase. Branch: `feature/DEV-0155-mermaid-primary-blue`, from `origin/main` at `5d93ae2`. The approved mockup is `docs/dev/in-progress/DEV-0155/progress/mockup/index.html` (gitignored); its inline `useDiagramTheme` prototype is the working reference for Mermaid 12.2.0's variable names and forms.

Renamed during the build: the module is `useDiagramTheme.js` exporting `useDiagramTheme`, because the `local/folder-structure` and `local/composable-shape` lint rules allow only `use*` files with one `use*` export under `src/composables/`, the only folder for plain helpers.

## Code grounding

- Create: `web/src/composables/useDiagramTheme.js`: `useDiagramTheme(tokens, isDark)`, the pure mapping from the board's colour tokens to Mermaid's `initialize` theme options.
- Create: `web/tests/useDiagramTheme.test.js`.
- Modify: `web/src/composables/useMarkdown.js`: `renderDiagrams` (the `mermaid.initialize` call) reads the tokens and uses `useDiagramTheme`; `useMarkdown` repaints on a theme change (next to `onMounted(paint)` and the existing `watch`, cleanup in the existing `onScopeDispose`).
- Modify: `web/tests/useMarkdown.test.js`: Mermaid initialised with the board theme, and a repaint on a theme change.
- Read only: `web/src/composables/useTheme.js` (`useTheme()` returns `{ theme, setTheme }`; `theme` is a module-level `ref` of `'system' | 'light' | 'dark'`, and `setTheme` sets or removes `data-theme` on the root element); `web/src/styles/imago-tokens.css` (the tokens).

## Confidence

- Watch `useTheme().theme` for the Settings switch, mirroring how `useMarkdown` already watches its props (`watch(() => [props.source, props.path, props.root], paint)`). Rejected: a `MutationObserver` on `data-theme`, which duplicates the ref `useTheme` already keeps.
- A `matchMedia('(prefers-color-scheme: dark)')` `change` listener covers the system theme, which no ref tracks; it repaints only while `theme` is `'system'`.
- Read tokens with `getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()`: computed custom properties can carry leading whitespace.
- `mermaid.initialize` is global and called before each render pass today, so a repaint after a theme change re-initialises with the new variables. The existing `turn` counter already drops a render pass that a newer paint overtook.
- Untested while planning: whether happy-dom returns custom properties set with `document.documentElement.style.setProperty` from `getComputedStyle`. If not, the `useMarkdown` test sets them through a `<style>` element instead.

## Global Constraints

- Shell: one command per Bash call; no `&&`, `;` or pipes; write files with the Edit or Write tools only.
- Commits: Conventional Commits subject only, no trailers and no AI attribution of any kind; no ticket codes, phase or task labels in commit messages, code comments or test names. No em dash or en dash anywhere.
- Follow `docs/wiki/coding/README.md` and `docs/wiki/coding/javascript/` (JSDoc on exported functions, as `useTheme.js` does).
- Never add a lint suppression or rule exception to make lint pass.
- Servers run only while needed and are stopped before the agent finishes.

## Phase 1: Board-themed diagrams

### Task 1: The theme mapping

**Kind:** core (the colour rules every diagram follows)
**Breaking cases:** token values off the board's own, such as `#2a5bd7` and `#eef2fd` (targets values hard-coded where they should follow the tokens); a seventh series (targets the six-colour palette not repeating from series 1).

**Files:**
- Create: `web/src/composables/useDiagramTheme.js`
- Test: `web/tests/useDiagramTheme.test.js`

**Interfaces:**
- Produces: `useDiagramTheme(tokens: { primary: string, primarySoft: string, text: string, surface: string, onAccent: string }, isDark: boolean) => { theme: 'base', darkMode: boolean, themeVariables: object }`

The rules, from the spec's Design:
- `themeVariables`: `primaryColor` = `primarySoft`; `primaryBorderColor` and `lineColor` = `primary`; `primaryTextColor` and `textColor` = `text`; `background` = `surface`; secondary and tertiary fills (subgraphs, notes, alternate rows) are mixes between `primarySoft` and `surface`, as the mockup does; gantt `sectionBkgColor`, `altSectionBkgColor` and `sectionBkgColor2` are tints between `primarySoft` and `surface`.
- Series palette, fixed per theme, in this order, repeated from series 7:

```js
const SERIES = {
  light: ['#1848cc', '#006456', '#7f51b1', '#24812a', '#801e61', '#007bab'],
  dark: ['#6690f5', '#00b3a2', '#e5b9ff', '#96e995', '#d372ad', '#4fe4ff'],
};
```

  Series 1 is `tokens.primary` (equal to the first entry for the board's own tokens). `pie1` to `pie12` and `cScale0` to `cScale11` take the palette in order; `xyChart: { plotColorPalette: <the 12 joined with ','> }` (Mermaid 12.2.0 calls `.split(',')` on it). `pieSectionTextColor`, `cScaleLabel0` to `cScaleLabel11` and gantt task text = `onAccent`. `pieStrokeColor` and `pieOuterStrokeColor` = `surface`, `pieStrokeWidth` = `'2px'`. Gantt `taskBkgColor`, `activeTaskBkgColor`, `doneTaskBkgColor` and `critBkgColor` = series 1, 6, 2 and 5.
- `darkMode` = `isDark`.

- [x] **Step 1: Write the tests** in `web/tests/useDiagramTheme.test.js`:
  - `maps the light tokens onto the node, line and text variables`: with `{ primary: '#2a5bd7', primarySoft: '#eef2fd', text: '#3a3a3a', surface: '#fbfbfb', onAccent: '#ffffff' }` and `false`: `theme` is `'base'`, `darkMode` false, `primaryColor` `'#eef2fd'`, `primaryBorderColor` and `lineColor` `'#2a5bd7'`, `primaryTextColor` and `textColor` `'#3a3a3a'`, `background` `'#fbfbfb'`, `pie1` `'#2a5bd7'`.
  - `uses the dark palette and darkMode in the dark theme`: with the board's dark tokens and `true`: `darkMode` true, `pie2` `'#00b3a2'`, `cScale3` `'#96e995'`, `pieSectionTextColor` `'#0c1a33'`.
  - `repeats the six series colours from the seventh`: `pie7` equals `pie1`, `pie12` equals `pie6`, `cScale6` equals `cScale0`, and `xyChart.plotColorPalette.split(',')` has 12 entries starting with series 1.
  - `keeps every series label at 4.5:1 or better`: for the board's light and dark tokens, the WCAG contrast between `pieSectionTextColor` and each of `pie1` to `pie6` is at least 4.5 (a small luminance helper inside the test file).
- [x] **Step 2: Run them and watch them fail** against a stub `useDiagramTheme` that returns `{ theme: 'base', darkMode: false, themeVariables: {} }`: `npm --prefix /storage/development/lioneil/diskette/web test -- useDiagramTheme` fails on the `primaryColor` assertion. Record the line as `Failure seen:`.
- [x] **Step 3: Implement** `useDiagramTheme` in `web/src/composables/useDiagramTheme.js`, porting the rules from the mockup's prototype (drop its shade-ladder code). JSDoc the export, in the style of `useTheme.js`.
- [x] **Step 4: Run them and watch them pass**: same command.
- [x] **Step 5: Commit**: `git -C /storage/development/lioneil/diskette add web/src/composables/useDiagramTheme.js web/tests/useDiagramTheme.test.js`, then `git -C /storage/development/lioneil/diskette commit -m "feat(web): map the board's colour tokens onto Mermaid's theme variables"`.

### Task 2: Draw with the board theme and redraw on a theme change

**Kind:** core (when diagrams repaint)
**Breaking cases:** two theme switches in quick succession (targets a stale render pass finishing last; the `turn` guard must hold); a theme change after the Markdown component unmounts (targets a listener left behind).

**Files:**
- Modify: `web/src/composables/useMarkdown.js`
- Test: `web/tests/useMarkdown.test.js`

**Interfaces:**
- Consumes: `useDiagramTheme(tokens: { primary, primarySoft, text, surface, onAccent }, isDark: boolean) => { theme: 'base', darkMode: boolean, themeVariables: object }` from `@/composables/useDiagramTheme.js`; `useTheme() => { theme: Ref<'system' | 'light' | 'dark'>, setTheme }` from `@/composables/useTheme.js`; the existing `dark()` in `useMarkdown.js`.

- [x] **Step 1: Write the tests** in `web/tests/useMarkdown.test.js`, mocking Mermaid with `vi.mock('mermaid', ...)` so `default.initialize` and `default.render` are spies (`render` resolves `{ svg: '<svg></svg>' }`), and setting `--primary`, `--primary-soft`, `--text`, `--surface` and `--on-accent` on the root element:
  - `draws diagrams with the board's colours`: render a ticket body holding a ```` ```mermaid ```` block; after the dynamic import settles (`await vi.waitFor(...)`), `initialize` was last called with `theme: 'base'` and `themeVariables.primaryColor` equal to the `--primary-soft` value set (use a non-round value such as `#eef2fd`), and still with `securityLevel: 'strict'` and `layout: 'dagre'`.
  - `redraws the diagrams when the theme changes`: after the first render, `useTheme().setTheme('dark')`; `render` is called again and `initialize` was last called with `darkMode: true`. Restore `setTheme('system')` after.
  - `stops redrawing after it unmounts`: unmount, then `setTheme('dark')`; `render` is not called again.
- [x] **Step 2: Run them and watch them fail**: `npm --prefix /storage/development/lioneil/diskette/web test -- useMarkdown` fails on the `theme: 'base'` assertion. Record `Failure seen:`.
- [x] **Step 3: Implement** in `useMarkdown.js`:
  - In `renderDiagrams`, read the five tokens from `getComputedStyle(document.documentElement)` (trimmed), and call `mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', layout: 'dagre', suppressErrorRendering: true, ...useDiagramTheme(tokens, dark()) })`, keeping the existing comment about dagre.
  - In `useMarkdown`, `watch(useTheme().theme, paint)`, and in `onMounted` add a `change` listener on `window.matchMedia('(prefers-color-scheme: dark)')` that calls `paint` when `useTheme().theme.value === 'system'`; remove it in the existing `onScopeDispose`. Repaint only when the text holds a diagram is not required: `paint` is cheap without one.
- [x] **Step 4: Run them and watch them pass**, then the whole suite: `npm --prefix /storage/development/lioneil/diskette/web test`, `npm --prefix /storage/development/lioneil/diskette/web run lint`.
- [x] **Step 5: Commit**: `git -C /storage/development/lioneil/diskette add web/src/composables/useMarkdown.js web/tests/useMarkdown.test.js`, then `git -C /storage/development/lioneil/diskette commit -m "feat(web): draw diagrams in the board's colours and redraw them when the theme changes"`.

### Testing

- [x] **Unit** · `web/tests/useDiagramTheme.test.js`: token mapping with non-round values, dark palette and `darkMode`, series repeat from 7, every series label at 4.5:1 or better.
- [x] **Feature** · `web/tests/useMarkdown.test.js`: Mermaid initialised with `theme: 'base'` and the token-derived `primaryColor`; a theme change re-renders; no re-render after unmount.
- [x] **Verification** · Spec VP-1, VP-2, VP-3. 2026-11-12, after the review fixes: VP-1 holds (Vitest 125 files, 1090 passed; lint exit 0). VP-2 holds in the built board (progress/browser-recheck.md): light flowchart `#e8eeff`/`#1848cc`, pie slices `#1848cc`, `#006456`, `#7f51b1`, `#24812a`, `#801e61`, `#007bab`, `#1848cc` at opacity 1 with `#ffffff` labels, sequence numbers `#ffffff` on `#1848cc`; dark the matching dark values with `#0c1a33` labels; the forest block `#cde498` in both; 31 diagrams render, the same 6 as before stay as source; no console error. VP-3 holds: choosing Dark redrew without a reload, System followed the browser's light setting, and the Vitest cases for the Settings and system redraw pass. The first browser check (progress/browser-check.md) had found the light theme drawing nothing and the forest block overridden; both are fixed in 6b5cffb and a35f76a.

##### Manual *(covers VP-2, VP-3)*
1. `npm --prefix /storage/development/lioneil/diskette/web run build`, then `go -C /storage/development/lioneil/diskette build -o /tmp/diskette-blue ./cmd/diskette`.
2. Add a forest-themed block to the scratch project's diagram ticket: append to `/tmp/claude-1000/-storage-development-lioneil-diskette/dfb4475c-dfb2-4fa2-a3cd-9173c6ed8401/scratchpad/diagrams-body.md` a `### forest` heading and a ```` ```mermaid ```` block whose first line is `%%{init: {'theme': 'forest'}}%%` followed by `flowchart LR` and `A --> B`, then `env -C /tmp/claude-1000/-storage-development-lioneil-diskette/dfb4475c-dfb2-4fa2-a3cd-9173c6ed8401/scratchpad/diagrams-project /tmp/diskette-blue edit DEV-0001 --body-file /tmp/claude-1000/-storage-development-lioneil-diskette/dfb4475c-dfb2-4fa2-a3cd-9173c6ed8401/scratchpad/diagrams-body.md`.
3. `env -C /tmp/claude-1000/-storage-development-lioneil-diskette/dfb4475c-dfb2-4fa2-a3cd-9173c6ed8401/scratchpad/diagrams-project /tmp/diskette-blue serve --port 7793` in the background; open http://127.0.0.1:7793, open Settings and choose Light, then open DEV-0001.
4. Expect: the flowchart's nodes fill `#e8eeff` with `#1848cc` borders; the pie's slices are `#1848cc`, `#006456`, `#7f51b1`, `#24812a`, `#801e61`, `#007bab` in order with white labels; the forest block is green; 30 diagrams render as before (the same 6 stay as source: architecture, swimlane, usecase, railroad, railroad-abnf, railroad-peg). Read fills with `javascript_tool` on the SVG nodes.
5. Open Settings, choose Dark, close Settings without reloading. Expect within about 300 ms the flowchart's nodes fill `#1b2b47` with `#6690f5` borders and the pie's first slice `#6690f5` with `#0c1a33` labels.
6. Choose System in Settings. Expect the diagrams to match the system's theme.
7. Stop the server.

## User Testing Guide

*Rehearsed 2026-11-12: driven once, 0 steps corrected and re-driven. Step 6 was driven with the system on light only; following a dark system setting was not exercised.*
*Needs you: nothing.*

### Setup
1. On the branch: `git -C /storage/development/lioneil/diskette switch feature/DEV-0155-mermaid-primary-blue`, then `npm --prefix /storage/development/lioneil/diskette/web ci`.
2. Build: `npm --prefix /storage/development/lioneil/diskette/web run build`, then `go -C /storage/development/lioneil/diskette build -o /tmp/diskette-blue ./cmd/diskette`.

### Walkthrough *(covers VP-2, VP-3)*
1. `env -C /tmp/claude-1000/-storage-development-lioneil-diskette/dfb4475c-dfb2-4fa2-a3cd-9173c6ed8401/scratchpad/diagrams-project /tmp/diskette-blue serve --port 7793`, then open http://127.0.0.1:7793.
2. Open Settings, choose Light, close Settings, and open DEV-0001, "Diagrams".
3. Expect the flowchart in pale blue boxes with blue borders and arrows; the pie's seven solid slices in blue, teal, violet, green, magenta, sky and blue again, with white percentages; and the sequence diagram's step numbers in white on blue circles.
4. Scroll to the "forest" heading. Expect that diagram in Mermaid's green forest theme.
5. Open Settings, choose Dark, close Settings. Expect every diagram to redraw in the dark theme's colours at once, with no reload: dark blue boxes with light blue borders, and the pie in the brighter set with dark labels.
6. Choose System in Settings. Expect the diagrams to follow your system's light or dark setting.

### Cleanup
1. Stop the server with Ctrl+C.
