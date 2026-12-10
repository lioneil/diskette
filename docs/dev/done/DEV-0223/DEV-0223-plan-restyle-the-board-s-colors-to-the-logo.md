# Add Retro Light and Retro Dark themes

**Goal:** Add Retro Light and Retro Dark as two more themes in Settings > Appearance, with the logo's colors, while Light and Dark render exactly as they do today.

**Architecture:** The theme state accepts two more values (`retro-light`, `retro-dark`) under the existing `diskette.theme` key, and a new token file `web/src/styles/retro-tokens.css` holds the two retro blocks plus a default block that gives every retro-varying token today's reference. Components read those tokens, so Light and Dark stay identical and the retro blocks change the colors. Labels pick one of seven stripes in JavaScript only while a retro theme is on, because five color keys cannot express seven stripes in CSS.

**Tech stack:** Vue 3.5 single-file components, plain CSS custom properties, Vitest 5 with happy-dom, ESLint, Stylelint and Prettier in `web/`.

## Global constraints

- Five theme choices in Settings > Appearance, in this order: System, Light, Dark, Retro Light, Retro Dark. System follows the computer with Light or Dark and never picks a retro theme.
- Light and Dark keep their names and render pixel for pixel as today: every label's color, the priority icons and names, the lane dots, the sprint bar, the bars, the search trigger, the outline buttons and the sidebar.
- The layout is the same in all five themes. Retro themes change colors only.
- Retro Light neutrals: `--bg` `#f7f5f0`, `--surface-2` `#f3f0ea`, `--hover` `#ece8df`, `--border` `#e7e3d9`, `--border-strong` `#d3cdc1`. The top bar and the page header take `--bg` in both retro themes and stay on today's surface in Light and Dark. White `--surface` is for cards, panels, menus and the search trigger; the outline buttons also take `--surface` in the retro themes. An input keeps its `--bg` well in every theme, as the mockup shows.
- The sidebar takes `--sidebar` plus its own border, hover and selected-row colors; its text and dim text stay `--text` and `--text-dim`.
- Both retro themes: accent and primary are the logo's violet; success, warning, error and info come from the green, orange, red and plum stripes; labels use all seven stripes with the stronger fills; lane dots are backlog grey, todo violet, in progress yellow, review orange, done green; priority icons are critical red, high orange, medium yellow, low green, trivial violet; the priority name uses `--text`; the sprint progress bar fills with `--primary`.
- The choice is stored under `PREFERENCES.theme` (`diskette.theme`) as `light`, `dark`, `retro-light` or `retro-dark`; System removes the key. The page head applies a saved retro value before the first paint. An unknown value falls back to System.
- Anything that asks whether the theme is dark treats `retro-dark` as dark. The only reader today is `dark()` in `web/src/composables/useMarkdown.js`.
- Contrast: text, dim text, the accent and the five contextual colors reach 4.5:1 on `--surface`, `--bg`, `--surface-2` and `--hover`; each label color reaches 4.5:1 on its own fill; priority icons and lane dots reach 3:1 on the same four surfaces; the sidebar's text and dim text reach 4.5:1 on the sidebar and its hover row and the accent 4.5:1 on its selected row. A hex value in a token block is never changed to make a test pass: a failing pair is reported.
- Out of scope: the full-height sidebar, the striped progress bar, the disk mark, fonts, outlines or other shape changes, a theme shortcut, and a theme command in search.
- Source, tests and commit messages never name the ticket, the plan or the spec. Conventional Commits subject only, no trailers, no attribution. No em or en dashes. US spelling.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"` (this work adds none). When a shared default changes, every caller is updated or checked (Code grounding lists them). No class, lint suppression or rule exception is added only to make lint pass. A prop a factory declares comes from the factory, and a concept two components share gets a factory: `wrap` moves into a new `makeWrapProps` that `Flex`, `ButtonGroup`, `PageHeader` and `SearchHeader` all spread.
- A UI task lists the states to check in a real browser before hand-off: hover, focus, an open menu, both retro themes, Light and Dark unchanged, and 390 px. happy-dom lays nothing out.
- Servers run in the foreground and are stopped before the agent finishes.
- The copy of the Settings > Appearance surface, read in full and put through the prose pass: the section title `Appearance`, the section text `Choose the board's colors. System follows your computer's light or dark setting. Retro Light and Retro Dark take their colors from the diskette logo.`, the card title `Theme`, and the buttons `System`, `Light`, `Dark`, `Retro Light`, `Retro Dark`. The other sections on the dialog are unchanged.
- Every code review brief includes `docs/wiki/work/review-checklist.md` verbatim, and every implementation brief includes the Lessons for agent briefs in `CLAUDE.md`.

## Code grounding

All paths are relative to the repository root. A check left out of a line cannot apply to that file (a plain CSS file has no props or events). Layers: every file here is in the web board (`web/`); the server (`internal/`), the API, the CLI and the MCP tools do not change, because the theme is a browser preference kept in `localStorage` and `GET /api/v1` serves nothing about it.

- Create: `web/src/styles/retro-tokens.css`: the default tokens and the two retro theme blocks.
  - Reuse: the structure of `web/src/styles/imago-tokens.css` (a `:root` block, then one block per dark selector). Its `:root[data-theme="dark"]` block is the model for what a theme block must set; the new file is separate because `imago-tokens.css` is a Gesso copy that updates replace.
  - Tier and composition: a stylesheet imported by `web/src/main.js` after `imago-tokens.css` and before `imago-components.css`, so the retro blocks come after Gesso's system-dark block (`:root:not([data-theme="light"])` inside `@media (prefers-color-scheme: dark)`, line 158) and win at equal specificity.
  - Classes: none. Selectors are `:root`, `:root[data-theme="retro-light"]` and `:root[data-theme="retro-dark"]`.
  - Shared defaults: no existing default changes. Every new token in the `:root` block is read by a component this plan changes (Tasks 4 to 6), and each holds today's reference.
  - Tests: `web/tests/priorityContrast.test.js` (extended, core) and `web/tests/retroTokens.test.js` (new, core).
- Modify: `web/src/main.js`: one import line.
  - Reuse: it already imports `@/styles/imago-tokens.css`, `@/styles/imago-components.css` and `@/styles/app.css` in lines 4 to 6.
  - Tests: covered by `web/tests/retroTokens.test.js`, which reads the file, and by the Manual in Phase 1.
- Modify: `web/src/styles/imago-tokens.css`: line 1 to 2 header comment only, one added sentence.
- Modify: `web/stylelint.config.js`: `ignoreFiles` gains `src/styles/retro-tokens.css`.
  - Reuse: `imago-tokens.css` and `imago-components.css` are listed for the same reason, because `color-no-hex` is on and a token file is the one place a hex value is written. The rule stays on for every other file.
- Modify: `web/src/composables/useTheme.js`: `stored`, `apply`, `useTheme` and its JSDoc.
  - Reuse: itself; the module-level `theme` ref and `setTheme` stay.
  - Composable state: `theme` stays module-level shared state; the new `isRetro` is a module-level `computed` over it. No watcher, timer or listener is added, so no `effectScope` or `onScopeDispose` is needed, as in the current file.
  - Storage: `PREFERENCES.theme` (`diskette.theme`) in `web/src/preferences.js`; no new key. Restore keeps `system` for any value it cannot read, and the old `dk-theme` key still moves over only for `light` and `dark`.
  - Events and docs: `@returns` updated to the five values and `isRetro`, with the `@type` of the ref kept.
  - Shared defaults: callers of `useTheme` are `web/src/components/settings/SettingsModal.vue`, `web/src/composables/useCommands.js` (`pickTheme` calls `setTheme('system' | 'light' | 'dark')`, unchanged), `web/src/composables/useMarkdown.js` (`watch(theme, repaintDiagrams)`, `theme.value === 'system'`), and the new `useLabels.js`. None relied on a three-value list.
  - Tests: `web/tests/useTheme.test.js` extended; core (it decides what is restored and applied).
- Modify: `web/src/preferences.js`: the comment above `theme` reads `system (absent), light, dark, retro-light or retro-dark`. Storage: unchanged key.
- Modify: `web/index.html`: the inline head script applies `light`, `dark`, `retro-light` and `retro-dark`.
  - Reuse: the existing script in `web/index.html` lines 8 to 20, same try and catch shape; it spells the key itself because it runs before the app loads, as the comment in `web/src/preferences.js` says.
  - Storage: reads `diskette.theme` and the old `dk-theme` (only `light` and `dark` move over); an unknown value sets nothing.
  - Tests: `web/tests/themeHeadScript.test.js` (new, core).
- Modify: `web/src/composables/useMarkdown.js`: `dark()` (line 33).
  - Reuse: itself. The only reader of the theme value that decides dark; `useDiagramTheme.js` takes its `isDark` argument and needs no change. No CSS outside `imago-tokens.css` selects on `data-theme` or `prefers-color-scheme` (searched in `web/src` for both).
  - Tests: `web/tests/useMarkdown.test.js` extended; core (it chooses the palette).
- Modify: `web/src/components/containers/Sheet.vue`: the `bgColor` type and JSDoc gain `'chrome'` (the fill of the app bar and page headers) and `'field'` (the fill of a field set on a bar); two scoped rules `.sheet-bg-color-chrome` and `.sheet-bg-color-field`.
  - Props: `Sheet` spreads `makeColorProps()`, `makeVariantProps({ variant: 'solid' })` and `makeTagProps()` already; `bgColor` is its own prop and no factory declares it, so only its type and doc change.
  - Reuse: the rules mirror `.sheet-bg-color-bg` and `.sheet-bg-color-sidebar` in the same file.
  - Tier and composition: container (a surface atom).
  - Classes: `sheet-bg-color-chrome` and `sheet-bg-color-field`, named after the component and searched in `web/src` (no hit); they follow the existing `sheet-bg-color-<value>` pattern.
  - Shared defaults: the new values add to the enum, so every caller that passes `surface`, `surface-2`, `bg`, `sidebar` or `primary-soft` is unchanged.
  - Tests: `web/tests/Sheet.test.js` extended; peripheral (it observes a class).
- Modify: `web/src/components/containers/Toolbar.vue`: the `bgColor` type and JSDoc gain `'chrome'`. Props: `bgColor` is its own prop; the factories `makeColorProps`, `makeVariantProps` and `makeTagProps` are already spread. Reuse: it passes `bgColor` to `Sheet`. Shared defaults: callers other than `AppBar` and `PageHeader` pass nothing or `surface` and are unchanged. Tests: `web/tests/Toolbar.test.js` extended; peripheral.
- Modify: `web/src/components/shells/AppBar.vue`: `bg-color="sidebar"` becomes `bg-color="chrome"`. Reuse: unchanged structure. Tier: container (shell). Tests: `web/tests/AppBar.test.js` extended; peripheral.
- Modify: `web/src/components/shells/PageHeader.vue`: `bg-color="surface"` becomes `bg-color="chrome"`. Tier: container (shell). Tests: `web/tests/PageHeader.test.js` extended; peripheral.
- Modify: `web/src/components/command/CommandPaletteTrigger.vue`: the `Sheet` passes `bg-color="field"` instead of `bg-color="bg"`. Reuse: the same `Sheet`; its hover rule `.command-palette-trigger:hover .command-palette-trigger-surface` stays. Tier: molecule. Tests: `web/tests/CommandPaletteTrigger.test.js` extended; peripheral.
- Modify: `web/src/components/controls/Button.vue`: the `.button-variant-outline` rule gains `background: var(--outline-fill)`.
  - Reuse: the rule block comment "Outline: a colored border over whatever is behind" is updated; hover, press and active rules later in the file have higher specificity and keep their tint.
  - Tier: atom.
  - Classes: none added.
  - Shared defaults: every outline `Button` caller (`web/src/components/epics/EpicsButton.vue`, `web/src/components/tickets/TicketsNoMatch.vue`, and any caller that passes `variant="outline"` through a prop) keeps a transparent fill in Light and Dark because `--outline-fill` is `transparent` there.
  - Tests: CSS only, which happy-dom does not apply; covered by the Manual in Phase 2 and by `web/tests/retroTokens.test.js` (the default value).
- Modify: `web/src/components/sidebar/Sidebar.vue`: the `.sidebar` scoped rule maps `--border`, `--hover` and `--accent-soft` to `--sidebar-border`, `--sidebar-hover` and `--sidebar-active`.
  - Reuse: the mockup's one rule `.sidebar{--border:var(--sidebar-border);--hover:var(--sidebar-hover);--accent-soft:var(--sidebar-active)}`; the descendants (`NavRow`, the footer divider, `.sidebar-user:hover`) read `--border`, `--hover` and `--accent-soft` already.
  - Tier: container (shell). Classes: `.sidebar` exists.
  - Tests: CSS only; covered by the Manual in Phase 2.
