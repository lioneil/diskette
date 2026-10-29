# Refactor the web board to the frontend coding style guide

**Code:** DEV-0027
**Date:** 2026-10-29

## Problem

The web board (`web/src`, about 2,500 lines of Vue and JavaScript) grew without a written standard. About 60 functions are declared inside SFCs, ten of them in `App.vue`, which orchestrates the sidebar sheet, three dialogs and the palette's commands for components that should own that state themselves. `lib/` mixes pure logic that has exactly one consumer composable (`boardView.js`, `live.js`, `links.js`) with template formatters (`columns.js`, `labels.js`, `dates.js`, `text.js`) and a Vite build stub (`unavailable.js`). Icons are one `Icon.vue` that injects strings from `icons.js` through `v-html`. Every style rule is global: Gesso v11, copied verbatim, plus a 391-line `app.css` of `dk-*` rules for specific components. There is no linter, so nothing stops the next change from repeating any of it.

The same drift happened in imago, whose frontend set the folder conventions this project borrowed, and the rules imposed there late in its development were never enforced. Other projects need the same standard, so it has to exist as a document of its own, with tooling that enforces it.

## Goal

A Frontend Coding Style Guide, extending the [Vue style guide](https://vuejs.org/style-guide/), written as a GitHub Wiki for the private `codrasil/coding` repository, with an ESLint, Prettier, Stylelint and cspell setup that enforces every rule a tool can check. The web board is refactored until that setup passes with no violations and the board behaves exactly as it does today.

## Design

### The guide

The guide extends the Vue style guide's four priority levels (Essential, Strongly Recommended, Recommended, Use with Caution): it links to those rules and keeps them, adds its own, and lists every divergence with its reason on one page. It does not copy the Vue guide's text.

The draft is a local git repository at `/storage/development/lioneil/coding.wiki/`, written as GitHub Wiki pages from the start: flat page names, `[[Page Name]]` links, a `_Sidebar.md` and a `_Footer.md`. Its prose uses US spelling.

| Page | Covers |
|---|---|
| Home | Purpose, how it extends the Vue style guide, the four priority levels, how a project adopts it |
| Principles | Componentize always, no littering, SOLID applied to components and composables, US spelling |
| Project Structure | The `src/` tree and the job of each folder, and the banned `lib/`, `utils/` and `helpers/` |
| Components | Naming (the folder is the namespace), the `controls/`, `icons/`, `animations/`, `shells/` and feature folders, props and emits, state ownership |
| Composables | Shape and naming, module-scope shared state against per-instance state, `toValue` getters, `onScopeDispose` cleanup, pure logic as private module functions, the threshold for Pinia |
| Directives and Renderless Components | When a DOM behavior is a directive, when a script-only component is the right tool |
| Pages, Layouts and Routing | `pages/` mirrors the URL with `[param].vue` segments, `layouts/` holds the frames, routes are written by hand, `App.vue` holds only the bootstrap and the global overlays |
| API Layer | `api/client.js` plus one `api/<resource>.js` per REST resource with its CRUD calls; only composables import `api/` |
| Styling | `<style scoped>` by default, design tokens only and never hex, global CSS only for a vendored design system |
| Icons | One SFC per icon, Lucide first and Tabler as the fallback, copied verbatim, `currentColor` on the paint the icon uses (stroke for Lucide, fill for filled sets), `aria-hidden="true"` |
| Formatting and Linting | Prettier with semicolons and the reasons, the ESLint flat config, the custom rules, Stylelint, cspell en-US, every config given in full for copying |
| Vue Style Guide Overrides | Each divergence from vuejs.org and why |

The rules the guide states, beyond the Vue style guide's own:

- **No littering.** A component's `<script setup>` only wires: imports, `define*` macros, and `const` declarations of `ref`, `reactive`, `computed` or a composable call and its destructured return. Behavior comes from a composable, a directive, a third-party import or a renderless component. A template's `v-on` handler is a method reference, a single call, or `$emit(…)`.
- **A component owns its state.** The state a component renders is held by its own composable, named after it (`useSettingsModal` for `SettingsModal.vue`). Other components open, close or toggle it by calling that composable; nothing passes the state down from `App.vue`.
- **Every composable is in `composables/`**, one per file, exporting one named `useX` matching the file name.
- **Shared state** is module-scope state inside a composable. A project adds Pinia only when it needs devtools time travel, SSR hydration, or stores that depend heavily on each other.
- **Single-word component names are allowed** because the folder is the namespace (`controls/Button.vue`, `sidebar/Sidebar.vue`). A name equal to an HTML element is still banned. This is the guide's first override of the Vue style guide.
- **Semicolons** end every statement, enforced by Prettier.
- **Imports across folders use the `@/` alias**; `../` is not used.

### Target structure of `web/src`

```
web/
  stubs/mermaid-unavailable.js
  src/
    main.js
    App.vue
    router.js
    api/          client.js, meta.js, tickets.js, files.js, events.js
    pages/        board/[code].vue
    layouts/      default.vue
    components/
      animations/ FadeTransition.vue
      shells/     AppBar.vue, OfflineBanner.vue, Scrim.vue
      command/    CommandPalette.vue, CommandPaletteTrigger.vue
      controls/   Avatar.vue, Button.vue, CopyButton.vue, DropMenu.vue, Kbd.vue, Modal.vue, SearchInput.vue, Toaster.vue
      document/   DocSection.vue, Markdown.vue, OutlineRail.vue
      icons/      Icon<Name>.vue, one per glyph
      board/      BoardToolbar.vue, FilterPopover.vue, KanbanBoard.vue, KanbanCard.vue, KanbanColumn.vue, SortControl.vue
      ticket/     CommentItem.vue, ItemDetail.vue, TicketComments.vue, TicketLinks.vue, TicketMeta.vue, TypeGlyph.vue
      settings/   SettingsModal.vue
      shortcuts/  ShortcutsModal.vue
      sidebar/    Sidebar.vue
    composables/
    directives/
    styles/
```

- `lib/unavailable.js` moves to `web/stubs/mermaid-unavailable.js`, since it is the target of a Vite alias and never runs as part of the app. `vite.config.js` points at the new path.
- `api.js` splits into `api/client.js` (the `request`, `fail` and `json` helpers) and `meta.js` (`getMeta`), `tickets.js` (`listTickets`, `getTicket`), `files.js` (`getFile`) and `events.js` (`openEvents`). Splitting by resource follows the server's routes and keeps a file per resource as the API grows; a file per verb would add a file for every call.
- `router.js` maps `/board/:code?` to `pages/board/[code].vue`, a thin page over `board/KanbanBoard.vue`. `layouts/default.vue` holds the app bar, the offline banner, the sidebar, the `<main>` slot and the phone scrim. `App.vue` renders the layout around `<RouterView>`, then the global overlays: the command palette, settings, shortcuts and the toaster.
- `kanban/` and `board/` merge into `board/`; the drawer's parts go to `ticket/`; Markdown, DocSection and OutlineRail go to `document/`.
- `shell/CommandCentre.vue`, the app bar's search button, becomes `command/CommandPaletteTrigger.vue`, and `controls/CommandPalette.vue`, the dialog, becomes `command/CommandPalette.vue`.
- `Icon.vue` and `icons.js` become one SFC per glyph (`IconSearch.vue`, `IconColumns3.vue` and so on), each copied from Lucide with its source named in a top comment. Where data chooses an icon (the palette's commands, `TypeGlyph`, the theme list in Settings, `CopyButton`'s `icon` prop), the data holds the component and the template renders it with `<component :is>`.
- `controls/Button.vue` replaces the raw `<button>` elements in feature components, with variants for the Gesso button classes in use. `controls/Modal.vue` holds the dialog chrome that SettingsModal, ShortcutsModal and CommandPalette each build today: the backdrop, `role="dialog"` and `aria-modal`, the focus trap, Escape and the close button. `animations/FadeTransition.vue` replaces the `<Transition enter-active-class="dk-entering" leave-active-class="dk-leaving">` repeated in `App.vue`.
- `lib/` is removed. Its pure functions become private module functions inside the composable that exposes them: `boardView.js` into `useBoardView`, `live.js` into `useLiveUpdates`, `links.js` into `useMarkdown`, `columns.js` into `useBoard`, `labels.js` into `useLabels`, and `dates.js`, `text.js` and KanbanCard's `count` into `useFormat`.

### Composables

New composables take the behavior out of the components:

| Composable | Takes over | Notes |
|---|---|---|
| `useOverlay` | `App.vue`'s `overlay`, `show`, `hide` and `opener` | One dialog at a time; remembers the element that opened it and gives focus back on close; exposes whether one is open, for `inert` |
| `useCommandPalette` | `App.vue`'s palette state and `openPalette` | Owns `isOpen` and the query, built on `useOverlay`; `open(prefill)`, `close()`, `toggle()` |
| `useSettingsModal` | `App.vue`'s settings state | Owns `isOpen`, built on `useOverlay` |
| `useShortcutsModal` | `App.vue`'s shortcuts state | Owns `isOpen`, built on `useOverlay` |
| `useCommands` | `App.vue`'s `commands`, `then` and `pickTheme` | The palette's command list |
| `useMediaQuery` | `App.vue`'s `matchMedia` listener | Generic |
| `useSidebar` | `App.vue`'s `sideShown`, `mobile`, `toggleSide`, `closeSheet` and the focus handoff | Built on `useMediaQuery` |
| `useDocumentTitle` | `App.vue`'s title `watch` | |
| `useBootstrap` | `App.vue`'s `onMounted` (`loadMeta`, `start`) | The one call `App.vue` makes: loads the project, starts live updates with the open ticket's code, and sets the document title through `useDocumentTitle` |
| `useTicketRoute` | the route reads in `App.vue`, the board and the commands | The one owner of the open ticket's code from the route: `{ code, isOpen, close }` |
| `useOpenTicket` | `App.vue`'s `watch(code)` | Remembers each opened ticket in `useRecent`; `useSidebar` closes the phone's sheet when a ticket opens |
| `useBoardScroll` | `KanbanBoard.vue`'s `glide`, `onWheel`, `onKeydown` and `focusCard` | |
| `useResizablePanel` | `ItemDetail.vue`'s width, drag and key handling | |
| `useDropMenu` | `DropMenu.vue`'s functions | A pure DOM part, such as the outside click, may become a directive |
| `useMarkdown` | `Markdown.vue`'s render pipeline | Absorbs `links.js` |
| `useOutline` | `OutlineRail.vue`'s scan, tracking and navigation | |
| `useListNavigation` | `CommandPalette.vue`'s `move`, `run` and key handling | |
| `useSearchShortcut` | `SearchInput.vue`'s `/` key | |

Smaller extractions follow the same rule for the remaining in-SFC functions (`DocSection`, `CopyButton`, `Sidebar`, `FilterPopover`, `SortControl`, `BoardToolbar`, `TicketComments`). `useShortcuts` stops taking callbacks and calls `useCommandPalette`, `useSettingsModal`, `useShortcutsModal` and `useSidebar` itself. `useLiveUpdates.start` is called from `useBootstrap`. `useShortcuts` exports only `useShortcuts`, so `isMac` moves to a `usePlatform` composable. Components that call the API today (`CommandPalette.vue` through `getTickets`, `DocSection.vue` through `getFile`) get it through a composable (`useTicketSearch`, `useDocumentFile`).

### Styling

Gesso's two files stay global, as a vendored design system. Each rule in `app.css` moves into the `<style scoped>` block of the component that renders it. A rule that styles markup another component renders (a slot, `v-html` output, or a Gesso class on a child) uses `:deep()`, `:slotted()` or stays in a small global `app.css` with a comment saying why. Colors come from Gesso's tokens.

### Tooling

All new dev dependencies are pinned to exact versions, like the existing ones.

- **ESLint 10**, flat config in `web/eslint.config.js`, with `eslint-plugin-vue`'s `flat/recommended`, `eslint-config-prettier`, and these settings: `vue/multi-word-component-names` off, `vue/no-reserved-component-names` on, `vue/block-order` script, template, style, `vue/component-api-style` `script-setup`, `vue/define-macros-order`, and `vue/no-v-html` on. The Markdown renderer inserts its DOMPurify-sanitized fragment with `replaceChildren`, so it needs no `v-html` and no disable comment.
- **`no-restricted-imports`**: `@/api/*` only from `composables/` and `api/`; `../` nowhere in `src/`.
- **`vue/no-restricted-html-elements`**: outside `components/controls/`, the elements `button`, `input`, `select` and `textarea` are reported, so a feature component reaches them through a control. `Button.vue` has a `bare` variant for rows and menu items that carry their own styling.
- **`vue/no-reserved-component-names`** with `htmlElementCaseSensitive: true`, so `Button` is allowed and `button` is not.
- **Custom rules**, a local plugin in `web/eslint/rules/`:
  - `no-littering`: in `<script setup>`, reports any top-level statement other than an import, a `define*` macro call, a `use*()` call, or a `const` declaration whose initializer is a `use*()`, `useTemplateRef()`, `computed()`, `ref()`, `shallowRef()`, `reactive()` or `define*()` call, a literal, or an object or array literal that holds no functions. It reports function declarations, and any function expression except `computed`'s getter or an argument to a `use*()` call, and either of those must have an expression body. In templates it reports a function expression anywhere, and a `v-on` handler that is an assignment, a sequence of statements, or anything other than a method reference, a single call, or `$emit(…)`.
  - `composable-shape`: a file in `composables/` is named `useX.js` and has exactly one export, the named function `useX`.
  - `folder-structure`: a file in `src/` is one of `main.js`, `App.vue`, `router.js`, or is in `api/`, `composables/`, `directives/`, `pages/` (kebab-case or `[param].vue`), `layouts/` (kebab-case), `components/<lowercase>/<PascalCase>.vue`, or `styles/`.
  - `icon-shape`: a file in `components/icons/` is named `Icon<Name>.vue`, and its template is a single `<svg>` with `aria-hidden="true"` and `currentColor` on its stroke or fill.
  - Each rule has a RuleTester spec, run with `node --test web/eslint/rules`. These test the lint tooling; the web board itself still has no test framework.
- **Prettier**, `web/.prettierrc.json`: `semi: true`, `singleQuote: true`, `printWidth: 120`, `trailingComma: "all"`. `.editorconfig` gains a `[web/**]` section with `indent_size = 2`, which the code already uses.
- **Stylelint** with `postcss-html` over the `.vue` files: `color-no-hex` and `color-named: never`. The vendored Gesso files are ignored.
- **cspell**, `web/cspell.json`, language `en-US`, over `web/src`, `web/eslint` and the wiki draft, with a project word list for real names (Gesso, Lucide, diskette and so on).
- **Scripts**: `npm run lint` runs ESLint, `prettier --check`, Stylelint and cspell; `npm run format` runs Prettier and ESLint's fixes. The Makefile gains `web-lint`. `.github/workflows/ci.yml` gains Node setup, `npm ci`, `npm run lint`, the rule specs and `npm run build`.

### Publishing the wiki

Once the refactor passes, the wiki's examples are replaced or joined by real before and after snippets from this refactor. Then, after the owner confirms, `gh repo create codrasil/coding --private` creates the repository with its wiki enabled, the owner creates the first wiki page in the web interface (GitHub creates the `.wiki.git` repository only then), and the draft is pushed to `codrasil/coding.wiki`. A wiki on a private repository needs a paid plan on the codrasil organization.

## Testing

The web board has no frontend test framework, and this work adds none. Each custom ESLint rule gets a RuleTester spec with valid and invalid cases. Behavior is checked by `npm run build`, by the Go build that embeds it, and by a manual walkthrough comparing the board before and after at desktop and phone widths.

## Out of scope

- Publishing the lint configuration as a shared npm package; the wiki gives it for copying.
- TypeScript.
- A frontend test framework.
- Any change to what the board does or how it looks. DEV-0021 to DEV-0026 hold the improvements found along the way.
- Renaming components other than CommandCentre, or the Gesso stylesheets.

## Acceptance Criteria

1. [ ] The wiki draft at `/storage/development/lioneil/coding.wiki/` has every page in the table above, a `_Sidebar.md` listing them, working `[[Page Name]]` links, and passes cspell en-US.
2. [ ] Each rule the guide states is either enforced by the tooling, with the rule named on its page, or marked on its page as checked in review.
3. [ ] The Formatting and Linting page's configuration, copied into a fresh Vite and Vue project, installs and runs, and reports a planted littering violation.
4. [ ] `web/src` matches the target structure: no `lib/`, no `api.js`, no `Icon.vue` or `icons.js`, no `shell/` or `kanban/`, pages in `pages/` and the frame in `layouts/default.vue`.
5. [ ] No SFC declares a function other than a `computed` getter or a getter passed to a composable, and `App.vue` holds only the layout, the router view and the global overlays.
6. [ ] `app.css` holds only rules that cannot be scoped, each with a comment saying why, and no SFC style uses a hex or named color.
7. [ ] `npm run lint` exits 0 with semicolons throughout, the rule specs pass, `npm run build` exits 0, and `go build ./cmd/diskette` embeds the new build.
8. [ ] The board behaves as before: the palette, its command mode and its commands, Settings and the theme, the shortcuts dialog, every keyboard shortcut, the sidebar on desktop and as a sheet on a phone, the drawer opening, resizing and closing with focus returned, filters, sort, search, collapsing and isolating lanes, Markdown and Mermaid, and the offline banner with Retry.
9. [ ] CI runs the lint, the rule specs and the build.
10. [ ] After the owner confirms, `codrasil/coding` exists as a private repository and holds the guide. A wiki on a private repository needs a paid plan, so the owner chose plain repository files: `README.md` is the home page and the pages link to each other with relative links.

## Verification Plan

**VP-1: Guide completeness (AC 1, AC 2)**
- Preconditions: the wiki draft written.
- Expectations: every planned page exists, links between pages resolve, and each rule says how it is enforced.
- Verified when: every page in the table is present, every `[[…]]` link names an existing page, cspell over the draft exits 0, and a read of each page finds no rule without its enforcement noted.

**VP-2: Copyable configuration (AC 3)**
- Preconditions: a fresh `npm create vite` Vue project in a scratch folder, and a subagent with only the Formatting and Linting page.
- Expectations: the configs and rules on the page work as given.
- Verified when: following the page alone installs the tooling, `npm run lint` runs, and a component with a function declared in `<script setup>` is reported by `no-littering`.

**VP-3: Structure and littering (AC 4, AC 5, AC 6)**
- Preconditions: the refactor complete.
- Expectations: the tree matches the design and the rules hold with nothing switched off beyond the documented Markdown disable.
- Verified when: the `src/` tree matches the target, `npm run lint` reports nothing, a search for `eslint-disable` in `src/` finds nothing, and `app.css` holds only commented rules.

**VP-4: Builds and specs (AC 7, AC 9)**
- Preconditions: the refactor complete, dependencies installed with `npm ci`.
- Expectations: every gate passes locally, and CI runs the same gates.
- Verified when: `npm run lint`, `node --test web/eslint/rules`, `npm run build` and `go build ./cmd/diskette` each exit 0, and `ci.yml` runs the first three.

**VP-5: Behavior unchanged (AC 8)**
- Preconditions: `diskette serve` on this project from `main` for the before state and from the branch for the after state, in a browser at desktop and phone widths.
- Expectations: every flow listed in AC 8 behaves and looks the same.
- Verified when: each flow in the plan's manual walkthrough passes on the branch, and the before and after screenshots of the board, an open ticket, the palette and Settings at both widths match.

**VP-6: Published guide (AC 10)**
- Preconditions: the owner's confirmation and the private repository `codrasil/coding`.
- Expectations: the draft is pushed to the repository as plain Markdown files.
- Verified when: `gh repo view codrasil/coding` reports a private repository, its default branch lists `README.md` and every page, and no page holds a `[[…]]` wiki link.