- Modify: `web/src/composables/useBoard.js`: `DOTS` (line 7) and `columnDot`.
  - Reuse: itself. Callers of `columnDot` (only read the returned string): `web/src/components/board/KanbanColumn.vue`, `web/src/components/board/ColumnStatus.vue`, `web/src/components/board/NewTicketModal.vue`, `web/src/components/ticket/EpicTicketRow.vue`, `web/src/components/tickets/TicketsTable.vue`, `web/src/components/sidebar/SidebarColumns.vue`, `web/src/components/ticket/TicketStatus.vue`, and `web/src/composables/useFieldMenus.js`.
  - Composable state: no change.
  - Tests: `web/tests/useBoard.test.js` extended; peripheral (a string table), with one breaking case.
- Modify: `web/src/components/ticket/PriorityMark.vue`: the five tone rules read `--priority-*`, and `.priority-mark-label` reads `--priority-label`.
  - Reuse: the same scoped rules, with the contextual token swapped for the priority token. Callers (unchanged props): `FilterPopover.vue`, `TicketContextMenu.vue`, `KanbanCard.vue`, `TicketMeta.vue`, `NewTicketModal.vue`, `FieldChip.vue`, `TicketsTable.vue`, `PlanningRow.vue` and `FilterSortMenu.vue`.
  - Tier: atom.
  - Props: it declares `level` and `text` itself and spreads no factory (it draws no shared concept).
  - Tests: CSS only; covered by `web/tests/retroTokens.test.js` (defaults) and the Manual in Phase 2.
- Modify: `web/src/components/shells/SprintProgress.vue`: the `ProgressBar` takes `:color="isRetro ? 'primary' : 'success'"`, with `isRetro` from `useTheme()`.
  - Reuse: `ProgressBar.vue` takes `color` from the shared color set, which already has `primary` and `success` (`makeColorProps`); `useTheme.js` exposes `isRetro`. The epic bars (`EpicTickets.vue`, `EpicsItem.vue`) keep `color="success"`.
  - Props: the color comes from the prop of the shared set, with no override of the child's `--color` from outside.
  - Tests: new `web/tests/SprintProgress.test.js`; peripheral (observes `data-color` in Light, Dark and a retro theme).
- Modify: `web/src/composables/useLabels.js`: adds `labelStripe`; `labelColor` is unchanged.
  - Reuse: its own hash; the hash is lifted into one private function both use, with the same arithmetic.
  - Composable state: no module state of its own; it reads `isRetro` from `useTheme()`, whose state is module-level.
  - Shared defaults: its one caller is `LabelChip.vue`.
  - Events and docs: `@returns` lists both functions with their types.
  - Tests: `web/tests/useLabels.test.js` extended and given the happy-dom environment (the module now imports `useTheme.js`, which touches `document` when it loads); core (the mapping that must not change in Light and Dark).
- Modify: `web/src/components/ticket/LabelChip.vue`: adds the stripe class and custom properties.
  - Props: it declares `text`, `size` and `closable` itself, and passes `color` to `Chip`, whose `color` comes from `makeColorProps()`; the `Color` set is not widened.
  - Reuse: `Chip.vue` for the pill and its soft variant; `LabelChip` only adds a class and two custom properties while a stripe is set.
  - Tier: molecule.
  - Classes: `label-chip-striped`, searched in `web/src` (no hit). Its rule is written with the doubled class `.label-chip-striped.chip` so it outranks Chip's own `.chip-variant-soft` color rule, as the doubled classes in `PageHeader.vue` do.
  - Events and docs: the emit and the props are unchanged.
  - Tests: `web/tests/LabelChip.test.js` extended; peripheral.
- Create: `web/src/components/icons/IconSave.vue`: Lucide `save`, the floppy disk. (Also created in Task 7: `web/src/props/makeWrapProps.js`, grounded below.)
  - Icons: no existing icon in `web/src/components/icons/` is a floppy disk or a save glyph (searched by name); the new one is copied verbatim from `https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/save.svg` in the format of `IconSun.vue`, with the source comment above the template.
  - Tier: atom. Tests: covered by `web/tests/SettingsModal.test.js` (the button renders).
- Create: `web/src/props/makeWrapProps.js`: the `wrap` prop shared by `Flex`, `ButtonGroup`, `PageHeader` and `SearchHeader`.
  - Props: it is a factory; it declares only `wrap`.
  - Reuse: it mirrors `web/src/props/makeDisabledProps.js` (a module-level object with a JSDoc comment on the key, `usePropDefaults().applyDefaults`, an exported arrow with `@param` and `@returns`). `Flex.vue` line 21 declares the same key by hand today, so the concept is shared by two components.
  - Tier and composition: a props factory, no markup.
  - Docs: `@param {{ wrap?: boolean }} [defaults]` and `@returns {typeof wrapProps}`; the key's JSDoc reads `Whether children wrap onto further lines when they do not fit.`
  - Shared defaults: the default stays `false`, so every `Flex` caller that passes `wrap` still works and every caller that does not is unchanged.
  - Tests: covered by the Flex tests and the new `ButtonGroup` tests; peripheral.
  - Layers: web only.
- Modify: `web/src/components/containers/Flex.vue`: the hand-written `wrap` key (line 21) is replaced by `...makeWrapProps()` in `defineProps`, beside `...makeLayoutProps()`; its `flex-wrap` class binding and behaviour are unchanged.
  - Props: `makeLayoutProps()` (tag and gap) and `makeWrapProps()`.
- Modify: `web/src/components/shells/PageHeader.vue` (line 17) and `web/src/components/shells/SearchHeader.vue` (line 30): each declares the same `wrap` concept by hand (content wraps onto further lines); each replaces its hand-written key and comment with `...makeWrapProps()`, and its use of `props.wrap` is unchanged. Once the factory exists, `local/props-from-factory` fails a hand-written `wrap`, so both move in the same commit. Tests: `web/tests/PageHeader.test.js` and `web/tests/SearchHeader.test.js` still pass; peripheral.
  - Shared defaults: every `Flex` caller that passes `wrap` (searched with `grep -rn ' wrap' web/src --include=*.vue`) keeps working because the prop name, type and default are the same.
  - Tests: the existing `Flex` tests in `web/tests` still pass; no new Flex test.
- Modify: `web/src/components/controls/ButtonGroup.vue`: spreads `...makeWrapProps()` and adds its class.
  - Props: it spreads `makeGapProps({ gap: 'x-small' })` already, and now `makeWrapProps()`.
  - Reuse: the `.button-group-grow` rules in the same file.
  - Tier: molecule. Classes: `button-group-wrap`, named after the component, searched in `web/src` (no hit).
  - Shared defaults: `wrap` defaults to `false`; the only caller is `SettingsModal.vue`.
  - Tests: new `web/tests/ButtonGroup.test.js`; peripheral.
- Modify: `web/src/components/settings/SettingsModal.vue`: the `themes` list, its `@type`, the `ButtonGroup` props and the Appearance text.
  - Reuse: the same `themes` array and `v-for`; the autofocus `v-autofocus="theme === t.key"` stays, and `IconSave` is imported beside `IconMonitor`, `IconMoon` and `IconSun`.
  - Events and docs: the `@type` of `themes` widens `key` to the five values.
  - Tests: `web/tests/SettingsModal.test.js` extended; peripheral (wiring a test can observe).
- Modify: `README.md`: one line in the Features list.
- Test: `web/tests/themeHeadScript.test.js`, `web/tests/retroTokens.test.js`, `web/tests/SprintProgress.test.js` and `web/tests/ButtonGroup.test.js` are new; the rest are extended as listed above.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3 | VP-1 | Task 1 `tests/useTheme.test.js`; Task 7 `tests/SettingsModal.test.js` |
| US-2 | AC-4 | VP-1 | Task 1 `tests/themeHeadScript.test.js`, `tests/useTheme.test.js` |
| US-3 | AC-5 | VP-2 | Task 3 `tests/retroTokens.test.js`; Task 5 and Task 6 Manual; Task 6 `tests/useLabels.test.js` |
| US-4 | AC-6, AC-8, AC-11 | VP-3, VP-5 | Task 3 `tests/priorityContrast.test.js`; Task 4 Manual |
| US-5 | AC-7, AC-8, AC-11 | VP-3, VP-5 | Task 3 `tests/priorityContrast.test.js`; Task 4 Manual |
| US-6 | AC-9, AC-10, AC-11 | VP-4, VP-5 | Task 5, Task 6 tests and Manual |
| US-7 | AC-12 | VP-6 | Task 2 `tests/useMarkdown.test.js` |
| US-8 | AC-13 | VP-3, VP-7 | Task 7 `tests/ButtonGroup.test.js`; Phase 3 Manual |
| US-9 | AC-14 | VP-7 | Task 7 `tests/SettingsModal.test.js`; Phase 3 Manual |
| US-10 | AC-15 | VP-1 | exists: `useCommands.js`; Phase 3 Manual |
| US-11 | AC-16 | VP-8 | Task 8 |

Confidence notes: the claim that no CSS outside `imago-tokens.css` selects on `data-theme` or `prefers-color-scheme` comes from a search of `web/src` for both (hits only in `imago-tokens.css`, `useTheme.js`, `useMarkdown.js` and `index.html`). The claim that `Sheet`'s `bgColor` is a plain string prop with no validator is read from `Sheet.vue` lines 16 to 19. Untested at plan time: every code and CSS snippet below, which each task's own test checks when it is built, and the browser rendering, which only the Manual checks.

## Phase 1: Theme state and tokens

This slice makes the two retro themes exist: the saved choice is read, applied before the first paint and kept, the diagram palette follows Retro Dark, and the token blocks colour the whole board through the tokens components already read. It tests on its own through unit tests and a saved value in `localStorage`, with no Settings button yet.

### Task 1: Theme state and the head script

**Kind:** core (it decides which saved value is restored, applied and stored)
**Breaking cases:** a saved `retro-sepia` or the prefix `retro` must leave the page with no `data-theme` and the theme at System (targets a prefix or `startsWith` check); the old `dk-theme` key holding `retro-dark` must not be accepted (targets a shared list reused for the old key, which only ever held `light` and `dark`).

**Files:**

- Modify: `web/src/composables/useTheme.js`
- Modify: `web/src/preferences.js`
- Modify: `web/index.html`
- Test: `web/tests/useTheme.test.js`
- Create: `web/tests/themeHeadScript.test.js`

**Interfaces:**

- Consumes: `PREFERENCES.theme` is `'diskette.theme'` and `PREFERENCES.oldTheme` is `'dk-theme'` (`web/src/preferences.js`); `localStorage.getItem`, `setItem` and `removeItem`.
- Produces: `useTheme(): { theme: Ref<'system' | 'light' | 'dark' | 'retro-light' | 'retro-dark'>, setTheme: (t: 'system' | 'light' | 'dark' | 'retro-light' | 'retro-dark') => void, isRetro: ComputedRef<boolean> }`.

- [x] **Step 1: Write the failing tests.** In `web/tests/useTheme.test.js`, add these cases inside the existing `describe('the saved theme', ...)`, and a second `describe` for `setTheme`. Test names, verbatim, with the key assertion of each:

  ```
  it('reads retro-light from the current key')
    expect(theme.value).toBe('retro-light'); expect(document.documentElement.dataset.theme).toBe('retro-light')
  it('reads retro-dark from the current key')
    expect(theme.value).toBe('retro-dark'); expect(document.documentElement.dataset.theme).toBe('retro-dark')
  it('falls back to the system for an unknown value in the current key')
    localStorage 'diskette.theme' = 'retro-sepia': expect(theme.value).toBe('system'); expect(document.documentElement.dataset.theme).toBeUndefined()
  it('ignores a retro value in the old key')
    localStorage 'dk-theme' = 'retro-dark': expect(theme.value).toBe('system'); expect(localStorage.getItem('diskette.theme')).toBeNull()
  describe('setTheme')
  it('applies and saves a retro choice')
    setTheme('retro-dark'): expect(localStorage.getItem('diskette.theme')).toBe('retro-dark'); expect(document.documentElement.dataset.theme).toBe('retro-dark')
  it('removes the saved value and the attribute for the system choice')
    setTheme('retro-light') then setTheme('system'): expect(localStorage.getItem('diskette.theme')).toBeNull(); expect(document.documentElement.dataset.theme).toBeUndefined()
  it('reports isRetro for the retro themes only')
    for 'retro-light' and 'retro-dark' isRetro.value is true; for 'system', 'light' and 'dark' it is false
  ```

  The file's `load()` helper (resets modules, imports `useTheme.js`) returns `{ theme, setTheme, isRetro }` after the change; keep using it.

  In the new `web/tests/themeHeadScript.test.js` (happy-dom environment), read `web/index.html` with `readFileSync(new URL('../index.html', import.meta.url), 'utf8')`, take the text of the first `<script>` element that has no `src` with `/<script>([\s\S]*?)<\/script>/`, and run it with `new Function(text)()` after setting `localStorage`. Test names, verbatim:

  ```
  it('applies a saved retro-light before the app loads')
  it('applies a saved retro-dark before the app loads')
  it('still applies a saved dark')
  it('leaves an unknown value off the page')
  it('moves a light value from the old key')
  it('ignores a retro value in the old key')
  ```

  Each clears `localStorage` and `delete document.documentElement.dataset.theme` first. The key assertions are `document.documentElement.dataset.theme` equal to the saved value, `undefined` for the unknown and old-key retro cases, and `localStorage.getItem('diskette.theme')` equal to `'light'` and `localStorage.getItem('dk-theme')` null for the move.

- [x] **Step 2: Run them, watch them fail.** Run in the repository root: `npm --prefix web test -- tests/useTheme.test.js tests/themeHeadScript.test.js`. The retro reads fail on `expect(theme.value).toBe('retro-light')` (received `'system'`), and the head script tests fail on `dataset.theme` being `undefined`. The old-key and unknown cases pass before the change, which is expected: they guard the new code.
- [x] **Step 3: Implement.** In `web/src/composables/useTheme.js` add `const THEMES = ['light', 'dark', 'retro-light', 'retro-dark'];` above `stored`, and rewrite `stored` so the current key is read first and returned when `THEMES.includes(saved)`; otherwise the old key is read, and only `'light'` or `'dark'` there is moved to the current key (set, then remove the old) and returned; anything else returns `'system'`; the whole body stays inside the existing `try` and `catch`. `apply(t)` sets `root.dataset.theme = t` when `THEMES.includes(t)`. Add `const isRetro = computed(() => theme.value === 'retro-light' || theme.value === 'retro-dark');` at module level (import `computed` from `vue`) and return `{ theme, setTheme, isRetro }`. Update the two comments and the `@returns` to name the five values and `isRetro`. In `web/index.html` replace the script with the same logic spelled out for the pre-paint case: read `diskette.theme`; if `['light', 'dark', 'retro-light', 'retro-dark'].indexOf(t) === -1`, read `dk-theme` and, only when it is `light` or `dark`, move it over and use it, else set `t = null`; then `if (t) document.documentElement.dataset.theme = t;`. Mirror the existing script's `try { ... } catch (e) {}` shape. In `web/src/preferences.js` change the comment above `theme` to `// system (absent), light, dark, retro-light or retro-dark`.
- [x] **Step 4: Run them, watch them pass.** `npm --prefix web test -- tests/useTheme.test.js tests/themeHeadScript.test.js`. Then show the tests can fail: change `THEMES.includes(saved)` to `saved.startsWith('retro') || ...`, run, watch `falls back to the system for an unknown value in the current key` fail, and restore.
- [x] **Step 5: Commit.** `feat: accept the retro themes in the saved theme`

### Task 2: Diagrams follow Retro Dark

**Kind:** core (it picks the diagram palette)
**Breaking cases:** `retro-light` chosen while the computer is set to dark must draw the light palette (targets falling through to `prefers-color-scheme` for an unrecognised value); `retro-dark` chosen while the computer is set to light must draw the dark palette.

**Files:**

- Modify: `web/src/composables/useMarkdown.js`
- Test: `web/tests/useMarkdown.test.js`

**Interfaces:**

- Consumes: `document.documentElement.dataset.theme` (set by `useTheme`); `window.matchMedia('(prefers-color-scheme: dark)').matches`.
- Produces: the private `dark(): boolean`, true for `dark` and `retro-dark`, false for `light` and `retro-light`, and the system setting only when no theme is set.

- [x] **Step 1: Write the failing tests.** In the existing `describe('useMarkdown', ...)` of `web/tests/useMarkdown.test.js`, near `it('redraws the diagrams when the theme changes', ...)`, add. The file's `render`, `DIAGRAM` and `mermaid` mocks are used as the neighbouring tests use them; the system setting is stubbed with `window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} })` and restored in `finally`:

  ```
  it('draws diagrams for a dark ground under retro-dark')
    useTheme().setTheme('retro-dark') before render: expect(mermaid.initialize.mock.lastCall[0].darkMode).toBe(true)
  it('draws diagrams for a light ground under retro-light on a computer set to dark')
    matchMedia stub matches: true; setTheme('retro-light'): expect(mermaid.initialize.mock.lastCall[0].darkMode).toBe(false)
  it('redraws the diagrams when the theme changes to retro-dark')
    render, wait for 1 render, setTheme('retro-dark'), wait for 2 renders: darkMode true
  ```

- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- tests/useMarkdown.test.js`: `draws diagrams for a dark ground under retro-dark` fails on `darkMode` being `false`.
- [x] **Step 3: Implement.** In `dark()` replace `set === 'dark'` with `set === 'dark' || set === 'retro-dark'`. The comment above `dark` is not needed; the line is self-explanatory.
- [x] **Step 4: Run them, watch them pass.** Run `npm --prefix web test -- tests/useMarkdown.test.js`. Show the second test can fail: change the condition to `set !== 'light'`, watch `draws diagrams for a light ground under retro-light on a computer set to dark` fail, and restore.
- [x] **Step 5: Commit.** `fix: draw diagrams dark under the Retro Dark theme`

### Task 3: The retro token file and its tests

**Kind:** core (the contrast and cascade guarantees are the tests; the file is data with rules that must not drift)
**Breaking cases:** a retro block that leaves out a token the dark block of `imago-tokens.css` sets must fail (targets a retro theme chosen on a computer set to dark inheriting Gesso's dark value); the default block changing one reference (for example `--lane-todo` to `var(--primary)`) must fail (targets Light and Dark drifting from today).

**Files:**

- Create: `web/src/styles/retro-tokens.css`
- Modify: `web/src/main.js`
- Modify: `web/src/styles/imago-tokens.css`
- Modify: `web/stylelint.config.js`
- Test: `web/tests/priorityContrast.test.js`
- Create: `web/tests/retroTokens.test.js`

**Interfaces:**

- Consumes: the first block that follows a selector in a CSS file, as `tokens(selector)` in `web/tests/priorityContrast.test.js` reads it (`css.indexOf('{', css.indexOf(selector))` up to the next `}`); the retro blocks hold no nested braces.
- Produces: the custom properties below, in `web/src/styles/retro-tokens.css`, and `tokens(css, selector)` in the contrast test (a `css` argument added so one function reads both files).

- [x] **Step 1: Write the failing tests.**

  In `web/tests/priorityContrast.test.js`: read the new file beside the old (`const retroCss = readFileSync(new URL('../src/styles/retro-tokens.css', import.meta.url), 'utf8');`), change `tokens(selector)` to `tokens(css, selector)` and update the three existing calls, and add a `RETRO` constant that `THEMES` spreads, so the new describes below can loop over the retro themes alone:

  ```
  const RETRO = {
    'retro light': tokens(retroCss, ':root[data-theme="retro-light"]'),
    'retro dark': tokens(retroCss, ':root[data-theme="retro-dark"]'),
  };
  ```

  The existing `describe('the priority colors', ...)` loops then cover the five contextual colors on the four surfaces in the retro themes (4.5:1 as text and 3:1 as an icon) and its `reads all five tokens and four surfaces from every block` case covers the new blocks. Add one `describe` per guarantee, verbatim names:

  ```
  describe('the retro label colors')
    it(`${stripe} reads on its own fill in the ${theme} theme`)
      for each of the two retro themes and the stripes green, lime, yellow, orange, red, plum, violet:
      expect(contrast(values[`label-${stripe}`], values[`label-${stripe}-soft`])).toBeGreaterThanOrEqual(4.5)
  describe('the retro text and accent')
    it(`${token} reads on ${surface} in the ${theme} theme`)
      for token in text, text-dim, accent and each of the four SURFACES: ratio >= 4.5
  describe('the retro priority icons and lane dots')
    it(`${token} reads on ${surface} in the ${theme} theme`)
      for token in priority-critical, priority-high, priority-medium, priority-low, priority-trivial,
      lane-backlog, lane-todo, lane-in-progress, lane-review, lane-done and each of the four SURFACES: ratio >= 3
  describe('the retro sidebar')
    it(`text and dim text read on the sidebar and its hover row in the ${theme} theme`)
      for token in text, text-dim and for background in sidebar, sidebar-hover: ratio >= 4.5
    it(`the accent reads on the selected row in the ${theme} theme`)
      contrast(values.accent, values['sidebar-active']) >= 4.5
  ```

  The retro blocks must also hold the sidebar tokens, so the existing `tokens` regex (hex values only) reads them.

  In the new `web/tests/retroTokens.test.js` (node environment, reads the two CSS files; add a private `declarations(css, selector)` that returns `{ name: value }` for every `--name: value;` in the block, with the value trimmed):

  ```
  describe('the default block')
    it('keeps Light and Dark on today\'s references')
      expect(declarations(retroCss, ':root {')).toEqual({
        chrome: 'var(--surface)', 'field-fill': 'var(--bg)', 'outline-fill': 'transparent',
        'sidebar-border': 'var(--border)', 'sidebar-hover': 'var(--hover)', 'sidebar-active': 'var(--accent-soft)',
        'priority-label': 'currentcolor',
        'priority-critical': 'var(--error)', 'priority-high': 'var(--warning)', 'priority-medium': 'var(--success)',
        'priority-low': 'var(--info)', 'priority-trivial': 'var(--secondary)',
        'lane-backlog': 'var(--secondary)', 'lane-todo': 'var(--info)', 'lane-in-progress': 'var(--accent)',
        'lane-review': 'var(--warning)', 'lane-done': 'var(--success)' })
  describe('the retro blocks')
    it(`${theme} sets every token the dark block of the Gesso copy sets`)
      for each name in declarations(imagoCss, ':root[data-theme="dark"]'): expect(Object.keys(declarations(retroCss, selector))).toContain(name)
    it(`${theme} sets every token the components read`)
      the names chrome, field-fill, outline-fill, sidebar-border, sidebar-hover, sidebar-active,
      priority-label, the five priority-*, the five lane-*, and the pair label-green and label-green-soft with the same pair for each of the other six stripes: each is a key
    it(`${theme} sets the color scheme`)
      the block text contains 'color-scheme: light' for retro-light and 'color-scheme: dark' for retro-dark
  ```

  `declarations` needs the `color-scheme` line too, so match it separately with `block.includes(...)`.

- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- tests/priorityContrast.test.js tests/retroTokens.test.js`. They fail because `web/src/styles/retro-tokens.css` does not exist (`ENOENT` on `readFileSync`); once the file exists as an empty file, the assertions fail on `expect(values[name], name).toMatch(...)` and on `toEqual`. A missing file is a missing-name error and does not count, so create the file empty first and run again to see the assertion failures.
- [x] **Step 3: Implement.** Write `web/src/styles/retro-tokens.css` with the content below (one declaration per line, formatted as Prettier formats CSS), add `import '@/styles/retro-tokens.css';` to `web/src/main.js` between the `imago-tokens.css` and `imago-components.css` imports, add `'src/styles/retro-tokens.css'` to `ignoreFiles` in `web/stylelint.config.js`, and add one sentence to the header of `web/src/styles/imago-tokens.css` after its second comment: `/* The Retro Light and Retro Dark themes, with the colors taken from the diskette logo, are in retro-tokens.css, which loads after this file. */`.

  ```css
  /* Tokens the retro themes change. Light and Dark keep today's look: each token in this block holds the reference the code used before the retro themes, so a component reads one name in every theme. */
  :root {
    --chrome: var(--surface);
    --field-fill: var(--bg);
    --outline-fill: transparent;
    --sidebar-border: var(--border);
    --sidebar-hover: var(--hover);
    --sidebar-active: var(--accent-soft);
    --priority-label: currentcolor;
    --priority-critical: var(--error);
    --priority-high: var(--warning);
    --priority-medium: var(--success);
    --priority-low: var(--info);
    --priority-trivial: var(--secondary);
    --lane-backlog: var(--secondary);
    --lane-todo: var(--info);
    --lane-in-progress: var(--accent);
    --lane-review: var(--warning);
    --lane-done: var(--success);
  }

  /* Retro Light: very light warm neutrals, the logo's violet, and its stripes as the contextual colors. Each theme block sets every token the dark blocks of imago-tokens.css set, so a retro theme chosen on a computer set to dark inherits none of Gesso's dark values. */
  :root[data-theme="retro-light"] {
    color-scheme: light;
    --bg: #f7f5f0;
    --surface: #ffffff;
    --surface-2: #f3f0ea;
    --sidebar: #f2efe8;
    --border: #e7e3d9;
    --border-strong: #d3cdc1;
    --hover: #ece8df;
    --track: #e7e3d9;
    --press: rgba(0, 0, 0, 0.1);
    --hover-filter: brightness(0.92);
    --text: #333333;
    --text-dim: #646464;
    --heading: #1b2b52;
    --accent: #705393;
    --accent-hover: #5e4480;
    --accent-soft: #eeeaf2;
    --accent-rgb: 112, 83, 147;
    --on-accent: #ffffff;
    --primary: #705393;
    --primary-soft: #eeeaf2;
    --secondary: #5d6974;
    --secondary-soft: #eceff2;
    --success: #3a743c;
    --success-soft: #e3ece4;
    --warning: #9d561d;
    --warning-soft: #f1e7df;
    --error: #b73d48;
    --error-soft: #f5e4e5;
    --info: #824983;
    --info-soft: #eee6ee;
    --bubble-user: #ffffff;
    --bubble-assistant: #ffffff;
    --checker-base: #dfdbe5;
    --checker-square: #cac4d3;
    --shadow-raise: 0 6px 18px rgba(0, 0, 0, 0.14);
    --shadow-toast: 0 8px 24px rgba(0, 0, 0, 0.16);
    --shadow-float: 0 12px 32px rgba(0, 0, 0, 0.16);
    --shadow-dialog: 0 16px 40px rgba(0, 0, 0, 0.22);
    --scrim: rgba(0, 0, 0, 0.34);
    --viz-1: #705393;
    --viz-2: #e07b29;
    --viz-3: #4c994f;
    --viz-4: #f9c327;
    --viz-5: #824983;
    --viz-6: #87bc46;
    --viz-7: #c5424d;
    --viz-8: #5d6974;
    --seq-1: #e5e0ec;
    --seq-2: #d1c8dc;
    --seq-3: #bdb0cd;
    --seq-4: #a998be;
    --seq-5: #927cad;
    --seq-6: #7e649e;
    --seq-7: #3d2b57;
    --chrome: var(--bg);
    --field-fill: var(--surface);
    --outline-fill: var(--surface);
    --sidebar-border: #e2ddd1;
    --sidebar-hover: #e8e4da;
    --sidebar-active: #e5dfe0;
    --priority-label: var(--text);
    --priority-critical: #c5424d;
    --priority-high: #c76d24;
    --priority-medium: #a27f19;
    --priority-low: #4a944d;
    --priority-trivial: #705393;
    --lane-backlog: #5d6974;
    --lane-todo: #705393;
    --lane-in-progress: #a27f19;
    --lane-review: #c76d24;
    --lane-done: #4a944d;
    --label-green: #376e39;
    --label-green-soft: #cfe3cf;
    --label-lime: #51712a;
    --label-lime-soft: #dfedcd;
    --label-yellow: #866915;
    --label-yellow-soft: #fdefc5;
    --label-orange: #96521b;
    --label-orange-soft: #f7dbc5;
    --label-red: #a2363f;
    --label-red-soft: #efcccf;
    --label-plum: #7e477f;
    --label-plum-soft: #ddcede;
    --label-violet: #6a4f8c;
    --label-violet-soft: #d8d1e2;
  }

  /* Retro Dark: today's graphite neutrals with the sidebar one shade apart, the logo's violet, and its stripes lightened for a dark ground. */
  :root[data-theme="retro-dark"] {
    color-scheme: dark;
    --bg: #141414;
    --surface: #1d1d1d;
    --surface-2: #262626;
    --sidebar: #191919;
    --border: #2e2e2e;
    --border-strong: #3d3d3d;
    --hover: #272727;
    --track: #2e2e2e;
    --press: rgba(255, 255, 255, 0.08);
    --hover-filter: brightness(1.08);
    --text: #e8e7e4;
    --text-dim: #9a9893;
    --heading: #c0d0f5;
    --accent: #ab92d9;
    --accent-hover: #c2aee6;
    --accent-soft: #322f39;
    --accent-rgb: 171, 146, 217;
    --on-accent: #141414;
    --primary: #ab92d9;
    --primary-soft: #322f39;
    --secondary: #aba8a2;
    --secondary-soft: #272727;
    --success: #60a462;
    --success-soft: #263027;
    --warning: #e07b29;
    --warning-soft: #382a1f;
    --error: #d67981;
    --error-soft: #372a2b;
    --info: #ae89ae;
    --info-soft: #312c31;
    --bubble-user: #262626;
    --bubble-assistant: #1d1d1d;
    --checker-base: #1f1f1f;
    --checker-square: #2a2a2a;
    --shadow-raise: 0 6px 18px rgba(0, 0, 0, 0.4);
    --shadow-toast: 0 8px 24px rgba(0, 0, 0, 0.45);
    --shadow-float: 0 12px 32px rgba(0, 0, 0, 0.5);
    --shadow-dialog: 0 16px 40px rgba(0, 0, 0, 0.55);
    --scrim: rgba(0, 0, 0, 0.55);
    --viz-1: #ab92d9;
    --viz-2: #f0a050;
    --viz-3: #7cbf6e;
    --viz-4: #f9c327;
    --viz-5: #c48ac2;
    --viz-6: #a8d15f;
    --viz-7: #ea7a82;
    --viz-8: #b3a789;
    --seq-1: #2c2340;
    --seq-2: #3d3058;
    --seq-3: #54417a;
    --seq-4: #705393;
    --seq-5: #8e72b8;
    --seq-6: #ab92d9;
    --seq-7: #d9ccef;
    --chrome: var(--bg);
    --field-fill: var(--surface);
    --outline-fill: var(--surface);
    --sidebar-border: #292929;
    --sidebar-hover: #242424;
    --sidebar-active: #322e3a;
    --priority-label: var(--text);
    --priority-critical: #c5424d;
    --priority-high: #e07b29;
    --priority-medium: #f9c327;
    --priority-low: #4c994f;
    --priority-trivial: #80669f;
    --lane-backlog: #aba8a2;
    --lane-todo: #80669f;
    --lane-in-progress: #f9c327;
    --lane-review: #e07b29;
    --lane-done: #4c994f;
    --label-green: #82b884;
    --label-green-soft: #2d462e;
    --label-lime: #9ec969;
    --label-lime-soft: #40512b;
    --label-yellow: #f9c327;
    --label-yellow-soft: #665420;
    --label-orange: #e9a065;
    --label-orange-soft: #5d3c21;
    --label-red: #da888f;
    --label-red-soft: #54292d;
    --label-plum: #b28eb2;
    --label-plum-soft: #3e2c3f;
    --label-violet: #a593bb;
    --label-violet-soft: #382f44;
  }
  ```

  The two retro blocks hold no `--*-tint` token: the tints in `imago-tokens.css` are `color-mix` over the base colors on the same element, so they follow the retro base colors without a restatement. The values are the ones in `mockup/styles/tokens.css` in this ticket's folder, which `mockup/snapshots/palette.html` shows with their contrast ratios.
- [x] **Step 4: Run them, watch them pass.** `npm --prefix web test -- tests/priorityContrast.test.js tests/retroTokens.test.js`, then `npm --prefix web run lint:css` and `npm --prefix web run lint:format`. If a contrast pair fails, report the pair and its ratio; do not change a hex value. Show the cascade test can fail: delete `--seq-7` from the Retro Light block, watch `retro-light sets every token the dark block of the Gesso copy sets` fail, and restore it; change `--lane-todo` in the default block to `var(--primary)`, watch `keeps Light and Dark on today's references` fail, and restore it.
- [x] **Step 5: Commit.** `feat: add the Retro Light and Retro Dark token blocks`

### Testing

- [x] **Unit** · `web/tests/useTheme.test.js` (the five values read, applied, saved and removed; an unknown value and a retro value in the old key fall back to System), `web/tests/themeHeadScript.test.js` (the head script applies the four values and ignores the rest), `web/tests/useMarkdown.test.js` (`retro-dark` draws dark, `retro-light` draws light on a computer set to dark), `web/tests/priorityContrast.test.js` (every contrast pair in both retro blocks) and `web/tests/retroTokens.test.js` (the default block and the full-set check). Run `npm --prefix web test` and `npm --prefix web run lint`.
- [x] **Feature** · N/A: no route, API or CLI behaviour changes; the unit tests drive the module and the CSS file directly, and the Manual drives the page.
- [x] **Verification** · Spec VP-1 (the stored value and the first paint), VP-5 (contrast) and VP-6 (diagrams), once their Verified when lines hold; use the `verification` skill.

##### Manual *(covers VP-1, VP-5, VP-6)*

1. From the repository root, start the board with hot reload in the foreground: `make dev`. It serves the demo project at http://localhost:5173.
2. Open http://localhost:5173 in a browser with the computer set to light, and open the browser's developer console.
3. Run in the console: `localStorage.setItem('diskette.theme', 'retro-light')`
4. Reload the page, and expect the board on very light warm neutrals with a violet accent (the page background reads `rgb(247, 245, 240)`: run `getComputedStyle(document.body).backgroundColor`).
5. Run in the console: `document.documentElement.dataset.theme`, and expect `retro-light`.
6. Run in the console: `localStorage.setItem('diskette.theme', 'retro-dark')`, reload, and expect graphite neutrals with a violet accent (`getComputedStyle(document.body).backgroundColor` reads `rgb(20, 20, 20)`).
7. Run in the console: `localStorage.setItem('diskette.theme', 'retro-sepia')`, reload, and expect no `data-theme` on the root (`document.documentElement.dataset.theme` is `undefined`) and the Light look on a computer set to light.
8. Set the computer to dark, run `localStorage.setItem('diskette.theme', 'retro-light')`, reload, and expect Retro Light even though the computer is set to dark (`getComputedStyle(document.body).backgroundColor` reads `rgb(247, 245, 240)`).
9. Run `localStorage.setItem('diskette.theme', 'retro-dark')` with the computer set to light, reload, and expect Retro Dark (`getComputedStyle(document.body).backgroundColor` reads `rgb(20, 20, 20)`).
10. Open a ticket whose body holds a diagram, in Retro Dark, and expect the diagram's text readable on the dark ground; switch to `retro-light` the same way and expect it readable on the light ground.
11. Cleanup: run `localStorage.removeItem('diskette.theme')` in the console, reload, and stop `make dev` with Ctrl+C.

## Phase 2: Retro-scoped component rules

This slice makes the components read the new tokens: the bars, the search trigger, the outline buttons and the sidebar, then the lane dots, priority icons and the sprint bar, then the labels. Light and Dark stay identical because every new token defaults to today's reference. It tests on its own with a saved retro value, as in Phase 1.

### Task 4: Bars, search trigger, outline buttons and sidebar

**Kind:** peripheral (UI wiring and styling; the unit tests observe classes, and the browser proves the colors)
**Breaking cases:** in Light and Dark the top bar, page header, search trigger, outline button and sidebar must keep their computed colors (targets a default that differs from the old reference); a hovered or pressed outline button in a retro theme must still show its accent tint over the surface fill (targets the new base fill outranking the hover rule).

**Files:**

- Modify: `web/src/components/containers/Sheet.vue`
- Modify: `web/src/components/containers/Toolbar.vue`
- Modify: `web/src/components/shells/AppBar.vue`
- Modify: `web/src/components/shells/PageHeader.vue`
- Modify: `web/src/components/command/CommandPaletteTrigger.vue`
- Modify: `web/src/components/controls/Button.vue`
- Modify: `web/src/components/sidebar/Sidebar.vue`
- Test: `web/tests/Sheet.test.js`, `web/tests/Toolbar.test.js`, `web/tests/AppBar.test.js`, `web/tests/PageHeader.test.js`, `web/tests/CommandPaletteTrigger.test.js`

**Interfaces:**

- Consumes: `Sheet` props `bgColor` (string), `Toolbar` prop `bgColor`; the tokens `--chrome`, `--field-fill`, `--outline-fill`, `--sidebar-border`, `--sidebar-hover` and `--sidebar-active` from `web/src/styles/retro-tokens.css`.
- Produces: `Sheet` classes `sheet-bg-color-chrome` and `sheet-bg-color-field`, which set `--sheet-bg-color` to `var(--chrome)` and `var(--field-fill)`.

- [x] **Step 1: Write the failing tests.** Verbatim names and key assertions:

  ```
  Sheet.test.js:    it('gives a chrome sheet its class')       expect(mount({ bgColor: 'chrome' }).classList.contains('sheet-bg-color-chrome')).toBe(true)
  Sheet.test.js:    it('gives a field sheet its class')        expect(mount({ bgColor: 'field' }).classList.contains('sheet-bg-color-field')).toBe(true)
  Toolbar.test.js:  it('passes the chrome fill to its sheet')  expect(mount({ bgColor: 'chrome' }).classList.contains('sheet-bg-color-chrome')).toBe(true)
  AppBar.test.js:   it('draws on the chrome fill')             expect(header.classList.contains('sheet-bg-color-chrome')).toBe(true)
  PageHeader.test.js: it('draws on the chrome fill')           expect(render({ title: 'Board' }).classList.contains('sheet-bg-color-chrome')).toBe(true)
  CommandPaletteTrigger.test.js: it('draws its surface on the search fill')
                                  expect(root.querySelector('.command-palette-trigger-surface').classList.contains('sheet-bg-color-field')).toBe(true)
  ```

  Use each file's own `mount` or `render` helper. `AppBar.test.js` uses `await mount({ default: () => h('i') })` and its returned `header`.
- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- tests/Sheet.test.js tests/Toolbar.test.js tests/AppBar.test.js tests/PageHeader.test.js tests/CommandPaletteTrigger.test.js`: each new case fails on `toBe(true)` (received `false`, because `sheet-bg-color-sidebar`, `sheet-bg-color-surface` and `sheet-bg-color-bg` are the current classes).
- [x] **Step 3: Implement.** In `Sheet.vue` widen the `bgColor` JSDoc and the `PropType` union to add `'chrome'` and `'field'`, with one clause each in the JSDoc (`chrome` is the fill of the app bar and page headers, `field` is the fill of a field set on a bar), and add two scoped rules after `.sheet-bg-color-sidebar`: `.sheet-bg-color-chrome { --sheet-bg-color: var(--chrome); }` and `.sheet-bg-color-field { --sheet-bg-color: var(--field-fill); }`. In `Toolbar.vue` add `'chrome'` to the `bgColor` union and its JSDoc. In `AppBar.vue` pass `bg-color="chrome"`, in `PageHeader.vue` pass `bg-color="chrome"`, in `CommandPaletteTrigger.vue` pass `bg-color="field"`. In `Button.vue`, in the `.button-variant-outline` rule, add `background: var(--outline-fill);` and update the comment above the rule to say the fill is the `--outline-fill` token, transparent in Light and Dark, so an outline button over a retro bar reads white. In `Sidebar.vue`, add to the scoped `.sidebar` rule the three lines `--border: var(--sidebar-border);`, `--hover: var(--sidebar-hover);` and `--accent-soft: var(--sidebar-active);` with a comment that says the sidebar's rows, divider and footer read these three names, so a theme gives the sidebar its own. The mockup in this ticket's folder is a frozen design record, so its `mockup/styles/mock.css` is not changed.
- [x] **Step 4: Run them, watch them pass.** Run `npm --prefix web test -- tests/Sheet.test.js tests/Toolbar.test.js tests/AppBar.test.js tests/PageHeader.test.js tests/CommandPaletteTrigger.test.js`, then `npm --prefix web run lint`. Show one test can fail: change `AppBar.vue` back to `bg-color="sidebar"`, watch `draws on the chrome fill` fail, and restore.
- [x] **Step 5: Commit.** `feat: read bar, search, outline and sidebar fills from tokens`

Covered by: the class tests above for the wiring, and the Phase 2 Manual for the colors.

States to check in a real browser (Phase 2 Manual): hover on the search trigger (the fill goes to `--hover`), hover and pressed on an outline button (the accent tint appears), focus on a sidebar row and on the search trigger (a violet ring in the retro themes), the open Settings dialog and an open menu over a retro bar, Retro Light, Retro Dark, Light and Dark unchanged, and 390 px (the sidebar as a bottom sheet in each theme).

### Task 5: Lane dots, priority icons and names, and the sprint bar

**Kind:** peripheral (token wiring; the one string table has a unit test)
**Breaking cases:** a column the board does not know (a custom lane) must still get `var(--secondary)` (targets the fallback being lost when the table keys change); the priority name in Light and Dark must keep inheriting the icon's tone color (targets the label token defaulting to something other than `currentcolor`).

**Files:**

- Modify: `web/src/composables/useBoard.js`
- Modify: `web/src/components/ticket/PriorityMark.vue`
- Modify: `web/src/components/shells/SprintProgress.vue`
- Test: `web/tests/useBoard.test.js`
- Create: `web/tests/SprintProgress.test.js`

**Interfaces:**

- Consumes: `columnDot(name: string): string` in `web/src/composables/useBoard.js`, exported through `useBoard()`; `ProgressBar` takes `color` from the shared set; `useTheme()`'s `isRetro`; the tokens `--lane-*`, `--priority-*` and `--priority-label`.
- Produces: `columnDot` returns `var(--lane-backlog)`, `var(--lane-todo)`, `var(--lane-in-progress)`, `var(--lane-review)` or `var(--lane-done)` for the five known columns and `var(--secondary)` for any other; `SprintProgress` gives its `ProgressBar` `color="success"` in Light and Dark and `color="primary"` in a retro theme.

- [x] **Step 1: Write the failing tests.** Verbatim:

  ```
  useBoard.test.js:  describe('useBoard columnDot')
    it('names a lane token for each known column')
      const { columnDot } = useBoard(); expect(['backlog', 'todo', 'in-progress', 'review', 'done'].map(columnDot)).toEqual([
        'var(--lane-backlog)', 'var(--lane-todo)', 'var(--lane-in-progress)', 'var(--lane-review)', 'var(--lane-done)'])
    it('keeps the secondary color for a column it does not know')
      expect(columnDot('qa')).toBe('var(--secondary)')
  SprintProgress.test.js (happy-dom, mounts SprintProgress with sprint { done_points: 3, scope_points: 8 } and days { text: '', late: false, pace: null })
    it('draws a success bar in Light')             setTheme('light'); expect(root.querySelector('.progress-bar').getAttribute('data-color')).toBe('success')
    it('draws a success bar in Dark')              setTheme('dark'); the same expectation
    it('draws a primary bar in a retro theme')     setTheme('retro-light'); expect(root.querySelector('.progress-bar').getAttribute('data-color')).toBe('primary')
    it('fills the bar to the share of points done') expect(root.querySelector('.progress-bar-fill').style.width).toBe('37.5%')
  ```

  The first two `SprintProgress` cases guard that Light and Dark still go through `color="success"`; the last uses non-round input (3 of 8).
- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- tests/useBoard.test.js tests/SprintProgress.test.js`: the `columnDot` case fails on `toEqual` (received `'var(--secondary)'`, `'var(--info)'`, and so on), and `draws a primary bar in a retro theme` fails on `toBe('primary')` (received `'success'`).
- [x] **Step 3: Implement.** In `useBoard.js` change `DOTS` to `backlog: 'var(--lane-backlog)'`, `todo: 'var(--lane-todo)'`, `'in-progress': 'var(--lane-in-progress)'`, `review: 'var(--lane-review)'`, `done: 'var(--lane-done)'` and keep `columnDot`'s `|| 'var(--secondary)'`. In `PriorityMark.vue` change the five tone rules to `color: var(--priority-critical)`, `var(--priority-high)`, `var(--priority-medium)`, `var(--priority-low)` and `var(--priority-trivial)`, and give `.priority-mark-label` `color: var(--priority-label);`, with a comment that the token is `currentcolor` in Light and Dark, so the name takes the icon's tone, and `--text` in the retro themes. In `SprintProgress.vue` import `useTheme`, read `isRetro` from it, and give the `ProgressBar` `:color="isRetro ? 'primary' : 'success'"`: Light and Dark keep `success`, the retro themes draw `primary`.
- [x] **Step 4: Run them, watch them pass.** Run `npm --prefix web test -- tests/useBoard.test.js tests/SprintProgress.test.js`, then `npm --prefix web run lint`. Show one test can fail: change `'var(--lane-todo)'` back to `'var(--info)'`, watch `names a lane token for each known column` fail, and restore.
- [x] **Step 5: Commit.** `feat: read lane, priority and sprint bar colors from tokens`

Covered by: the tests above for the strings and the class, and the Phase 2 Manual for the colors.

States to check in a real browser (Phase 2 Manual): hover on a card and on a priority menu row (the icon keeps its color), focus on a card, the open priority menu and the open filter menu, Retro Light, Retro Dark, Light and Dark unchanged, and 390 px (a lane header and a card on a phone).

### Task 6: Seven label stripes in the retro themes

**Kind:** core (the mapping must keep every label's color in Light and Dark)
**Breaking cases:** a label named `constructor` must get a stripe and not an inherited property (targets `LABEL_STRIPES[name]` on a plain object, which `Object.hasOwn` in the existing code avoids); the same name must give the same stripe on every call and across themes (targets a hash that reads state).

**Files:**

- Modify: `web/src/composables/useLabels.js`
- Modify: `web/src/components/ticket/LabelChip.vue`
- Test: `web/tests/useLabels.test.js`, `web/tests/LabelChip.test.js`

**Interfaces:**

- Consumes: `useTheme(): { isRetro: ComputedRef<boolean>, setTheme }` from Task 1; `Chip` props `color` and the attribute pass-through of `class` and `style` to its `Sheet` root.
- Produces: `useLabels(): { labelColor: (name: string) => 'primary' | 'error' | 'success' | 'info' | 'warning', labelStripe: (name: string) => 'green' | 'lime' | 'yellow' | 'orange' | 'red' | 'plum' | 'violet' | undefined }`. `labelStripe` is `undefined` unless a retro theme is on.

- [x] **Step 1: Write the failing tests.** Give `web/tests/useLabels.test.js` the first line `// @vitest-environment happy-dom` (the module now imports `useTheme.js`, which touches `document` when it loads), import `useTheme`, and add an `afterEach(() => useTheme().setTheme('system'))`. Verbatim:

  ```
  useLabels.test.js
    it('keeps every label color the same in the retro themes')
      for 'retro-light' and 'retro-dark': setTheme(theme); labelColor(name) still returns editor primary, bug error, models success, ux info, infra warning, web info, accessibility warning, 'Quality of Life' error and constructor info
    it('gives no stripe outside the retro themes')
      for 'system', 'light', 'dark': setTheme(theme); expect(labelStripe('editor')).toBeUndefined()
    it('gives each fixed label its hue family in the retro themes')
      setTheme('retro-light'); expect(['editor', 'bug', 'models', 'ux', 'infra'].map(labelStripe)).toEqual(['violet', 'red', 'green', 'plum', 'orange'])
    it('spreads the other labels over all seven stripes')
      setTheme('retro-dark'); const names = Array.from({ length: 200 }, (_, i) => `label-${i}`)
      expect(new Set(names.map(labelStripe))).toEqual(new Set(['green', 'lime', 'yellow', 'orange', 'red', 'plum', 'violet']))
    it('gives the same label the same stripe every time and in both retro themes')
      expect(labelStripe('web')) is equal on two calls and equal after setTheme('retro-light') then setTheme('retro-dark')
    it('gives a label named like an object property a stripe')
      setTheme('retro-light'); expect(['green', 'lime', 'yellow', 'orange', 'red', 'plum', 'violet']).toContain(labelStripe('constructor'))
  LabelChip.test.js
    it('draws no stripe class in Light')
      setTheme('light'); expect(mount({ text: 'web' }).querySelector('.chip').classList.contains('label-chip-striped')).toBe(false)
    it('keeps its color attribute in Light and Dark')
      setTheme('dark'); expect(mount({ text: 'bug' }).querySelector('.chip').getAttribute('data-color')).toBe('error')
    it('draws its stripe in a retro theme')
      setTheme('retro-light'); const chip = mount({ text: 'bug' }).querySelector('.chip'); expect(chip.classList.contains('label-chip-striped')).toBe(true);
      expect(chip.style.getPropertyValue('--label-stripe')).toBe('var(--label-red)'); expect(chip.style.getPropertyValue('--label-stripe-soft')).toBe('var(--label-red-soft)')
    it('keeps its color attribute in a retro theme')
      setTheme('retro-dark'); expect(mount({ text: 'bug' }).querySelector('.chip').getAttribute('data-color')).toBe('error')
    it('follows a theme change while mounted')
      mount in 'light', setTheme('retro-dark'), await nextTick(): the chip has the class
  ```

  The `LabelChip` tests import `useTheme` from `@/composables/useTheme.js` and clean up with `setTheme('system')` in the existing `afterEach`.
- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- tests/useLabels.test.js tests/LabelChip.test.js`: the new `useLabels` cases fail on `labelStripe is not a function` (a missing name), so first add `labelStripe` as a stub that returns `undefined` and run again: `gives each fixed label its hue family in the retro themes` fails on `toEqual` (received an array of `undefined`) and `draws its stripe in a retro theme` fails on `toBe(true)`.
- [x] **Step 3: Implement.** In `web/src/composables/useLabels.js`: lift the loop into a private `hash(name)` above both functions (`let h = 0; for (...) h = (h * 31 + name.charCodeAt(i)) >>> 0; return h;`), let `labelColor` call it and keep `COLORS[hash(name) % COLORS.length]` and the `Object.hasOwn` check exactly, add `const STRIPE_LABELS = { editor: 'violet', bug: 'red', models: 'green', ux: 'plum', infra: 'orange' };` and `const STRIPES = ['green', 'lime', 'yellow', 'orange', 'red', 'plum', 'violet'];`, and add `labelStripe(name)`: `if (!isRetro.value) return undefined; if (Object.hasOwn(STRIPE_LABELS, name)) return STRIPE_LABELS[name]; return STRIPES[hash(name) % STRIPES.length];` where `const { isRetro } = useTheme();` is read once at module level (import `useTheme` from `@/composables/useTheme.js`). Update the file's top comment and the JSDoc `@returns` to list both functions. In `LabelChip.vue`: `const { labelColor, labelStripe } = useLabels();`, a `computed` named `stripe` over `labelStripe(props.text)`, and on the `Chip` add `:class="{ 'label-chip-striped': stripe }"` and `:style="stripe ? { '--label-stripe': `var(--label-${stripe})`, '--label-stripe-soft': `var(--label-${stripe}-soft)` } : undefined"`. Add a scoped style block:

  ```css
  /* A retro theme gives each label one of seven stripes: the chip's color, label color and tint come from the stripe, and its text is the stripe color itself, which the token tests hold to 4.5:1 on its fill. The doubled class outranks Chip's soft color rule. */
  .label-chip-striped.chip {
    --color: var(--label-stripe);
    --color-label: var(--label-stripe);
    --color-tint: var(--label-stripe-soft);
    --color-tint-hover: var(--label-stripe-soft);
    color: var(--color-label);
  }
  ```

  The mockup in this ticket's folder is a frozen design record, so its `mockup/styles/mock.css` is not changed.
- [x] **Step 4: Run them, watch them pass.** Run `npm --prefix web test -- tests/useLabels.test.js tests/LabelChip.test.js`, then `npm --prefix web test` and `npm --prefix web run lint`. Show the tests can fail: make `labelStripe` return a stripe in every theme, watch `gives no stripe outside the retro themes` fail; change the hash multiplier in `labelColor` from `31` to `33`, watch `gives each label its color` fail, and restore both.
- [x] **Step 5: Commit.** `feat: draw labels in seven stripes under the retro themes`

Covered by: the tests above for the mapping and the class, and the Phase 2 Manual for the colors.

States to check in a real browser (Phase 2 Manual): hover on a label chip's close button where a label is closable (the drawer's labels), focus on a chip's close button (a violet ring), the open label menu where one exists, Retro Light, Retro Dark, Light and Dark unchanged, and 390 px (labels wrapping on a card).

### Testing

- [x] **Unit** · `web/tests/Sheet.test.js`, `web/tests/Toolbar.test.js`, `web/tests/AppBar.test.js`, `web/tests/PageHeader.test.js`, `web/tests/CommandPaletteTrigger.test.js` (the two new fills and each component's choice), `web/tests/useBoard.test.js` and `web/tests/SprintProgress.test.js` (lane tokens, the unknown-column fallback, the sprint bar's color in each theme and its fill), `web/tests/useLabels.test.js` and `web/tests/LabelChip.test.js` (the five-color mapping unchanged, the seven-stripe mapping, the class and custom properties). Run `npm --prefix web test` and `npm --prefix web run lint`.
- [x] **Feature** · N/A: no route, API or CLI behaviour changes; the colors are CSS, which the Manual checks.
- [x] **Verification** · Spec VP-2 (Light and Dark unchanged), VP-3 (retro surfaces) and VP-4 (stripes), once their Verified when lines hold; use the `verification` skill.

##### Manual *(covers VP-2, VP-3, VP-4)*

1. Give the demo project labels and priorities. From the repository root, run `make dev` once so `.dev/demo` is seeded, stop it with Ctrl+C, then run these in `/storage/development/lioneil/diskette/.dev/demo`, where `../diskette` is the binary `make dev` built:

   ```
   ../diskette edit SEL-0002 --priority Critical --label editor --label bug
   ../diskette edit SEL-0003 --priority High --label models --label ux
   ../diskette edit SEL-0006 --priority Medium --label infra --label web
   ../diskette edit SEL-0007 --priority Low --label accessibility --label "Quality of Life"
   ../diskette edit SEL-0008 --priority Trivial --label constructor --label label-1 --label label-2
   ```

2. Run `make dev` from the repository root and open http://localhost:5173 on the Board page, with the computer set to light.
3. In the console run `localStorage.setItem('diskette.theme', 'light')` and reload.
4. Run this in the console and expect the values after it (Light, today's values):

   ```
   const c = (sel) => getComputedStyle(document.querySelector(sel)).backgroundColor;
   [c('header.app-bar'), c('header.page-header'), c('.command-palette-trigger-surface'), c('#side')].join(' | ')
   ```

   Expect `rgb(255, 255, 255) | rgb(255, 255, 255) | rgb(243, 243, 243) | rgb(255, 255, 255)`.
5. Run this in the console and expect `rgb(193, 46, 46)` for the first card with a Critical priority, and then `rgb(193, 46, 46)` again for its priority name (the name inherits the icon's tone):

   ```
   const p = document.querySelector('.priority-mark-critical');
   [getComputedStyle(p.querySelector('.priority-mark-icon')).color, getComputedStyle(p.querySelector('.priority-mark-label')).color].join(' | ')
   ```

6. Run this in the console and expect the five lane dots `rgb(93, 105, 116)`, `rgb(56, 106, 158)`, `rgb(24, 72, 204)`, `rgb(140, 94, 0)`, `rgb(10, 118, 79)` (backlog, todo, in progress, review, done):

   ```
   ['backlog', 'todo', 'in-progress', 'review', 'done'].map((n) => getComputedStyle(document.querySelector(`#col-${n} .status-dot`)).backgroundColor).join(' | ')
   ```

7. Run this in the console and expect no chip to have the class `label-chip-striped` and the `data-color` of `editor`, `bug`, `models`, `ux` and `infra` to read `primary`, `error`, `success`, `info`, `warning`:

   ```
   [...document.querySelectorAll('.chip')].map((e) => `${e.textContent.trim()}:${e.dataset.color}:${e.classList.contains('label-chip-striped')}`).join('\n')
   ```

8. Open the Planning page and run this in the console, and expect the fill to read `rgb(10, 118, 79)`:

   ```
   getComputedStyle(document.querySelector('.sprint-progress .progress-bar-fill')).backgroundColor
   ```

9. Dark: on the Board page run `localStorage.setItem('diskette.theme', 'dark')` in the console and reload.
10. Run this in the console and expect `rgb(29, 29, 29) | rgb(29, 29, 29) | rgb(20, 20, 20) | rgb(29, 29, 29)`:

    ```
    const c = (sel) => getComputedStyle(document.querySelector(sel)).backgroundColor;
    [c('header.app-bar'), c('header.page-header'), c('.command-palette-trigger-surface'), c('#side')].join(' | ')
    ```

11. Run this in the console and expect `rgb(217, 112, 92) | rgb(217, 112, 92)` (the icon, then the name):

    ```
    const p = document.querySelector('.priority-mark-critical');
    [getComputedStyle(p.querySelector('.priority-mark-icon')).color, getComputedStyle(p.querySelector('.priority-mark-label')).color].join(' | ')
    ```

12. Run this in the console and expect `rgb(171, 168, 162) | rgb(125, 160, 196) | rgb(102, 144, 245) | rgb(207, 154, 63) | rgb(95, 163, 114)`:

    ```
    ['backlog', 'todo', 'in-progress', 'review', 'done'].map((n) => getComputedStyle(document.querySelector(`#col-${n} .status-dot`)).backgroundColor).join(' | ')
    ```

13. Run this in the console and expect every chip to end in `false`, with `editor`, `bug`, `models`, `ux` and `infra` reading `primary`, `error`, `success`, `info`, `warning`:

    ```
    [...document.querySelectorAll('.chip')].map((e) => `${e.textContent.trim()}:${e.dataset.color}:${e.classList.contains('label-chip-striped')}`).join('\n')
    ```

14. Open the Planning page, run this in the console, and expect `rgb(95, 163, 114)`:

    ```
    getComputedStyle(document.querySelector('.sprint-progress .progress-bar-fill')).backgroundColor
    ```

15. Retro Light: go back to the Board page, run `localStorage.setItem('diskette.theme', 'retro-light')` in the console and reload.
16. Run this in the console and expect `rgb(247, 245, 240) | rgb(247, 245, 240) | rgb(255, 255, 255) | rgb(242, 239, 232)`:

    ```
    const c = (sel) => getComputedStyle(document.querySelector(sel)).backgroundColor;
    [c('header.app-bar'), c('header.page-header'), c('.command-palette-trigger-surface'), c('#side')].join(' | ')
    ```

17. Run this in the console and expect `rgb(197, 66, 77) | rgb(51, 51, 51)` (the icon, then the name in `--text`):

    ```
    const p = document.querySelector('.priority-mark-critical');
    [getComputedStyle(p.querySelector('.priority-mark-icon')).color, getComputedStyle(p.querySelector('.priority-mark-label')).color].join(' | ')
    ```

18. Run this in the console and expect `rgb(93, 105, 116) | rgb(112, 83, 147) | rgb(162, 127, 25) | rgb(199, 109, 36) | rgb(74, 148, 77)`:

    ```
    ['backlog', 'todo', 'in-progress', 'review', 'done'].map((n) => getComputedStyle(document.querySelector(`#col-${n} .status-dot`)).backgroundColor).join(' | ')
    ```

19. Run this in the console and expect `editor:true:rgb(106, 79, 140):rgb(216, 209, 226)`, `bug:true:rgb(162, 54, 63):rgb(239, 204, 207)`, `models:true:rgb(55, 110, 57):rgb(207, 227, 207)`, `ux:true:rgb(126, 71, 127):rgb(221, 206, 222)` and `infra:true:rgb(150, 82, 27):rgb(247, 219, 197)` (the striped class, the text, then the fill):

    ```
    [...document.querySelectorAll('.chip')].map((e) => `${e.textContent.trim()}:${e.classList.contains('label-chip-striped')}:${getComputedStyle(e).color}:${getComputedStyle(e).backgroundColor}`).join('\n')
    ```

20. In the same output, check that `accessibility`, `Quality of Life`, `web`, `label-1` and `label-2` each have the striped class, then reload and check that `label-1` keeps the same text and fill colors.
21. Open the Planning page, run this in the console, and expect `rgb(112, 83, 147)`:

    ```
    getComputedStyle(document.querySelector('.sprint-progress .progress-bar-fill')).backgroundColor
    ```

22. Still in Retro Light, hover the search trigger and expect its fill to change to `rgb(236, 232, 223)`; hover an outline button (for example Clear filters on a filtered Tickets page) and expect the violet tint over the white fill; Tab to the search trigger and expect a violet focus ring; open a menu over the bar and expect it white.
23. Retro Dark: go back to the Board page, run `localStorage.setItem('diskette.theme', 'retro-dark')` in the console and reload.
24. Run this in the console and expect `rgb(20, 20, 20) | rgb(20, 20, 20) | rgb(29, 29, 29) | rgb(25, 25, 25)`:

    ```
    const c = (sel) => getComputedStyle(document.querySelector(sel)).backgroundColor;
    [c('header.app-bar'), c('header.page-header'), c('.command-palette-trigger-surface'), c('#side')].join(' | ')
    ```

25. Run this in the console and expect `rgb(197, 66, 77) | rgb(232, 231, 228)`:

    ```
    const p = document.querySelector('.priority-mark-critical');
    [getComputedStyle(p.querySelector('.priority-mark-icon')).color, getComputedStyle(p.querySelector('.priority-mark-label')).color].join(' | ')
    ```

26. Run this in the console and expect `rgb(171, 168, 162) | rgb(128, 102, 159) | rgb(249, 195, 39) | rgb(224, 123, 41) | rgb(76, 153, 79)`:

    ```
    ['backlog', 'todo', 'in-progress', 'review', 'done'].map((n) => getComputedStyle(document.querySelector(`#col-${n} .status-dot`)).backgroundColor).join(' | ')
    ```

27. Run this in the console and expect the `editor` line to read `editor:true:rgb(165, 147, 187):rgb(56, 47, 68)`:

    ```
    [...document.querySelectorAll('.chip')].map((e) => `${e.textContent.trim()}:${e.classList.contains('label-chip-striped')}:${getComputedStyle(e).color}:${getComputedStyle(e).backgroundColor}`).join('\n')
    ```

28. Open the Planning page, run this in the console, and expect `rgb(171, 146, 217)`:

    ```
    getComputedStyle(document.querySelector('.sprint-progress .progress-bar-fill')).backgroundColor
    ```

29. In Retro Dark and then in Retro Light, hover a sidebar row and expect `rgb(36, 36, 36)` (Retro Dark) or `rgb(232, 228, 218)` (Retro Light), then click the row and expect the selected row `rgb(50, 46, 58)` or `rgb(229, 223, 224)`, with the violet icon accent.
30. In each of the five themes, resize the window to 390 px wide and run `document.documentElement.scrollWidth <= window.innerWidth` in the console, expect `true`, and expect the sidebar as a bottom sheet in its theme's sidebar color and the cards, chips and lane headers readable.
31. Cleanup: run `localStorage.removeItem('diskette.theme')` in the console, stop `make dev` with Ctrl+C.

## Phase 3: Settings and documentation

This slice adds the two retro themes to a Theme dropdown in Settings, with an icon on each item, names the themes in the Appearance text, and documents the themes in the README. It tests on its own: the dialog's tests and the browser.

### Task 7: Five theme buttons in Settings

Task 9 replaces the buttons and their rows below with one dropdown; this record shows how they were built.

**Kind:** peripheral (UI wiring; the unit tests observe the buttons and the storage)
**Breaking cases:** the pressed state must follow a saved retro value on open (targets a `theme === t.key` comparison against an old list); the five buttons at 390 px must keep their rows of three and two, and at 320 px wrap, with no button past the dialog's right edge (targets a row that cannot shrink or wrap).

**Files:**

- Create: `web/src/components/icons/IconSave.vue`
- Create: `web/src/props/makeWrapProps.js`
- Modify: `web/src/components/containers/Flex.vue`
- Modify: `web/src/components/controls/ButtonGroup.vue`
- Modify: `web/src/components/shells/PageHeader.vue`
- Modify: `web/src/components/shells/SearchHeader.vue`
- Modify: `web/src/components/settings/SettingsModal.vue`
- Test: `web/tests/SettingsModal.test.js`, and the existing Flex, PageHeader and SearchHeader tests in `web/tests` stay green
- Create: `web/tests/ButtonGroup.test.js`

**Interfaces:**

- Consumes: `useTheme(): { theme, setTheme }`; `ButtonGroup` props `gap` and `grow`; `Button` prop `active` (sets `aria-pressed`); `usePropDefaults(): { applyDefaults }` from `web/src/composables/usePropDefaults.js`.
- The Theme row is laid out 3 + 2: System, Light and Dark on the first row, Retro Light and Retro Dark on the second (chosen by the user on 2026-12-09). It is built from layout primitives: a `Flex` (`direction="column"`, `gap="small"`, the row gap) that carries `role="group"` and the Theme title's `aria-labelledby`, holding two `ButtonGroup` rows, each `grow wrap gap="small"` with `role="presentation"` so the five buttons sit in one labelled group. The rows come from a `themeRows` list in `SettingsModal.vue`; no `nth-child` rule or fixed pixel offset is involved.
- Produces: `makeWrapProps(defaults?: { wrap?: boolean }): { wrap: { type: BooleanConstructor, default: boolean } }`, spread by `Flex`, `ButtonGroup`, `PageHeader` and `SearchHeader`; `ButtonGroup` adds the class `button-group-wrap` when `wrap` is true; `IconSave`; the `themes` array with keys `system`, `light`, `dark`, `retro-light`, `retro-dark`.

- [x] **Step 1: Write the failing tests.** In `web/tests/SettingsModal.test.js` change the expected first entry of `reads one set of section texts` to `"Choose the board's colors. System follows your computer's light or dark setting. Retro Light and Retro Dark take their colors from the diskette logo."` and add, in the `describe('SettingsModal Epics card and copy', ...)` block that holds the Theme test:

  ```
  it('offers five theme buttons in order')
    expect([...document.querySelectorAll('.button-group button')].map((b) => text(b))).toEqual(['System', 'Light', 'Dark', 'Retro Light', 'Retro Dark'])
  it('marks the saved retro theme as pressed')
    localStorage 'diskette.theme' = 'retro-dark' before mount(): the pressed buttons are exactly ['Retro Dark']
    ([...document.querySelectorAll('.button-group button[aria-pressed="true"]')].map(text))
  it('saves and applies a retro choice from its button')
    click the 'Retro Light' button, await nextTick(): expect(localStorage.getItem('diskette.theme')).toBe('retro-light'); expect(document.documentElement.dataset.theme).toBe('retro-light')
  it('returns to the system choice from its button')
    after the click above, click 'System': expect(localStorage.getItem('diskette.theme')).toBeNull(); expect(document.documentElement.dataset.theme).toBeUndefined()
  it('holds all five theme buttons in the one labelled group')
    const groups = document.querySelectorAll('[role="group"][aria-labelledby]'): expect(groups).toHaveLength(1); expect(groups[0].querySelectorAll('button')).toHaveLength(5)
  it('lays the theme buttons out in a row of three and a row of two')
    the '.button-group' rows hold ['System', 'Light', 'Dark'] and ['Retro Light', 'Retro Dark'], and each has the class 'button-group-grow'
  ```

  Clean `document.documentElement.dataset.theme` in the file's `afterEach`. In the new `web/tests/ButtonGroup.test.js` (happy-dom, mounts `ButtonGroup` with two `button` children):

  ```
  it('does not wrap by default')   expect(group.classList.contains('button-group-wrap')).toBe(false)
  it('wraps when asked')           expect(mount({ wrap: true }).classList.contains('button-group-wrap')).toBe(true)
  it('keeps the grow class with wrap') expect(mount({ grow: true, wrap: true }).classList.contains('button-group-grow')).toBe(true)
  ```

- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- tests/SettingsModal.test.js tests/ButtonGroup.test.js`: `offers five theme buttons in order` fails on `toEqual` (received three labels), `reads one set of section texts` fails on the Appearance string, and `wraps when asked` fails on `toBe(true)`.
- [x] **Step 3: Implement.** Create `IconSave.vue` in the format of `IconSun.vue` with its first-line HTML comment naming Lucide `save` and `https://lucide.dev/icons/save`, fetching its children from `https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/save.svg` and keeping them unchanged (on the day of this plan the file holds three paths: `M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z`, `M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7` and `M7 3v4a1 1 0 0 0 1 1h7`). Create `web/src/props/makeWrapProps.js` in the shape of `makeDisabledProps.js`: `import { usePropDefaults } from '@/composables/usePropDefaults.js';`, `const { applyDefaults } = usePropDefaults();`, a module-level `wrapProps` object holding `/** Whether children wrap onto further lines when they do not fit. */ wrap: { type: Boolean, default: false }`, and `export const makeWrapProps = (defaults) => applyDefaults(wrapProps, defaults);` with a JSDoc comment (`The wrap prop, shared by the layout containers and the button group.`, `@param {{ wrap?: boolean }} [defaults] - The default a component sets for wrap, by name.`, `@returns {typeof wrapProps} The options object to spread into defineProps.`). In `Flex.vue` import it, delete the hand-written `wrap` key and its comment, and add `...makeWrapProps(),` after `...makeLayoutProps(),`. Do the same in `web/src/components/shells/PageHeader.vue` and `web/src/components/shells/SearchHeader.vue`: delete each hand-written `wrap` key and its comment and spread `...makeWrapProps(),` in its place. In `ButtonGroup.vue` import it, add `...makeWrapProps(),` after `...makeGapProps({ gap: 'x-small' }),`, add `{ 'button-group-wrap': props.wrap }` to the class list, and add the rules `.button-group-wrap { flex-wrap: wrap; }` and `.button-group-grow.button-group-wrap :slotted(*) { flex: 1 1 auto; }` (a wrapping row sizes each button by its content, then shares the leftover width, so five buttons break onto a second row on a phone and fill one row on a wide screen). In `SettingsModal.vue` import `IconSave`, extend the `themes` array and its `@type` with `{ key: 'retro-light', label: 'Retro Light', icon: IconSave }` and `{ key: 'retro-dark', label: 'Retro Dark', icon: IconSave }`, render the buttons in two `ButtonGroup` rows inside one labelled `Flex` (`<Flex direction="column" gap="small" role="group" :aria-labelledby="titleId">` holding `<ButtonGroup v-for="(row, i) in themeRows" grow wrap gap="small" role="presentation">`), and set the `SettingsSection` text to `Choose the board's colors. System follows your computer's light or dark setting. Retro Light and Retro Dark take their colors from the diskette logo.` Keep the `@media (max-width: 760px)` rule for `.settings-modal-theme-button` and the autofocus. The Theme row is laid out 3 + 2: System, Light and Dark on the first row, Retro Light and Retro Dark on the second (chosen by the user on 2026-12-09): `themeRows` is `[themes.slice(0, 3), themes.slice(3)]`, and the layout comes from the two `ButtonGroup` rows with no scoped `flex-basis` rule.
- [x] **Step 4: Run them, watch them pass.** Run `npm --prefix web test -- tests/SettingsModal.test.js tests/ButtonGroup.test.js tests/Flex.test.js`, then `npm --prefix web test` (every existing Flex caller test still passes) and `npm --prefix web run lint`. Show one test can fail: put all five buttons in one `ButtonGroup` in `SettingsModal.vue`, watch `lays the theme buttons out in a row of three and a row of two` fail, and restore it; remove `...makeWrapProps()` from `ButtonGroup.vue`, watch `wraps when asked` fail, and restore it.
- [x] **Step 5: Commit.** `feat: offer Retro Light and Retro Dark in Settings`

Covered by: the tests above for the buttons and the storage, and the Phase 3 Manual for the layout.

States to check in a real browser (Phase 3 Manual): hover on each theme button, the focus ring on each button (violet in the retro themes), the open Settings dialog over both retro themes, Retro Light, Retro Dark, Light and Dark unchanged, and 390 px (rows of three and two, no button past the dialog's right edge) and 320 px (the rows wrap).

### Task 8: README

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: one added sentence.

**Files:**

- Modify: `README.md`

**Interfaces:**

- Consumes: the Features list under the `## Features` heading.
- Produces: one list item.

- [x] **Step 1: Write the line.** After the item that begins `**A web board in the binary.**`, add: `- **Themes.** The board follows your computer's light or dark setting, or you pick Light or Dark, or Retro Light or Retro Dark, whose colors come from the diskette logo.` The README lists shipped features only, so the line goes in as the themes ship.
- [x] **Step 2: Check it.** Reread the Features list for one sentence shape per item and no em or en dash.
- [x] **Step 3: Commit.** `docs: mention the retro themes in the README`

Covered by: Spec VP-8, read directly.

### Task 9: the Theme card becomes a dropdown

**Kind:** peripheral (UI wiring; the unit tests observe the menu, the button and the storage)
**Breaking cases:** the arrows on the closed button must apply the theme as a pick does (targets a missing `@step` handler); the button's accessible name must keep the Theme title (targets `SelectField` replacing a caller's `aria-labelledby`).

**Files:**

- Modify: `web/src/components/settings/SettingsModal.vue`, `web/src/components/controls/SelectField.vue`, `web/src/components/controls/SelectButton.vue`, `web/src/components/controls/ButtonGroup.vue`
- Create: `web/src/composables/useThemeItems.js`
- Modify: `web/tests/SettingsModal.test.js`, `web/tests/SelectField.test.js`; delete `web/tests/ButtonGroup.test.js`

- [x] **Step 1: Write the tests.** `SettingsModal.test.js` replaces the button cases with the dropdown's: its name from the Theme title and its own value, the five themes in order with their icons, the saved `retro-dark` shown and checked, a pick saving `retro-light`, an arrow step applying `light`, and System removing the key. `SelectField.test.js` gains a case for a caller's `aria-labelledby` and one for `autofocus`.
- [x] **Step 2: Build.** `useThemeItems` lists the themes as menu items with the active one checked and names the current one, because a function in a component script fails `local/no-littering`. `SettingsModal` renders one `SelectField` (`name="Theme"`, `hide-details`, `autofocus`, `@pick` and `@step` calling `setTheme`, the current icon in the `prepend` slot), named by the card title and the field's own id. `SelectButton` and `SelectField` take an `autofocus` prop that puts `v-autofocus` on the inner button, since a directive on a component lands on its root; `SelectField` keeps a caller's `aria-labelledby` when it has no label.
- [x] **Step 3: Remove what nothing uses.** The two `ButtonGroup` rows, `themeRows`, the theme button class and its media rule leave `SettingsModal.vue`; `ButtonGroup.vue` returns to its form before `wrap`, and its test file, which only covered `wrap`, is deleted. `makeWrapProps` stays for `Flex`, `PageHeader` and `SearchHeader`.
- [x] **Step 4: Show a test can fail.** Removing `@step="setTheme"` failed `applies a theme the arrow keys step to`; restored.
- [x] **Step 5: Browser check.** At 1440 px and 390 px in Light and Retro Light, and the open menu in Dark and Retro Dark: the menu shows five icons with the checked item and nothing is clipped, focus starts on the dropdown with a ring, Enter opens the menu, Escape closes it with focus back on the dropdown, and the arrows change the theme behind the dialog.

Covered by: `web/tests/SettingsModal.test.js` and `web/tests/SelectField.test.js` for the menu, the name, the arrows and the storage, and the Phase 3 Manual for the layout.

### Testing

- [x] **Unit** · `web/tests/SettingsModal.test.js` (the dropdown named by the Theme title, the five themes in order with their icons, the saved retro theme shown and checked, a retro choice saved and applied, an arrow step applied, System removing it, the Appearance text). Run `npm --prefix web test` and `npm --prefix web run lint`.
- [x] **Feature** · N/A: no route, API or CLI behaviour changes.
- [x] **Verification** · Spec VP-1, VP-7 and VP-8, once their Verified when lines hold; use the `verification` skill.

##### Manual *(covers VP-1, VP-7, VP-8)*

1. From the repository root, start the board with hot reload in the foreground: `make dev`, and open http://localhost:5173 at 1440 px wide.
2. Click the gear button in the top bar to open Settings, and expect Appearance first with the text `Choose the board's colors. System follows your computer's light or dark setting. Retro Light and Retro Dark take their colors from the diskette logo.` and a Theme dropdown reading System with its icon.
3. Open the dropdown and choose Retro Light, and expect the board to change at once, the dropdown to read Retro Light and the menu to check it; run `localStorage.getItem('diskette.theme')` in the console and expect `retro-light`.
4. Reload, and expect Retro Light from the first paint (no flash of the Light look) and the dropdown reading Retro Light when Settings opens.
5. Choose Retro Dark from the dropdown, and expect `retro-dark` in storage and the graphite look with violet accents.
6. Choose System from the dropdown with the computer set to light, and expect the Light look and `localStorage.getItem('diskette.theme')` to be `null`; set the computer to dark and expect the Dark look.
7. Choose Dark from the dropdown, open the command palette with Ctrl+P, type `>Theme: light` (a command needs the `>` prefix), press Enter, and expect the Light look.
7a. Choose Retro Dark from the dropdown, open the command palette with Ctrl+P, type `>Theme: light`, press Enter, and expect the Light look.
8. Press Escape to close Settings, reopen it with the gear button in the top bar, and expect focus on the Theme dropdown (a visible ring, violet in the retro themes).
9. With focus on the dropdown, press the Down arrow and expect the next theme to apply at once with focus staying on the dropdown; press Up and expect the previous one. Press Enter or Space and expect the menu to open with the current theme checked; press Down then Enter and expect the next theme to apply and the menu to close; reopen it and press Escape, and expect the menu to close, Settings to stay open and focus on the dropdown.
10. Resize the window to 390 px wide, open Settings, and expect the dropdown to fit the dialog, with its menu as a sheet from the bottom, nothing past the dialog's right edge (the dialog's own `scrollWidth` reads 4 px over its `clientWidth`, the focus room the modal body extends past its edge, which the dialog clips). At 320 px expect the same.
11. At 390 px choose Retro Dark and expect the dialog to stay in place and the dropdown to read Retro Dark.
12. Open the README and expect the Features list to carry the line `Themes. The board follows your computer's light or dark setting, or you pick Light or Dark, or Retro Light or Retro Dark, whose colors come from the diskette logo.`
13. Open `web/src/styles/imago-tokens.css` and expect its header to say the retro themes are in `retro-tokens.css`.
14. Cleanup: pick System in Settings, stop `make dev` with Ctrl+C.

## User Testing Guide

*Rehearsed 2026-12-10: driven once, 23 steps corrected and re-driven; the Settings steps re-driven after the theme dropdown.*
*Needs you: steps 1 and 24 (the computer's light and dark setting).*

### Setup

1. The agent builds the board with the retro themes embedded. From the repository root, run:

   ```
   make build
   ```

2. The agent seeds the demo project if it is missing. From the repository root, run (it refuses a folder that already holds a project, so skip it when `.dev/demo` exists):

   ```
   scripts/dev-seed.sh /storage/development/lioneil/diskette/.dev/demo /storage/development/lioneil/diskette/diskette
   ```

3. The agent gives the demo tickets labels and priorities. Run these in `/storage/development/lioneil/diskette/.dev/demo`, where `../../diskette` is the binary `make build` made:

   ```
   ../../diskette edit SEL-0002 --priority Critical --label editor --label bug
   ../../diskette edit SEL-0003 --priority High --label models --label ux
   ../../diskette edit SEL-0006 --priority Medium --label infra --label web
   ../../diskette edit SEL-0007 --priority Low --label accessibility --label "Quality of Life"
   ../../diskette edit SEL-0008 --priority Trivial --label constructor --label label-1 --label label-2
   ```

4. The agent gives `SEL-0002` a body with a diagram, for the diagram step. In `/storage/development/lioneil/diskette/.dev/demo`, run:

   ```
   ../../diskette edit SEL-0002 --body "$(printf 'A flow of three steps.\n\n\x60\x60\x60mermaid\nflowchart LR\n  A[Start] --> B[Build] --> C[Ship]\n\x60\x60\x60\n')"
   ```

5. The agent starts the board and leaves it running. In `/storage/development/lioneil/diskette/.dev/demo`, run:

   ```
   /storage/development/lioneil/diskette/diskette serve --port 7720
   ```

   The board is at http://localhost:7720 (port 7700 is left free for a board you already serve).

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7, VP-8)*

A step that says "switch to" a theme means: open Settings with the gear button, choose that theme in the Theme dropdown's menu (the menu closes and the dropdown reads the theme), then close Settings with its close button, or with Escape when the step says so.

1. Open http://localhost:7720 in a browser window about 1440 px wide, with the computer set to light (needs you). Expect the Board page.
2. Open Settings with the gear button in the top bar, and expect a Theme dropdown reading System, with the monitor icon, and focus on it.
3. Switch to Light.
4. Look at the Board page and expect a light grey page under a white top bar, a white sidebar and a white page header, a grey Search diskette field, and a blue selected Board row in the sidebar.
5. Look at the labels on the cards and expect `editor` blue, `bug` red, `models` green and `ux` slate blue. The labels on the other tickets are on the Planning page, in a later step.
6. Switch to Dark. Expect a graphite page under a top bar, sidebar and page header one shade lighter, a blue accent on the Board row, and the same four labels in dark tints: `editor` blue, `bug` orange-red, `models` green, `ux` slate.
7. Switch to Retro Light. Expect the page, the top bar and the page header on one very light warm paper tone, the Search diskette field and the cards white, the sidebar a slightly deeper warm tint, and a violet Board row in the sidebar.
8. Look at the lane headers on the Board and expect a dot before each name: Backlog grey, Todo violet, In progress yellow, Review orange, Done green. The Done lane is partly past the right edge at 1440 px, and its dot shows.
9. Look at the two cards in Backlog and expect the priority icon red for Critical and orange for High, each name in plain dark text.
10. Open Planning in the sidebar and look at the priority icons on the tickets `SEL-0002`, `SEL-0003`, `SEL-0006`, `SEL-0007` and `SEL-0008`. Expect red for Critical, orange for High, yellow for Medium, green for Low and violet for Trivial.
11. Look at the labels on the Planning page and expect `editor` violet, `bug` red, `models` green, `ux` plum, `infra` orange, `web` yellow, `accessibility` red, `Quality of Life` violet, `constructor` green, `label-1` violet and `label-2` green, each on a stronger tint of its own color.
12. Look at the active sprint's progress bar at the top of the Planning page and expect the filled part violet on a warm grey track, with the Complete and Plan a sprint buttons violet too.
13. Move the pointer over the Tickets row in the sidebar and expect a slightly deeper warm hover.
14. Click the Tickets row and expect a warm selected row with a violet icon and a violet name.
15. Click the Board row, reload the page, and press Tab three times. Expect a violet focus ring around the Search diskette field in the top bar.
16. Switch to Retro Dark. Expect a graphite page with the top bar and page header on the same darkest tone, the Search diskette field and the cards one shade lighter, the sidebar one shade lighter than the page, and a lavender violet accent.
17. Look at the Board in Retro Dark and expect the five lane dots grey, violet, yellow, orange and green, the Critical icon red and the High icon orange, and the four labels in lighter tints: `editor` violet, `bug` pink, `models` green, `ux` plum.
18. Open Planning and expect the progress bar filled in lavender violet, and the labels and priority icons in the same lighter colors.
19. Click Board, then click the `SEL-0002` card, and expect a ticket drawer with a three-box diagram, Start, Build and Ship, readable on the dark ground.
20. With the drawer still open, switch to Retro Light, closing Settings with Escape. Expect the same diagram readable on the light ground.
21. Reload the page and expect Retro Light from the first paint, with no flash of another look.
22. Open the developer console, run the line below, and reload:

    ```
    localStorage.setItem('diskette.theme', 'retro-sepia')
    ```

    Expect the page to follow the computer's setting: the Light look with the computer set to light.
23. Open Settings and expect the Theme dropdown reading System.
24. Set the computer to dark (needs you) and expect the Dark look, a graphite page with a blue accent and never a retro theme, with the dropdown still reading System. Set the computer back to light afterwards.
25. Choose Light from the Theme dropdown and expect the menu to close, the dropdown to read Light and focus to stay on the dropdown.
26. Press Escape and expect Settings to close.
27. Open Settings and expect focus on the Theme dropdown, reading Light, with a visible blue focus ring.
28. Press the Down arrow and expect the Dark look at once, the dropdown reading Dark, and focus staying on the dropdown.
29. Press the Down arrow again and expect the Retro Light look, the dropdown reading Retro Light, and focus staying on the dropdown.
30. Press Enter and expect the menu to open under the dropdown with System, Light, Dark, Retro Light and Retro Dark, each with an icon, a check on Retro Light, and focus on Retro Light.
31. Press the Down arrow and expect focus to move to Retro Dark in the menu.
32. Press Enter and expect the menu to close, the Retro Dark look, and focus back on the Theme dropdown, reading Retro Dark.
33. Press Enter and expect the menu to open again, with a check on Retro Dark.
34. Press Escape and expect the menu to close, Settings to stay open, and focus to stay on the Theme dropdown.
35. Press Escape again and expect Settings to close.
36. Narrow the window to 390 px wide.
37. Open Settings and expect the Theme dropdown to fit the dialog, with no sideways scroll.
38. Click the Theme dropdown and expect the menu to open as a sheet from the bottom with all five themes.
39. Choose Light in the open menu and expect the menu to close and the Light look, then close Settings with Escape.
40. Click the sidebar toggle at the top left and expect a white bottom sheet, then press Escape to close it.
41. Switch to Dark, closing Settings with Escape.
42. Open the sidebar and expect a graphite bottom sheet one shade lighter than the page, then press Escape to close it.
43. Switch to Retro Light, closing Settings with Escape.
44. Open the sidebar and expect a bottom sheet in a warm paper tint, then press Escape to close it.
45. Switch to Retro Dark, closing Settings with Escape.
46. Open the sidebar and expect a bottom sheet one shade lighter than the page, then press Escape to close it.
47. At 390 px, open the Board, Planning and Tickets pages in turn and expect no sideways scroll of the page itself. The Board's lanes scroll sideways inside the board, and that is fine.
48. Open the command palette with Ctrl+P, type `>Theme: light`, press Enter, and expect the Light look.
49. Open the README at the repository root and expect a Features line, Themes, that names Retro Light and Retro Dark.

### Cleanup

1. Stop the board: press Ctrl+C in the terminal that runs `diskette serve`.
2. Run in the browser console, then reload:

   ```
   localStorage.removeItem('diskette.theme')
   ```

3. Remove the demo project if you do not want to keep it. From the repository root, run:

   ```
   rm -r .dev/demo
   ```
