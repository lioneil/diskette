# Refactor the web board to the frontend coding style guide

**Code:** DEV-0027
**Spec:** [DEV-0027-spec-refactor-the-web-board-to-the-frontend-coding-style-guide.md](DEV-0027-spec-refactor-the-web-board-to-the-frontend-coding-style-guide.md)
**Branch:** `refactor/web-style-guide`

Four phases: the guide's draft, the tooling that enforces it, the refactor of `web/src` until the tooling passes, and verification plus publishing. Paths are absolute where they leave the repo; inside the repo they are relative to `/storage/development/lioneil/diskette`. Every shell command is one command per call (no `&&`, `;` or pipes), using `npm --prefix web …` or `git -C …` for the folder.

## Code grounding

- Create: `/storage/development/lioneil/coding.wiki/` — the guide's draft, a git repository of GitHub Wiki pages.
- Create: `web/eslint.config.js`, `web/eslint/plugin.js`, `web/eslint/rules/{no-littering,composable-shape,folder-structure,icon-shape}.js` and a `*.test.js` beside each — the lint setup and the four custom rules.
- Create: `web/.prettierrc.json`, `web/.prettierignore`, `web/stylelint.config.js`, `web/cspell.json` — formatting, style and spelling checks.
- Modify: `web/package.json` — dev dependencies and the `lint`, `lint:rules` and `format` scripts.
- Modify: `.editorconfig` — a `[web/**]` section with `indent_size = 2`.
- Modify: `Makefile`, `.github/workflows/ci.yml` — run the lint, the rule specs and the build.
- Modify: `web/vite.config.js:24-36` — the `@/` alias and the stub's new path.
- Move: `web/src/lib/unavailable.js` → `web/stubs/mermaid-unavailable.js`.
- Replace: `web/src/api.js` → `web/src/api/{client,meta,tickets,files,events}.js`.
- Replace: `web/src/components/icons/{Icon.vue,icons.js}` and `web/src/assets/freehand/*.svg` → `web/src/components/icons/Icon<Name>.vue`, one per glyph.
- Move: every SFC under `web/src/components/{kanban,board,ticket,controls,shell,sidebar}/` to its folder in the target tree (Phase 3, Task 4).
- Create: `web/src/pages/board/[code].vue`, `web/src/layouts/default.vue`.
- Modify: `web/src/App.vue` — down to the layout, the router view and the global overlays.
- Modify: `web/src/router.js` — the board route points at the page.
- Create: the new composables in `web/src/composables/` (Phase 3, Tasks 5 to 7) and `web/src/directives/autofocus.js`.
- Delete: `web/src/lib/` after its functions move into composables.
- Modify: `web/src/styles/app.css` — emptied into the components' `<style scoped>` blocks.

## Confidence

- **Folder conventions:** mirror imago's `frontend/src/{pages,layouts,components/controls,components/icons}` (`/storage/development/lioneil/imago/frontend/src/router.js:1-80`, `layouts/default.vue`). Rejected: generating routes from the `pages/` tree, because imago writes them by hand and the board has one route.
- **Shared state:** keep diskette's module-scope composables (`web/src/composables/useBoard.js:4-8`, `useToast.js:3-4`). Rejected: Pinia, which the owner chose to add only past a stated threshold.
- **Dialog ownership:** each dialog reads its own `isOpen` from its composable, built on one `useOverlay` that reproduces `App.vue:66-106` exactly. Rejected: keeping a dialog switch in `App.vue`, which is what the owner asked to remove.
- **Custom lint rules:** written against `vue-eslint-parser`'s template AST through `context.sourceCode.parserServices.defineTemplateBodyVisitor`, the mechanism `eslint-plugin-vue`'s own rules use. Rejected: a regex check over the files, which cannot tell a handler from a string.
- **Icons:** imago's one-SFC-per-icon (`/storage/development/lioneil/imago/frontend/src/components/icons/IconSearch.vue`). Rejected: keeping a name-to-markup map, which needs `v-html`.

## Global Constraints

- **Semicolons, single quotes, 2-space indent, trailing commas, 120 columns** in every file Prettier formats. Until Phase 3, Task 9 formats the tree, match the file being edited.
- **US spelling** in code, comments, strings and the wiki (`color`, `behavior`, `normalize`, `sanitize`, `neighboring`, `center`).
- **No process vocabulary in code or commits** that touch code: no ticket codes, phase or task numbers, or "the spec" in source, comments, test names or commit messages. A commit that changes only `docs/` may name DEV-0027.
- **Commit messages:** Conventional Commits, subject line only, no attribution trailers.
- **No em dashes or en dashes** in prose that people read (wiki pages, comments, commit messages).
- **The board must not change** in behavior or look. When moving code, move it verbatim and reshape only what the move needs.
- **Gate after every task in Phase 3:** `npm --prefix web run build` exits 0 before the commit.
- **Running the tools.** `npm --prefix web run <script>` runs a script inside `web/`, so whole-tree checks use the scripts (`lint`, `lint:js`, `lint:format`, `lint:css`, `lint:spelling`, `lint:rules`, `format`, `build`). A check of one file or folder calls the binary by path from the repo root, which finds `web/`'s config beside the file: `web/node_modules/.bin/eslint web/src/App.vue`. `npm --prefix web exec` is not used, because it runs in the caller's folder.
- **Pinned versions** (exact, no `^`): `eslint` 10.13.0, `@eslint/js` 10.0.1, `eslint-plugin-vue` 10.12.0, `vue-eslint-parser` 10.4.1, `eslint-config-prettier` 10.1.8, `globals` 17.13.0, `prettier` 3.9.10, `stylelint` 17.16.0, `stylelint-config-html` 2.0.0, `postcss-html` 2.0.0, `cspell` 10.4.0. Node is v22.19.0.

---

## Phase 1: The guide's draft

The wiki is a separate git repository at `/storage/development/lioneil/coding.wiki/`. Pages are Markdown with GitHub Wiki conventions: the file name is the page title with spaces as hyphens (`Project-Structure.md` shows as "Project Structure"), links between pages are `[[Project Structure]]`, `_Sidebar.md` and `_Footer.md` render on every page. Each paragraph is one source line. Prose follows the `prose` skill and the Global Constraints.

Every rule on every page is written in this shape, so a reader can scan it:

````markdown
### Rule name
**Priority:** Essential | Strongly Recommended | Recommended | Use with Caution · **Enforced by:** `local/no-littering` | `vue/block-order` | Prettier | cspell | Stylelint | review

One or two sentences: the rule and why.

<details><summary>Bad</summary>

```vue
<!-- the code that breaks the rule -->
```
</details>

<details><summary>Good</summary>

```vue
<!-- the same code following it -->
```
</details>
````

The examples in this phase are generic (a `SettingsModal`, a `Sidebar`, a `useSidebarToggle`). Phase 4 adds real ones from this refactor.

### Task 1: Repository, Home, sidebar and footer

**Files:**
- Create: `/storage/development/lioneil/coding.wiki/Home.md`, `_Sidebar.md`, `_Footer.md`, `cspell.json`

- [x] **Step 1: Create the repository** — `git init /storage/development/lioneil/coding.wiki`.
- [x] **Step 2: Write `cspell.json`**

```json
{
  "version": "0.2",
  "language": "en-US",
  "files": ["**/*.md"],
  "words": ["codrasil", "composables", "composable", "Pinia", "Lucide", "Tabler", "Gesso", "Vite", "vuejs", "renderless", "SFC", "SFCs", "stylelint", "cspell", "esquery", "diskette", "imago"],
  "ignoreRegExpList": ["/```[\\s\\S]*?```/g", "/`[^`]*`/g"]
}
```

- [x] **Step 3: Write `Home.md`.** It says: this is the Frontend Coding Style Guide for codrasil projects built on Vue 3 and Vite; it extends the official [Vue style guide](https://vuejs.org/style-guide/) and keeps its four priority levels (Essential, Strongly Recommended, Recommended, Use with Caution) with links to each of [rules-essential](https://vuejs.org/style-guide/rules-essential.html), [rules-strongly-recommended](https://vuejs.org/style-guide/rules-strongly-recommended.html), [rules-recommended](https://vuejs.org/style-guide/rules-recommended.html) and [rules-use-with-caution](https://vuejs.org/style-guide/rules-use-with-caution.html); everything in the Vue guide applies unless [[Vue Style Guide Overrides]] says otherwise; the pages are listed with one line each; adopting it in a project is three steps (copy the configs from [[Formatting and Linting]], run `npm run lint`, fix in the order the [[Project Structure]] page gives: folders, then littering, then styles).
- [x] **Step 4: Write `_Sidebar.md`** — a list of `[[Home]]`, `[[Principles]]`, `[[Project Structure]]`, `[[Components]]`, `[[Composables]]`, `[[Directives and Renderless Components]]`, `[[Pages, Layouts and Routing]]`, `[[API Layer]]`, `[[Styling]]`, `[[Icons]]`, `[[Formatting and Linting]]`, `[[Vue Style Guide Overrides]]`.
- [x] **Step 5: Write `_Footer.md`** — one line: "Extends the [Vue style guide](https://vuejs.org/style-guide/). US spelling throughout."
- [x] **Step 6: Commit** — `git -C /storage/development/lioneil/coding.wiki add -A`, then `git -C /storage/development/lioneil/coding.wiki commit -m "docs: add the home page, sidebar and footer"`.

### Task 2: Principles and Project Structure

**Files:**
- Create: `/storage/development/lioneil/coding.wiki/Principles.md`, `Project-Structure.md`

- [x] **Step 1: Write `Principles.md`** with these rules, each in the rule shape:
  - **Componentize, always** (Strongly Recommended, review): markup that repeats, or that has its own state or behavior, is a component; feature components reach native interactive elements through `components/controls/` (enforced by `vue/no-restricted-html-elements`).
  - **No littering** (Essential, `local/no-littering`): a component's `<script setup>` only wires. Allowed: imports, `define*` macros, a `use*()` call, and `const` declarations of `ref`, `reactive`, `shallowRef`, `useTemplateRef`, `computed`, a `define*` macro, a composable's return, or plain data. Behavior comes from a composable, a directive, a third-party import, or a renderless component. The Bad example is `const toggleSide = () => { … }` in `App.vue`; the Good example is `export const useSidebarToggle = () => { … }` in `composables/useSidebarToggle.js`, called from `Sidebar.vue` and `AppBar.vue`. State the getter rule: a `computed` getter, or a getter passed to a composable, is one expression with no callbacks inside it; anything longer is a composable.
  - **A component owns its state** (Essential, review): the state a component renders is held by its own composable (`useSettingsModal` for `SettingsModal.vue`), the component reads it there, and every other component opens, closes or toggles it by calling the same composable. Bad: `App.vue` holds `settingsOpen` and passes `:open` and `@close`. Good: `SettingsModal.vue` renders `v-if="isOpen"` from `useSettingsModal()`, and `AppBar.vue` calls `open()`.
  - **SOLID, applied** (Strongly Recommended, review): one table mapping each letter to the frontend: S, a component renders one thing and a composable owns one concern; O, extend a control through props, variants and slots, never by copying it; L, a variant of a control accepts everything the base does; I, a composable returns only what callers use, and a component takes only the props it renders; D, components depend on composables, composables depend on `api/`, and nothing else imports `api/` (enforced by `no-restricted-imports`).
  - **US spelling** (Essential, cspell): code, comments, strings and docs use American English.
- [x] **Step 2: Write `Project-Structure.md`**: the tree below, then one rule per folder saying what belongs there and what does not, then the banned folders (`lib/`, `utils/`, `helpers/`, `services/`) and where their contents go instead (pure logic used by one composable becomes a private function in that composable's file; logic used by several becomes its own composable). Enforced by `local/folder-structure`.

```
src/
  main.js            create the app, install the router and global directives, import global CSS
  App.vue            the layout around <RouterView>, then the global overlays
  router.js          routes written by hand, each pointing into pages/
  api/               client.js plus one module per REST resource
  pages/             one file per route, path mirrors the URL, [param].vue for a dynamic segment
  layouts/           the frames pages render into
  components/
    animations/      transitions and animations
    shells/          app chrome: app bar, banners, scrims, page frames
    controls/        form controls, buttons, menus, dialogs: the only place native inputs and buttons appear
    icons/           one SFC per icon
    <feature>/       components of one feature (board/, ticket/, sidebar/, statusbar/, settings/ …)
  composables/       useX.js, one composable per file
  directives/        DOM behaviors as custom directives
  styles/            global CSS: a vendored design system and the few rules that cannot be scoped
```

- [x] **Step 3: Spell check** — `npx --yes cspell@10.4.0 --no-progress --config /storage/development/lioneil/coding.wiki/cspell.json --root /storage/development/lioneil/coding.wiki "**/*.md"` → exits 0; add real proper nouns to `words`, fix anything else.
- [x] **Step 4: Commit** — `git -C /storage/development/lioneil/coding.wiki add -A`, then `git -C /storage/development/lioneil/coding.wiki commit -m "docs: add the principles and the project structure"`.

### Task 3: Components, Composables, Directives and Renderless Components

**Files:**
- Create: `/storage/development/lioneil/coding.wiki/Components.md`, `Composables.md`, `Directives-and-Renderless-Components.md`

- [x] **Step 1: Write `Components.md`** with rules: **The folder is the namespace** (Essential override, `vue/no-reserved-component-names` with `htmlElementCaseSensitive: true`): `controls/Button.vue`, `sidebar/Sidebar.vue`; the file name is PascalCase and never equal to an HTML element in lowercase. **Component folders** (Strongly Recommended, `local/folder-structure`): `animations/`, `shells/`, `controls/`, `icons/`, then one folder per feature. **Script setup only** (Essential, `vue/component-api-style`). **Block order script, template, style** (Recommended, `vue/block-order`). **Macros first, in order** (Recommended, `vue/define-macros-order`). **Props are declared with types and defaults** (Essential, `vue/require-prop-types`, `vue/require-default-prop`). **Emit only what the component's own markup triggers**; a component that only opens another component's state calls that component's composable instead of emitting up (review). **Controls own native elements** (Strongly Recommended, `vue/no-restricted-html-elements`): outside `controls/`, use `Button`, `SearchInput` and the other controls; `Button` has a `bare` variant for rows and menu items that style themselves. **No `v-html`** (Essential, `vue/no-v-html`) except a sanitized Markdown renderer, with a disable comment naming the sanitizer.
- [x] **Step 2: Write `Composables.md`** with rules: **One composable per file, one named export** (Essential, `local/composable-shape`): `composables/useSidebar.js` exports `useSidebar` and nothing else; constants a caller needs are returned from the composable. **Name it after what it owns** (Strongly Recommended, review): `useSettingsModal`, `useBoardView`, `useMediaQuery`. **Shared state lives at module scope** (Strongly Recommended, review): state every caller shares is declared outside the function, and per-instance state inside it; show `useToast` (module-scope `toasts`) beside `useTicket` (per-call `ticket`). **Watchers on shared state run once, in a detached scope** (Strongly Recommended, review): a module-scope `effectScope(true)` created on first use, so the watcher outlives the component that first called the composable. **Inputs are refs or getters, read with `toValue`** (Recommended, review). **Clean up with `onScopeDispose`** (Essential, review): a listener added inside a composable is removed when the calling scope ends. **Pure logic is a private function in the composable's file** (Strongly Recommended, `local/folder-structure` bans `lib/`): it stays testable as a plain function and needs no folder of its own. **Composables call `api/`; components never do** (Essential, `no-restricted-imports`). **When to add Pinia** (Use with Caution, review): only for devtools time travel, SSR hydration, or stores that depend heavily on each other; until then a composable with module-scope state is the store.
- [x] **Step 3: Write `Directives-and-Renderless-Components.md`** with rules: **A directive is DOM behavior with no state of its own** (Recommended, review): focusing on mount, an outside click, auto-growing a textarea; registered globally in `main.js` with a kebab-case name (`v-autofocus`). Show `directives/autofocus.js`:

```js
// Focuses the element when it mounts, or when the bound value turns true. An input also moves its
// caret to the end of its text.
const focus = (el) => {
  el.focus();
  if (typeof el.setSelectionRange === 'function') el.setSelectionRange(el.value.length, el.value.length);
};

export default {
  mounted(el, { value }) {
    if (value !== false) focus(el);
  },
};
```

  **A renderless component wraps behavior that needs the component lifecycle and a slot** (Use with Caution, review): `<script setup>` plus a template that is only `<slot v-bind="state" />`; prefer a composable unless the behavior must be placed in a template (for example around a slot from a parent). Show a generic `<MediaQuery query="(max-width: 760px)" v-slot="{ matches }">` example built on `useMediaQuery`.
- [x] **Step 4: Spell check** — `npx --yes cspell@10.4.0 --no-progress --config /storage/development/lioneil/coding.wiki/cspell.json --root /storage/development/lioneil/coding.wiki "**/*.md"` → exits 0.
- [x] **Step 5: Commit** — `git -C /storage/development/lioneil/coding.wiki add -A`, then `git -C /storage/development/lioneil/coding.wiki commit -m "docs: add components, composables, directives and renderless components"`.

### Task 4: Pages and Layouts, API Layer, Styling, Icons, Overrides

**Files:**
- Create: `/storage/development/lioneil/coding.wiki/Pages,-Layouts-and-Routing.md`, `API-Layer.md`, `Styling.md`, `Icons.md`, `Vue-Style-Guide-Overrides.md`

- [x] **Step 1: Write `Pages,-Layouts-and-Routing.md`** with rules: **A routed view is a page** (Essential, `local/folder-structure`): `pages/` mirrors the URL, `pages/board/[code].vue` serves `/board/:code?`, a dynamic segment is bracketed and named for what it holds, the import identifier is PascalCase (`BoardPage`). **A page is thin** (Strongly Recommended, review): it reads the route through a composable and renders feature components. **A frame is a layout** (Strongly Recommended, `local/folder-structure`): `layouts/default.vue` holds the app bar, sidebar, banners and the `<main>` slot; a group of routes with a shared frame uses its layout as the parent record's component. **Routes are written by hand** (Recommended, review). **`App.vue` holds the layout, the router view and the global overlays, nothing else** (Essential, `local/no-littering`): one `useBootstrap()` call is its only logic.
- [x] **Step 2: Write `API-Layer.md`** with rules: **One module per REST resource** (Strongly Recommended, `local/folder-structure`): `api/tickets.js` holds `listTickets`, `getTicket`, and later `createTicket`, `updateTicket`, `deleteTicket`; the reason for modules over a file per verb is that a resource's calls change together and a file per call multiplies files without adding meaning. **One client** (Essential, review): `api/client.js` does the `fetch`, turns an error response into an `Error` with `status`, `code` and `hint`, and is the only file that calls `fetch`. **Only composables import `api/`** (Essential, `no-restricted-imports`). Show `api/client.js` and `api/tickets.js` as written in Phase 3, Task 2 of this plan's refactor (copy the code from that task).
- [x] **Step 3: Write `Styling.md`** with rules: **Scoped by default** (Strongly Recommended, review): component styles go in `<style scoped>`; `:deep()` styles markup a child renders through `v-html` or a slot; `:slotted()` styles slot content. **Tokens only** (Essential, Stylelint `color-no-hex`, `color-named`): colors, spacing, radii and shadows come from the design system's custom properties. **Global CSS only for a vendored design system and the few rules that cannot be scoped** (Strongly Recommended, review): each global rule outside the vendored files carries a comment saying why it is global.
- [x] **Step 4: Write `Icons.md`** with rules: **One SFC per icon** (Essential, `local/icon-shape`): `components/icons/IconSearch.vue`, a template that is a single `<svg>`, no script. **Lucide first, Tabler as the fallback, copied verbatim** (Essential, review): fetch the SVG from `https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/<name>.svg` and keep its children unchanged; a comment above the template names the icon and its URL; any other source is agreed with the project owner first. **`currentColor` on the paint** (Essential, `local/icon-shape`): `stroke="currentColor"` for outline sets like Lucide, `fill="currentColor"` for filled sets, so the icon takes the text color. **Decorative** (Essential, `local/icon-shape`): `aria-hidden="true"` on the `<svg>`; the button or link around it carries the label. **An icon chosen by data holds the component** (Recommended, review): `{ label: 'Light', icon: IconSun }` and `<component :is="item.icon" />`. Show `IconSearch.vue`:

```vue
<!-- Lucide "search", https://lucide.dev/icons/search -->
<template>
  <svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="m21 21-4.34-4.34" />
    <circle cx="11" cy="11" r="8" />
  </svg>
</template>
```

- [x] **Step 5: Write `Vue-Style-Guide-Overrides.md`**: a table with columns Vue rule, Vue priority, This guide, Why. Rows: **Multi-word component names** (Essential) → single-word names allowed inside a folder, `vue/multi-word-component-names` off, `vue/no-reserved-component-names` with `htmlElementCaseSensitive: true` on; why: the folder names the component's context, SFC templates resolve PascalCase names before HTML elements, and the reserved-names rule still catches a lowercase collision. **Base component names** (Strongly Recommended) → no `Base`/`App`/`V` prefix, the `controls/` folder marks base components; why: the folder already groups them and the prefix would repeat it. **Single-file component filename casing** (Strongly Recommended) → PascalCase for components, kebab-case or `[param]` for pages and layouts; why: pages and layouts are named for URLs and frames, not used as tags.
- [x] **Step 6: Spell check** — `npx --yes cspell@10.4.0 --no-progress --config /storage/development/lioneil/coding.wiki/cspell.json --root /storage/development/lioneil/coding.wiki "**/*.md"` → exits 0.
- [x] **Step 7: Commit** — `git -C /storage/development/lioneil/coding.wiki add -A`, then `git -C /storage/development/lioneil/coding.wiki commit -m "docs: add pages, the API layer, styling, icons and the overrides"`.

### Testing

- [x] **Unit** · N/A — prose pages; cspell is the check, run in each task.
- [x] **Feature** · N/A — the configuration page is written and rehearsed in Phase 2.
- [x] **Verification** · Spec VP-1 is proven in Phase 4, Task 1, once the Formatting and Linting page exists.

##### Manual
N/A — Phase 4, Task 1 drives the finished wiki.

---

## Phase 2: Tooling

All commands in this phase run against `web/`. After this phase `npm --prefix web run lint` runs and fails on today's code; Phase 3 brings it to zero.

### Task 1: Dependencies, scripts, Prettier and editorconfig

**Files:**
- Modify: `web/package.json`, `.editorconfig`
- Create: `web/.prettierrc.json`, `web/.prettierignore`

- [x] **Step 1: Install** — `npm --prefix web install --save-dev --save-exact eslint@10.13.0 @eslint/js@10.0.1 eslint-plugin-vue@10.12.0 vue-eslint-parser@10.4.1 eslint-config-prettier@10.1.8 globals@17.13.0 prettier@3.9.10 stylelint@17.16.0 stylelint-config-html@2.0.0 postcss-html@2.0.0 cspell@10.4.0` → exits 0 and `web/package.json` lists each at the exact version.
- [x] **Step 2: Add the scripts** to `web/package.json` so `scripts` reads:

```json
"scripts": {
  "dev": "vite",
  "build": "vite build && node scripts/compress.mjs",
  "lint": "npm run lint:js && npm run lint:format && npm run lint:css && npm run lint:spelling",
  "lint:js": "eslint .",
  "lint:format": "prettier --check .",
  "lint:css": "stylelint \"src/**/*.{vue,css}\"",
  "lint:spelling": "cspell --no-progress .",
  "lint:rules": "node --test \"eslint/rules/*.test.js\"",
  "format": "prettier --write . && eslint --fix ."
}
```

- [x] **Step 3: Write `web/.prettierrc.json`**

```json
{
  "semi": true,
  "singleQuote": true,
  "printWidth": 120,
  "trailingComma": "all"
}
```

- [x] **Step 4: Write `web/.prettierignore`**

```
dist
node_modules
package-lock.json
src/styles/imago-tokens.css
src/styles/imago-components.css
```

- [x] **Step 5: Add to `.editorconfig`**, after the `[*.go]` section:

```ini
[web/**]
indent_size = 2
```

- [x] **Step 6: Run Prettier's check** — `npm --prefix web run lint:format` → it lists the files it would change and exits 1. That is expected: Phase 3, Task 9 formats them.
- [x] **Step 7: Commit** — `git -C /storage/development/lioneil/diskette add web/package.json web/package-lock.json web/.prettierrc.json web/.prettierignore .editorconfig`, then `git -C /storage/development/lioneil/diskette commit -m "build(web): add the lint and format tooling"`.

### Task 2: The custom rule `no-littering`, test first

**Files:**
- Create: `web/eslint/rules/no-littering.test.js`, `web/eslint/rules/no-littering.js`

**Interfaces:**
- Produces: a default-exported ESLint rule object `{ meta, create(context) }` with message ids `statement`, `function`, `body`, `templateFunction`, `handler`.

- [x] **Step 1: Write the failing test** `web/eslint/rules/no-littering.test.js`

```js
import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './no-littering.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});

const sfc = (script, template = '<div />') => `<script setup>\n${script}\n</script>\n<template>${template}</template>\n`;

tester.run('no-littering', rule, {
  valid: [
    {
      filename: 'Sidebar.vue',
      code: sfc(
        [
          "import { computed } from 'vue';",
          "import { useSidebar } from '@/composables/useSidebar.js';",
          'const props = defineProps({ items: { type: Array, default: () => [] } });',
          'const { shown, toggle } = useSidebar();',
          'const count = computed(() => props.items.length);',
          'useFocusTrap(panel);',
        ].join('\n'),
        '<button @click="toggle">Toggle</button>',
      ),
    },
    { filename: 'Sort.vue', code: sfc("const SORTS = [{ key: 'manual', label: 'Manual order' }];") },
    { filename: 'Close.vue', code: sfc("const emit = defineEmits(['close']);", '<button @click="emit(\'close\')">x</button>') },
    { filename: 'Dialog.vue', code: sfc("useEscapeClose(() => emit('close'));") },
    { filename: 'Panel.vue', code: sfc("const panel = useTemplateRef('panel');") },
    { filename: 'Info.vue', code: sfc('const address = window.location.origin;') },
  ],
  invalid: [
    { filename: 'A.vue', code: sfc('function toggle() {}'), errors: [{ messageId: 'function' }] },
    { filename: 'A.vue', code: sfc('const toggle = () => {};'), errors: [{ messageId: 'statement' }, { messageId: 'function' }] },
    { filename: 'A.vue', code: sfc('watch(x, () => y());'), errors: [{ messageId: 'statement' }, { messageId: 'function' }] },
    { filename: 'A.vue', code: sfc('onMounted(load);'), errors: [{ messageId: 'statement' }] },
    { filename: 'A.vue', code: sfc('let open = ref(false);'), errors: [{ messageId: 'statement' }] },
    { filename: 'A.vue', code: sfc('const n = computed(() => { return 1; });'), errors: [{ messageId: 'body' }] },
    { filename: 'A.vue', code: sfc('const names = computed(() => items.map((i) => i.name));'), errors: [{ messageId: 'function' }] },
    {
      filename: 'A.vue',
      code: sfc('const shown = ref(false);', '<button @click="shown = false">x</button>'),
      errors: [{ messageId: 'handler' }],
    },
    {
      filename: 'A.vue',
      code: sfc('const a = useA();', '<button @click="a.x(); a.y()">x</button>'),
      errors: [{ messageId: 'handler' }],
    },
    {
      filename: 'A.vue',
      code: sfc('const a = useA();', '<Copy :copy="() => a.x()" />'),
      errors: [{ messageId: 'templateFunction' }],
    },
  ],
});
```

- [x] **Step 2: Run it, watch it fail** — `node --test web/eslint/rules/no-littering.test.js` → FAIL (`Cannot find module './no-littering.js'`).
- [x] **Step 3: Write the rule** `web/eslint/rules/no-littering.js`

```js
// Keeps a component's <script setup> to wiring: imports, macros, composable calls and reactive
// declarations. Behavior comes from a composable, a directive, a library or a renderless component.
const REACTIVE = new Set(['computed', 'ref', 'shallowRef', 'reactive', 'useTemplateRef']);

const nameOf = (node) =>
  node?.type === 'CallExpression' && node.callee.type === 'Identifier' ? node.callee.name : '';
const isMacro = (node) => /^define[A-Z]/.test(nameOf(node)) || nameOf(node) === 'withDefaults';
const isComposable = (node) => /^use[A-Z]/.test(nameOf(node));

// Plain data: literals, names, property reads, and arrays and objects of those. No calls, no functions.
function isData(node) {
  switch (node?.type) {
    case 'Literal':
    case 'Identifier':
      return true;
    case 'MemberExpression':
      return isData(node.object) && (!node.computed || isData(node.property));
    case 'TemplateLiteral':
      return node.expressions.every(isData);
    case 'UnaryExpression':
      return isData(node.argument);
    case 'ArrayExpression':
      return node.elements.every((el) => el === null || isData(el.type === 'SpreadElement' ? el.argument : el));
    case 'ObjectExpression':
      return node.properties.every((p) =>
        p.type === 'SpreadElement' ? isData(p.argument) : !p.method && p.kind === 'init' && isData(p.value),
      );
    default:
      return false;
  }
}

const isWiring = (init) =>
  (init?.type === 'CallExpression' && (REACTIVE.has(nameOf(init)) || isMacro(init) || isComposable(init))) ||
  isData(init);

function checkStatement(context, node) {
  if (node.type === 'ImportDeclaration') return;
  if (node.type === 'ExpressionStatement' && (isMacro(node.expression) || isComposable(node.expression))) return;
  if (node.type === 'VariableDeclaration' && node.kind === 'const' && node.declarations.every((d) => isWiring(d.init)))
    return;
  context.report({ node, messageId: node.type === 'FunctionDeclaration' ? 'function' : 'statement' });
}

function insideMacro(node) {
  for (let n = node.parent; n; n = n.parent) if (isMacro(n)) return true;
  return false;
}

function checkFunction(context, fn) {
  if (insideMacro(fn)) return;
  const call = fn.parent?.type === 'CallExpression' && fn.parent.arguments.includes(fn) ? fn.parent : null;
  if (!call || !(nameOf(call) === 'computed' || isComposable(call))) {
    context.report({ node: fn, messageId: 'function' });
    return;
  }
  if (fn.body.type === 'BlockStatement') context.report({ node: fn, messageId: 'body' });
}

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Keep component scripts to wiring; behavior belongs in composables and directives' },
    schema: [],
    messages: {
      statement:
        'Only imports, macros, composable calls and reactive declarations belong in <script setup>. Move this into a composable.',
      function: 'Functions belong in a composable, a directive or a renderless component, not in a component.',
      body: 'Keep this getter to one expression; move the logic into a composable.',
      templateFunction: 'Templates hold no function expressions; call a function from a composable.',
      handler: 'An event handler is a method reference, one call or $emit(); move the rest into a composable.',
    },
  },
  create(context) {
    const script = {
      Program(node) {
        if (!context.filename.endsWith('.vue')) return;
        for (const statement of node.body) checkStatement(context, statement);
      },
      'ArrowFunctionExpression, FunctionExpression'(node) {
        checkFunction(context, node);
      },
    };
    const services = context.sourceCode.parserServices;
    if (!services?.defineTemplateBodyVisitor) return script;
    const template = {
      'VExpressionContainer ArrowFunctionExpression, VExpressionContainer FunctionExpression'(node) {
        context.report({ node, messageId: 'templateFunction' });
      },
      "VAttribute[directive=true][key.name.name='on']"(node) {
        const expression = node.value?.expression;
        if (expression?.type !== 'VOnExpression') return;
        const [first, ...rest] = expression.body;
        if (!rest.length && first?.type === 'ExpressionStatement' && first.expression.type === 'CallExpression') return;
        context.report({ node: node.value, messageId: 'handler' });
      },
    };
    return services.defineTemplateBodyVisitor(template, script);
  },
};
```

- [x] **Step 4: Run it, watch it pass** — `node --test web/eslint/rules/no-littering.test.js` → every case passes. If an invalid case reports its errors in another order, check the column of each report and reorder the `errors` array to match source order; never drop an expected error.
- [x] **Step 5: Commit** — `git -C /storage/development/lioneil/diskette add web/eslint/rules/no-littering.js web/eslint/rules/no-littering.test.js`, then `git -C /storage/development/lioneil/diskette commit -m "build(web): add a lint rule that keeps component scripts to wiring"`.

### Task 3: The custom rules `composable-shape`, `folder-structure` and `icon-shape`, test first

**Files:**
- Create: `web/eslint/rules/composable-shape.{js,test.js}`, `web/eslint/rules/folder-structure.{js,test.js}`, `web/eslint/rules/icon-shape.{js,test.js}`

**Interfaces:**
- Produces: three default-exported ESLint rule objects. `composable-shape` message ids `name`, `exports`; `folder-structure` message id `place`; `icon-shape` message ids `name`, `root`, `hidden`, `color`.

- [x] **Step 1: Write the failing tests.** `web/eslint/rules/composable-shape.test.js`:

```js
import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import rule from './composable-shape.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } });
const at = (name) => `/app/src/composables/${name}`;

tester.run('composable-shape', rule, {
  valid: [
    { filename: at('useSidebar.js'), code: 'export function useSidebar() { return {}; }' },
    { filename: at('useSidebar.js'), code: 'const shown = 1;\nexport const useSidebar = () => ({ shown });' },
  ],
  invalid: [
    { filename: at('sidebar.js'), code: 'export function sidebar() {}', errors: [{ messageId: 'name' }] },
    {
      filename: at('useShortcuts.js'),
      code: 'export const isMac = true;\nexport function useShortcuts() {}',
      errors: [{ messageId: 'exports' }],
    },
    { filename: at('useA.js'), code: 'export default function useA() {}', errors: [{ messageId: 'exports' }] },
    { filename: at('useA.js'), code: 'export function useB() {}', errors: [{ messageId: 'exports' }] },
  ],
});
```

`web/eslint/rules/folder-structure.test.js`:

```js
import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import rule from './folder-structure.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } });
const file = (path) => ({ filename: `/app/src/${path}`, code: 'export {};' });
const bad = (path) => ({ ...file(path), errors: [{ messageId: 'place' }] });

tester.run('folder-structure', rule, {
  valid: [
    file('main.js'),
    file('App.vue'),
    file('router.js'),
    file('api/tickets.js'),
    file('composables/useSidebar.js'),
    file('directives/autofocus.js'),
    file('pages/board/[code].vue'),
    file('pages/not-found.vue'),
    file('layouts/default.vue'),
    file('components/controls/Button.vue'),
    file('components/icons/IconSearch.vue'),
  ],
  invalid: [
    bad('lib/dates.js'),
    bad('utils/format.js'),
    bad('api.js'),
    bad('components/Button.vue'),
    bad('components/controls/button.vue'),
    bad('components/Controls/Button.vue'),
    bad('pages/Board.vue'),
    bad('composables/sidebar.js'),
  ],
});
```

`web/eslint/rules/icon-shape.test.js`:

```js
import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './icon-shape.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const at = '/app/src/components/icons/IconX.vue';
const icon = (svg) => `<template>\n  ${svg}\n</template>\n`;

tester.run('icon-shape', rule, {
  valid: [
    {
      filename: at,
      code: icon('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M18 6 6 18" /></svg>'),
    },
    {
      filename: at,
      code: icon('<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1 1h2" /></svg>'),
    },
  ],
  invalid: [
    {
      filename: '/app/src/components/icons/Close.vue',
      code: icon('<svg stroke="currentColor" aria-hidden="true"><path d="M1 1" /></svg>'),
      errors: [{ messageId: 'name' }],
    },
    { filename: at, code: icon('<span><svg /></span>'), errors: [{ messageId: 'root' }] },
    {
      filename: at,
      code: icon('<svg stroke="currentColor"><path d="M1 1" /></svg>'),
      errors: [{ messageId: 'hidden' }],
    },
    {
      filename: at,
      code: icon('<svg stroke="#000" aria-hidden="true"><path d="M1 1" /></svg>'),
      errors: [{ messageId: 'color' }],
    },
  ],
});
```

- [x] **Step 2: Run them, watch them fail** — `npm --prefix web run lint:rules` → the three new files FAIL with `Cannot find module`; `no-littering.test.js` still passes.
- [x] **Step 3: Write `web/eslint/rules/composable-shape.js`**

```js
import { basename } from 'node:path';

// composables/useX.js exports one named function, useX, and nothing else.
export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'One composable per file, exported by name' },
    schema: [],
    messages: {
      name: 'A composable file is named useX.js.',
      exports: 'A composable file exports one named function, {{ name }}, and nothing else.',
    },
  },
  create(context) {
    return {
      Program(node) {
        const file = basename(context.filename);
        if (!/^use[A-Z][A-Za-z0-9]*\.js$/.test(file)) {
          context.report({ node, messageId: 'name' });
          return;
        }
        const name = file.slice(0, -3);
        const exported = [];
        for (const s of node.body) {
          if (s.type === 'ExportDefaultDeclaration' || s.type === 'ExportAllDeclaration') exported.push('default');
          if (s.type !== 'ExportNamedDeclaration') continue;
          if (s.declaration?.type === 'FunctionDeclaration') exported.push(s.declaration.id.name);
          if (s.declaration?.type === 'VariableDeclaration')
            exported.push(...s.declaration.declarations.map((d) => d.id.name ?? '(pattern)'));
          for (const spec of s.specifiers) exported.push(spec.exported.name);
        }
        if (exported.length !== 1 || exported[0] !== name) context.report({ node, messageId: 'exports', data: { name } });
      },
    };
  },
};
```

- [x] **Step 4: Write `web/eslint/rules/folder-structure.js`**

```js
// Every file under src/ is in one of the folders the style guide allows, named the way that folder names files.
const ALLOWED = [
  /^(main\.js|App\.vue|router\.js)$/,
  /^api\/[a-z][A-Za-z0-9]*\.js$/,
  /^composables\/use[A-Z][A-Za-z0-9]*\.js$/,
  /^directives\/[a-z][A-Za-z0-9]*\.js$/,
  /^pages\/([a-z0-9-]+\/)*([a-z0-9-]+|\[[a-z][A-Za-z0-9]*\])\.vue$/,
  /^layouts\/[a-z0-9-]+\.vue$/,
  /^components\/[a-z][a-z0-9-]*\/[A-Z][A-Za-z0-9]*\.vue$/,
];

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Keep src/ to the folders the style guide allows' },
    schema: [],
    messages: { place: '{{ path }} is outside the folders and names the style guide allows (Project Structure).' },
  },
  create(context) {
    return {
      Program(node) {
        const path = context.filename.replaceAll('\\', '/');
        const at = path.lastIndexOf('/src/');
        if (at < 0) return;
        const rel = path.slice(at + 5);
        if (!ALLOWED.some((re) => re.test(rel))) context.report({ node, messageId: 'place', data: { path: `src/${rel}` } });
      },
    };
  },
};
```

- [x] **Step 5: Write `web/eslint/rules/icon-shape.js`**

```js
import { basename } from 'node:path';

// components/icons/IconX.vue is one decorative <svg> that paints with currentColor.
const attr = (el, name) => el.startTag.attributes.find((a) => !a.directive && a.key.name === name)?.value?.value;
const elements = (el) => el.children.filter((c) => c.type === 'VElement');
const paintsCurrentColor = (el) =>
  attr(el, 'fill') === 'currentColor' || attr(el, 'stroke') === 'currentColor' || elements(el).some(paintsCurrentColor);

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Icons are one decorative svg each, tinted by currentColor' },
    schema: [],
    messages: {
      name: 'An icon file is named Icon<Name>.vue.',
      root: 'An icon template is a single <svg>.',
      hidden: 'An icon <svg> carries aria-hidden="true"; the control around it carries the label.',
      color: 'An icon paints with currentColor on its stroke or fill, so it takes the text color.',
    },
  },
  create(context) {
    return {
      Program(node) {
        if (!/^Icon[A-Z][A-Za-z0-9]*\.vue$/.test(basename(context.filename))) context.report({ node, messageId: 'name' });
        const template = context.sourceCode.ast.templateBody;
        const roots = template ? elements(template) : [];
        if (roots.length !== 1 || roots[0].name !== 'svg') {
          context.report({ node, messageId: 'root' });
          return;
        }
        const svg = roots[0];
        if (attr(svg, 'aria-hidden') !== 'true') context.report({ node: svg, messageId: 'hidden' });
        if (!paintsCurrentColor(svg)) context.report({ node: svg, messageId: 'color' });
      },
    };
  },
};
```

- [x] **Step 6: Run them, watch them pass** — `npm --prefix web run lint:rules` → all four files pass.
- [x] **Step 7: Commit** — `git -C /storage/development/lioneil/diskette add web/eslint/rules`, then `git -C /storage/development/lioneil/diskette commit -m "build(web): add lint rules for composables, folders and icons"`.

### Task 4: ESLint configuration

**Files:**
- Create: `web/eslint/plugin.js`, `web/eslint.config.js`

**Interfaces:**
- Consumes: the four rule objects from `web/eslint/rules/{no-littering,composable-shape,folder-structure,icon-shape}.js`, each a default export `{ meta, create(context) }`.

- [x] **Step 1: Write `web/eslint/plugin.js`**

```js
import composableShape from './rules/composable-shape.js';
import folderStructure from './rules/folder-structure.js';
import iconShape from './rules/icon-shape.js';
import noLittering from './rules/no-littering.js';

export default {
  meta: { name: 'local' },
  rules: {
    'composable-shape': composableShape,
    'folder-structure': folderStructure,
    'icon-shape': iconShape,
    'no-littering': noLittering,
  },
};
```

- [x] **Step 2: Write `web/eslint.config.js`**

```js
import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import local from './eslint/plugin.js';

const parentImports = { group: ['../*'], message: 'Import across folders with the @/ alias.' };
const apiImports = { group: ['@/api/*'], message: 'Only composables call the API; reach it through a composable.' };

export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  js.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    plugins: { local },
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
  },
  {
    files: ['*.config.js', 'scripts/**', 'eslint/**', 'stubs/**'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['src/**/*.{js,vue}'],
    rules: {
      'vue/multi-word-component-names': 'off',
      'vue/no-reserved-component-names': [
        'error',
        { disallowVueBuiltInComponents: true, disallowVue3BuiltInComponents: true, htmlElementCaseSensitive: true },
      ],
      'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],
      'vue/component-api-style': ['error', ['script-setup']],
      'vue/define-macros-order': 'error',
      'vue/no-v-html': 'error',
      'local/folder-structure': 'error',
      'no-restricted-imports': ['error', { patterns: [parentImports, apiImports] }],
    },
  },
  {
    files: ['src/composables/**/*.js', 'src/api/**/*.js'],
    rules: { 'no-restricted-imports': ['error', { patterns: [parentImports] }] },
  },
  { files: ['src/**/*.vue'], rules: { 'local/no-littering': 'error' } },
  { files: ['src/composables/**/*.js'], rules: { 'local/composable-shape': 'error' } },
  { files: ['src/components/icons/**/*.vue'], rules: { 'local/icon-shape': 'error' } },
  {
    files: ['src/**/*.vue'],
    ignores: ['src/components/controls/**'],
    rules: {
      'vue/no-restricted-html-elements': [
        'error',
        { element: ['button', 'input', 'select', 'textarea'], message: 'Use a control from components/controls/.' },
      ],
    },
  },
  prettier,
];
```

- [x] **Step 3: Run ESLint** — `npm --prefix web run lint:js` → exits 1 with errors from `local/no-littering`, `local/folder-structure`, `local/composable-shape`, `vue/no-v-html`, `vue/no-restricted-html-elements` and `no-restricted-imports`, and none from a crash or a config error. A message like `Could not find plugin` or `Definition for rule … was not found` is a config bug to fix before going on.
- [x] **Step 4: Plant a check** — confirm one known violation by name: `web/node_modules/.bin/eslint web/src/App.vue` → the output includes `local/no-littering` on the `toggleSide` declaration at `src/App.vue:42`.
- [x] **Step 5: Commit** — `git -C /storage/development/lioneil/diskette add web/eslint/plugin.js web/eslint.config.js`, then `git -C /storage/development/lioneil/diskette commit -m "build(web): configure ESLint with the Vue rules and the local plugin"`.

### Task 5: Stylelint and cspell

**Files:**
- Create: `web/stylelint.config.js`, `web/cspell.json`

- [x] **Step 1: Write `web/stylelint.config.js`**

```js
export default {
  extends: ['stylelint-config-html/vue'],
  ignoreFiles: ['dist/**', 'src/styles/imago-tokens.css', 'src/styles/imago-components.css'],
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
  },
};
```

- [x] **Step 2: Run Stylelint** — `npm --prefix web run lint:css` → exits 0 (no SFC has a style block yet, and `app.css` holds no hex color). A config error here is a bug to fix now.
- [x] **Step 3: Write `web/cspell.json`**

```json
{
  "version": "0.2",
  "language": "en-US",
  "files": ["src/**/*.{js,vue,css}", "eslint/**/*.js", "stubs/**/*.js", "*.config.js", "scripts/**/*.mjs"],
  "ignorePaths": ["node_modules", "dist", "package-lock.json", "src/styles/imago-tokens.css", "src/styles/imago-components.css"],
  "words": ["diskette", "Gesso", "Lucide", "Tabler", "Streamline", "mermaid", "dagre", "elkjs", "katex", "cytoscape", "bilkent", "fcose", "dompurify", "fflate", "frontmatter", "composables", "kcard", "kcol", "inert"],
  "flagWords": ["colour", "colours", "behaviour", "behaviours", "normalise", "normalised", "sanitise", "sanitised", "neighbour", "neighbouring", "centre", "favour", "honour", "organise", "recognise", "initialise", "serialise", "cancelled", "grey"]
}
```

- [x] **Step 4: Prove it flags British spelling** — `web/node_modules/.bin/cspell --config web/cspell.json --no-progress web/src/lib/links.js` → exits 1 and reports `normalise`. Then `web/node_modules/.bin/cspell --config web/cspell.json --no-progress web/src/components/shell/SettingsModal.vue` → reports `colour`. If either is not reported, the `flagWords` list is not loading: fix the config before continuing.
- [x] **Step 5: Run the whole lint** — `npm --prefix web run lint` → exits 1, stopping at ESLint. Record the ESLint problem count from the summary line of `npm --prefix web run lint:js` for the progress note; no other action.
- [x] **Step 6: Commit** — `git -C /storage/development/lioneil/diskette add web/stylelint.config.js web/cspell.json`, then `git -C /storage/development/lioneil/diskette commit -m "build(web): add Stylelint and cspell"`.

### Task 6: Makefile and CI

**Files:**
- Modify: `Makefile`, `.github/workflows/ci.yml`

- [x] **Step 1: Add the Makefile target.** Change the first line to `.PHONY: web web-lint build release` and add after the `web:` recipe:

```make
web-lint:
	cd web && npm ci && npm run lint && npm run lint:rules
```

- [x] **Step 2: Add the web steps to CI.** In `.github/workflows/ci.yml`, insert after `- uses: actions/checkout@v4`:

```yaml
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: web/package-lock.json

      - name: Web dependencies
        run: npm ci
        working-directory: web

      - name: Web lint
        run: npm run lint
        working-directory: web

      - name: Lint rule specs
        run: npm run lint:rules
        working-directory: web

      - name: Web build
        run: npm run build
        working-directory: web
```

- [x] **Step 3: Check the YAML parses** — `ruby -ryaml -e "YAML.load_file('.github/workflows/ci.yml')"` → exits 0. If Ruby is missing, `python3 -c "import yaml; yaml.safe_load(open('.github/workflows/ci.yml'))"`.
- [x] **Step 4: Commit** — `git -C /storage/development/lioneil/diskette add Makefile .github/workflows/ci.yml`, then `git -C /storage/development/lioneil/diskette commit -m "ci: lint and build the web board"`.

### Task 7: The Formatting and Linting page

**Files:**
- Create: `/storage/development/lioneil/coding.wiki/Formatting-and-Linting.md`

- [x] **Step 1: Write the page** with: a **Semicolons** section (the rule: every statement ends with one, enforced by Prettier; why: explicit statement ends, no reliance on automatic semicolon insertion, Prettier's default, consistent with TypeScript and most JavaScript; the case for omitting them is consistency with the Vue docs, and the formatter makes the choice free either way); **Prettier** (the `.prettierrc.json` and `.prettierignore` from Phase 2, Task 1, copied in full); **ESLint** (the `eslint.config.js` and `eslint/plugin.js` from Phase 2, Task 4, copied in full, then a table of every rule the config turns on or changes, each with the page that explains it); **The local rules** (each of the four rule files from Phase 2, Tasks 2 and 3, copied in full inside `<details>`, with one paragraph on what it reports); **Stylelint** and **cspell** (both configs copied in full, and how to add a project word); **Scripts** (the `lint`, `lint:js`, `lint:format`, `lint:css`, `lint:spelling`, `lint:rules` and `format` scripts as written in `web/package.json`, and the install command `npm install --save-dev --save-exact eslint@10.13.0 @eslint/js@10.0.1 eslint-plugin-vue@10.12.0 vue-eslint-parser@10.4.1 eslint-config-prettier@10.1.8 globals@17.13.0 prettier@3.9.10 stylelint@17.16.0 stylelint-config-html@2.0.0 postcss-html@2.0.0 cspell@10.4.0`); **Adopting in a project** (install, copy, run `npm run lint`, then fix in this order: folders and names, then API imports, then littering, then styles, then `npm run format`).
- [x] **Step 2: Spell check** — `npx --yes cspell@10.4.0 --no-progress --config /storage/development/lioneil/coding.wiki/cspell.json --root /storage/development/lioneil/coding.wiki "**/*.md"` → exits 0.
- [x] **Step 3: Commit** — `git -C /storage/development/lioneil/coding.wiki add -A`, then `git -C /storage/development/lioneil/coding.wiki commit -m "docs: add formatting and linting"`.

### Testing

- [x] **Unit** · `web/eslint/rules/*.test.js`: `npm --prefix web run lint:rules` → 4 files, every case passes.
- [x] **Feature** · `web/node_modules/.bin/eslint web/src/App.vue` reports `local/no-littering` at `src/App.vue:42`; cspell reports `normalise` in `src/lib/links.js` and `colour` in `src/components/shell/SettingsModal.vue`.
- [x] **Verification** · Spec VP-2 is proven in Phase 4, Task 1 (cold rehearsal of the page in a fresh project).

##### Manual
N/A — the tooling is checked by the commands in Unit and Feature.

---

## Phase 3: Refactor `web/src`

Each task ends with `npm --prefix web run build` exiting 0, then a commit. `npm run lint` passes only at the end of Task 9. When code moves, it moves verbatim; only the reshaping the move needs is allowed, plus US spelling in comments and strings. Use `git mv` for every move so history follows the file.

### Task 1: Capture the before state

**Files:** none changed.

- [x] **Step 1: Build the current board** — `npm --prefix web run build` → exits 0.
- [x] **Step 2: Build the before binary** — `go build -o /tmp/claude-1000/-storage-development-lioneil-diskette/1d69683f-7e25-4b47-83f6-274f8752c09c/scratchpad/diskette-before ./cmd/diskette` → exits 0. Keep it for Phase 4.
- [x] **Step 3: Screenshot the before state.** Start `/tmp/claude-1000/-storage-development-lioneil-diskette/1d69683f-7e25-4b47-83f6-274f8752c09c/scratchpad/diskette-before serve --port 7701` in the background from the repo root. With the browser tools, at 1440×900 and at 390×844, capture: http://127.0.0.1:7701/board, http://127.0.0.1:7701/board/DEV-0027 (the drawer with this ticket's spec and plan), the palette (Ctrl+K), the palette in command mode (Ctrl+Shift+P), Settings (Ctrl+,), and the shortcuts dialog (`?`). Save them under `/tmp/claude-1000/-storage-development-lioneil-diskette/1d69683f-7e25-4b47-83f6-274f8752c09c/scratchpad/before/`. Stop the server.

### Task 2: The `@/` alias, the stub and the API modules

**Files:**
- Modify: `web/vite.config.js:24-36`
- Move: `web/src/lib/unavailable.js` → `web/stubs/mermaid-unavailable.js`
- Create: `web/src/api/client.js`, `meta.js`, `tickets.js`, `files.js`, `events.js`
- Delete: `web/src/api.js`
- Modify: every importer of `api.js`: `web/src/composables/useLiveUpdates.js:2`, `useMeta.js:2`, `useBoard.js:2`, `useTicket.js:2`, `web/src/components/controls/CommandPalette.vue:6`, `web/src/components/controls/DocSection.vue:6`

**Interfaces:**
- Produces: `getMeta() -> Promise<object>` (`api/meta.js`); `listTickets(q?: string, all?: boolean) -> Promise<object[]>`, `getTicket(code: string) -> Promise<object>` (`api/tickets.js`); `getFile(path: string) -> Promise<string>` (`api/files.js`); `openEvents(onEvent, onOpen, onError) -> EventSource` (`api/events.js`); `request(url: string) -> Promise<Response>`, `json(url: string) -> Promise<any>` (`api/client.js`).

- [x] **Step 1: Move the stub** — `git -C /storage/development/lioneil/diskette mv web/src/lib/unavailable.js web/stubs/mermaid-unavailable.js`.
- [x] **Step 2: Point Vite at it and add the alias.** In `web/vite.config.js`, replace the `unavailable` constant and the `resolve` block with:

```js
const unavailable = fileURLToPath(new URL('./stubs/mermaid-unavailable.js', import.meta.url));
const src = fileURLToPath(new URL('./src/', import.meta.url));
const leftOut = ['elkjs/lib/elk.bundled.js', 'cytoscape-cose-bilkent', 'cytoscape-fcose', 'cytoscape', 'katex'];
```

```js
  resolve: {
    alias: [
      { find: /^@\//, replacement: src },
      ...leftOut.map((find) => ({ find: new RegExp(`^${find.replace(/[./]/g, '\\$&')}$`), replacement: unavailable })),
    ],
  },
```

Also change the comment in `web/src/components/controls/Markdown.vue:26` from `(lib/unavailable.js)` to `(stubs/mermaid-unavailable.js)`.

- [x] **Step 3: Write `web/src/api/client.js`** (the body of today's `api.js:1-25`, exported):

```js
// The server's API. Every call throws an Error carrying the API's message and hint.

async function fail(res) {
  const body = await res.json().catch(() => ({}));
  const info = body.error || {};
  const err = new Error(info.message || `HTTP ${res.status}`);
  err.hint = info.hint || '';
  err.code = info.code || '';
  err.status = res.status;
  return err;
}

export async function request(url) {
  let res;
  try {
    res = await fetch(url);
  } catch {
    const err = new Error('Cannot reach the server.');
    err.hint = 'Run diskette serve in the project folder.';
    throw err;
  }
  if (!res.ok) throw await fail(res);
  return res;
}

export const json = async (url) => (await request(url)).json();
```

- [x] **Step 4: Write the resource modules.** `web/src/api/meta.js`:

```js
import { json } from '@/api/client.js';

export const getMeta = () => json('/api/meta');
```

`web/src/api/tickets.js`:

```js
import { json } from '@/api/client.js';

export function listTickets(q, all) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (all) params.set('all', '1');
  const qs = params.toString();
  return json(`/api/tickets${qs ? `?${qs}` : ''}`);
}

export const getTicket = (code) => json(`/api/tickets/${encodeURIComponent(code)}`);
```

`web/src/api/files.js`:

```js
import { request } from '@/api/client.js';

// A project file as text. The path is relative to the project folder.
export async function getFile(path) {
  const url = '/files/' + path.split('/').map(encodeURIComponent).join('/');
  return (await request(url)).text();
}
```

`web/src/api/events.js`:

```js
// Opens the live event stream. EventSource reconnects on its own after an error.
export function openEvents(onEvent, onOpen, onError) {
  const es = new EventSource('/api/events');
  es.onopen = () => onOpen?.();
  es.onerror = (e) => onError?.(e);
  es.onmessage = (e) => {
    try {
      onEvent(JSON.parse(e.data));
    } catch {
      // a frame that is not JSON carries nothing to act on
    }
  };
  return es;
}
```

- [x] **Step 5: Repoint the importers and delete `api.js`.** `useLiveUpdates.js` imports `openEvents` from `'@/api/events.js'`; `useMeta.js` imports `getMeta` from `'@/api/meta.js'`; `useBoard.js` imports `listTickets` from `'@/api/tickets.js'` and calls `listTickets()` where it called `getTickets()`; `useTicket.js` imports `getTicket` from `'@/api/tickets.js'`; `CommandPalette.vue` imports `listTickets` from `'@/api/tickets.js'` and calls `listTickets(text)` where it called `getTickets(text)` (Task 7 moves this call into a composable); `DocSection.vue` imports `getFile` from `'@/api/files.js'` (Task 7 moves it too). Then `git -C /storage/development/lioneil/diskette rm web/src/api.js`.
- [x] **Step 6: Build** — `npm --prefix web run build` → exits 0.
- [x] **Step 7: Commit** — `git -C /storage/development/lioneil/diskette add -A web`, then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): split the API client by resource and add the @ alias"`.

### Task 3: One SFC per icon

**Files:**
- Create: `web/src/components/icons/Icon<Name>.vue` for each of the 33 keys in `web/src/components/icons/icons.js:3-33` and each of the 5 files in `web/src/assets/freehand/`
- Delete: `web/src/components/icons/Icon.vue`, `web/src/components/icons/icons.js`, `web/src/assets/freehand/`
- Modify: every SFC that uses `<Icon name=…>` or `:name=…`, and the data that names icons: `web/src/App.vue:116-138`, `web/src/components/shell/SettingsModal.vue:14-18`, `web/src/components/kanban/TypeGlyph.vue`, `web/src/components/controls/DocSection.vue:27`, `web/src/components/controls/CopyButton.vue:9`, `web/src/components/controls/Toaster.vue:11`, `web/src/components/sidebar/Sidebar.vue:9-25`

**Interfaces:**
- Produces: components named by PascalCase of the Lucide key with an `Icon` prefix: `search` → `IconSearch`, `square-terminal` → `IconSquareTerminal`, `x` → `IconX`, `check` → `IconCheck`, `chevron-down` → `IconChevronDown`, `chevrons-left-right` → `IconChevronsLeftRight`, `arrow-up-down` → `IconArrowUpDown`, `lightbulb` → `IconLightbulb`, `square-check` → `IconSquareCheck`, `bug` → `IconBug`, `zap` → `IconZap`, `timer` → `IconTimer`, `message-square` → `IconMessageSquare`, `file-text` → `IconFileText`, `notebook-pen` → `IconNotebookPen`, `list-ordered` → `IconListOrdered`, `copy` → `IconCopy`, `link` → `IconLink`, `external-link` → `IconExternalLink`, `info` → `IconInfo`, `user` → `IconUser`, `panel-left` → `IconPanelLeft`, `keyboard` → `IconKeyboard`, `settings` → `IconSettings`, `monitor` → `IconMonitor`, `sun` → `IconSun`, `moon` → `IconMoon`, `columns-3` → `IconColumns3`, `refresh-cw` → `IconRefreshCw`, `unplug` → `IconUnplug`, `bot-message-square` → `IconBotMessageSquare`; the freehand set as `IconFreehandBoard`, `IconFreehandSprints`, `IconFreehandReports`, `IconFreehandWiki`, `IconFreehandChat`.

- [x] **Step 1: Write each Lucide icon** from its markup in `icons.js`, which was copied verbatim from Lucide, in this exact shape (`IconSearch.vue` shown):

```vue
<!-- Lucide "search", https://lucide.dev/icons/search -->
<template>
  <svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="m21 21-4.34-4.34" />
    <circle cx="11" cy="11" r="8" />
  </svg>
</template>
```

The `class="i"` keeps Gesso's icon sizing; a class a caller passes (`s14`, `s16`) falls through to the `<svg>`.

- [x] **Step 2: Write each freehand icon** from its file in `web/src/assets/freehand/`, keeping the source comment and the paths verbatim, with `fill="currentColor"` added to every path and the `class` attributes kept (`IconFreehandBoard.vue` shape, paths shortened here only):

```vue
<!-- Streamline Freehand Duotone (free set), https://streamlinehq.com -->
<template>
  <svg class="dk-fi" viewBox="0 0 24 24" aria-hidden="true">
    <path class="ink" fill="currentColor" fill-rule="evenodd" d="…the original path data, unchanged…" />
    <path class="tint" fill="currentColor" d="…the original path data, unchanged…" />
  </svg>
</template>
```

Then in `web/src/styles/app.css`, change the rules at lines 61-65 so the `.dk-fi` box is the `<svg>` itself: `.dk-fi { display: inline-flex; width: 20px; height: 20px; flex-shrink: 0; margin: -2px 0; }`, drop `.dk-fi svg { … }`, keep `.dk-fi .ink`, `.dk-fi .tint` and the `aria-disabled` rule as they are.

- [x] **Step 3: Replace the uses.** Each `<Icon name="x" />` becomes `<IconX />` with the same classes and attributes, imported from `'@/components/icons/IconX.vue'`. Where data names an icon, the data holds the component: in `App.vue`'s commands, `icon: 'columns-3'` becomes `icon: IconColumns3` (and so on), and `CommandPalette.vue:178` renders `<component :is="c.icon" />`; `SettingsModal.vue`'s `themes` holds `IconMonitor`, `IconSun`, `IconMoon` and renders `<component :is="t.icon" class="s16" />`; `TypeGlyph.vue`'s `TYPE_ICON` map holds components with `IconSquareCheck` as the fallback; `DocSection.vue`'s `icon` computed returns `IconNotebookPen`, `IconListOrdered` or `IconFileText`; `CopyButton.vue`'s `icon` prop becomes `{ type: Object, default: () => IconCopy }` (an object is how Vue passes a component), and `ItemDetail.vue:185` passes `:icon="IconLink"`; `Toaster.vue` renders `<IconCheck v-if="t.kind === 'success'" /><IconInfo v-else />`; `Sidebar.vue` renders `<IconFreehandBoard />` in place of the `v-html` spans and its `later` list holds the four freehand components, rendered with `<component :is="l.glyph" />`.
- [x] **Step 4: Delete the old files** — `git -C /storage/development/lioneil/diskette rm web/src/components/icons/Icon.vue web/src/components/icons/icons.js`, then `git -C /storage/development/lioneil/diskette rm -r web/src/assets/freehand`.
- [x] **Step 5: Check no old use is left** — `grep -rn -e "<Icon " -e "icons.js" -e "freehand/" web/src` → no output.
- [x] **Step 6: Lint the icons** — `web/node_modules/.bin/eslint web/src/components/icons` → no `local/icon-shape` errors.
- [x] **Step 7: Build** — `npm --prefix web run build` → exits 0.
- [x] **Step 8: Commit** — `git -C /storage/development/lioneil/diskette add -A web`, then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): give every icon its own component"`.

### Task 4: Folders, pages, layout and router

**Files:**
- Move (all with `git mv`, under `web/src/components/`):
  - `kanban/KanbanBoard.vue`, `kanban/KanbanColumn.vue`, `kanban/KanbanCard.vue` → `board/`
  - `kanban/ItemDetail.vue`, `kanban/TicketMeta.vue`, `kanban/TypeGlyph.vue` → `ticket/`
  - `controls/Markdown.vue`, `controls/DocSection.vue`, `controls/OutlineRail.vue` → `document/`
  - `controls/CommandPalette.vue` → `command/CommandPalette.vue`; `shell/CommandCentre.vue` → `command/CommandPaletteTrigger.vue`
  - `shell/AppBar.vue`, `shell/OfflineBanner.vue` → `shells/`
  - `shell/SettingsModal.vue` → `settings/SettingsModal.vue`
  - `controls/ShortcutsModal.vue` → `shortcuts/ShortcutsModal.vue`
  - `board/SearchInput.vue` → `controls/SearchInput.vue`
- Create: `web/src/pages/board/[code].vue`, `web/src/layouts/default.vue`, `web/src/components/shells/Scrim.vue`, `web/src/components/animations/FadeTransition.vue`
- Modify: `web/src/router.js`, `web/src/App.vue`, and every import of a moved file

- [x] **Step 1: Move the files** with the `git mv` list above, one `git -C /storage/development/lioneil/diskette mv <from> <to>` per file.
- [x] **Step 2: Rewrite every relative import in `web/src` to `@/`** — every `'../…'` and every cross-folder `'./…'` becomes `'@/…'` with the path from `src/` (for example `import Avatar from '@/components/controls/Avatar.vue';`). An import of a file in the same folder may stay `./`. Then `grep -rn "from '\.\./" web/src` → no output.
- [x] **Step 3: Write `web/src/components/animations/FadeTransition.vue`**

```vue
<template>
  <Transition enter-active-class="dk-entering" leave-active-class="dk-leaving">
    <slot />
  </Transition>
</template>
```

Replace each `<Transition enter-active-class="dk-entering" leave-active-class="dk-leaving">` in `App.vue` and `DropMenu.vue:319` with `<FadeTransition>`.

- [x] **Step 4: Write `web/src/components/shells/Scrim.vue`** — the phone scrim from `App.vue:186-188`, as a component that renders the `div.dk-scrim` with `aria-hidden="true"` and emits `close` on click:

```vue
<script setup>
const emit = defineEmits(['close']);
</script>

<template>
  <div class="dk-scrim" aria-hidden="true" @click="emit('close')"></div>
</template>
```

- [x] **Step 5: Write `web/src/pages/board/[code].vue`** — the page for `/board/:code?`; today it only renders the board, which reads the route itself:

```vue
<script setup>
import KanbanBoard from '@/components/board/KanbanBoard.vue';
</script>

<template>
  <KanbanBoard />
</template>
```

- [x] **Step 6: Point the router at the page** — `web/src/router.js`:

```js
import { createRouter, createWebHistory } from 'vue-router';

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/board' },
    { path: '/board/:code?', component: () => import('@/pages/board/[code].vue') },
  ],
});
```

- [x] **Step 7: Move the frame into `web/src/layouts/default.vue`.** The layout's template is `App.vue:173-191` (the `div.dk-app` with the AppBar, the OfflineBanner transition, `div.dk-body` with the Sidebar transition, `<main id="main">`, the scrim and `#dk-overlays`), with `<router-view />` replaced by `<slot />` and the scrim `div` replaced by `<Scrim v-if="mobile && sideShown" @close="sideShown = false" />` inside `<FadeTransition>`. For this task the layout takes the state it needs from `App.vue` as props and emits (`overlay`, `code`, `mobile`, `sideShown`, `connected`, and the `toggle-side`, `palette`, `shortcuts`, `settings`, `navigate`, `close-sheet`, `retry` events), so `App.vue` keeps its script unchanged and renders `<DefaultLayout …><router-view /></DefaultLayout>` followed by its `<Teleport>` and `<Toaster />`. Task 5 removes these props when the state moves into composables.
- [x] **Step 8: Check the tree** — `web/node_modules/.bin/eslint web/src` → among its errors, `local/folder-structure` appears only for `src/lib/*.js`, which Phase 3, Task 8 removes. Other rules' errors are expected at this point.
- [x] **Step 9: Build** — `npm --prefix web run build` → exits 0.
- [x] **Step 10: Commit** — `git -C /storage/development/lioneil/diskette add -A web`, then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): move to pages, layouts and component folders by role"`.

### Task 5: Dialogs and the sidebar own their state

**Files:**
- Create: `web/src/composables/{useOverlay,useCommandPalette,useSettingsModal,useShortcutsModal,useMediaQuery,useSidebar,useCommands,usePlatform,useBootstrap,useDocumentTitle,useOpenTicket}.js`, `web/src/components/controls/Modal.vue`, `web/src/directives/autofocus.js`
- Modify: `web/src/App.vue`, `web/src/layouts/default.vue`, `web/src/main.js`, `web/src/composables/useShortcuts.js`, `web/src/components/shells/AppBar.vue`, `web/src/components/command/{CommandPalette,CommandPaletteTrigger}.vue`, `web/src/components/settings/SettingsModal.vue`, `web/src/components/shortcuts/ShortcutsModal.vue`, `web/src/components/sidebar/Sidebar.vue`, `web/src/components/controls/Kbd.vue`

**Interfaces:**
- Produces:
  - `useOverlay() -> { active: Ref<string|null>, isAnyOpen: ComputedRef<boolean>, open(name: string): void, close(options?: { restore?: boolean }): void }`
  - `useCommandPalette() -> { isOpen, query: Ref<string>, open(prefill?: string): void, close(): void, toggle(prefill?: string): void, openTicket(code: string): void }`
  - `useSettingsModal() -> { isOpen, open(): void, close(): void, toggle(): void }`
  - `useShortcutsModal() -> { isOpen, open(): void, close(): void }`
  - `useMediaQuery(query: string) -> Ref<boolean>`
  - `useSidebar() -> { shown: Ref<boolean>, isPhone: Ref<boolean>, toggle(): void, closeSheet(): void, closeOnEscape(): boolean }`
  - `useCommands() -> { commands: ComputedRef<{ label, icon, kbd?, run }[]> }`
  - `usePlatform() -> { isMac: boolean }`
  - `useDocumentTitle() -> void`, `useOpenTicket() -> { code: ComputedRef<string>, close(): void }`, `useBootstrap() -> void`
- Consumes (unchanged signatures): `useTheme() -> { theme, setTheme(name) }`, `useToast() -> { toast(message, kind?) }`, `useCopy() -> { copyTicketLink(code) }`, `useRecent() -> { remember(code) }`, `useMeta() -> { meta, loadMeta(fresh?) }`, `useLiveUpdates() -> { start(openCodeFn), retry, connected, refreshed, pulse }`, `useEscapeClose(close)`, `useFocusTrap(container, active)`.

The behavior to keep, from `App.vue:66-161`: one dialog at a time; the element focused before the first dialog opened gets focus back when the last one closes; a dialog opened from inside another (a palette command opening Settings) replaces it and keeps the original opener; opening a dialog closes the phone's sidebar sheet; Ctrl+K opens the palette empty, Ctrl+Shift+P opens it with `>`, and the same key while the palette is open closes it, or with a prefill replaces the query; Ctrl+, toggles Settings but does nothing over another dialog; `?` and `[` do nothing while any dialog is open; Escape closes the phone sheet when no dialog is open; opening a ticket from the palette closes the palette without restoring focus.

- [x] **Step 1: Write `useOverlay.js`**

```js
import { computed, nextTick, ref } from 'vue';

// Which dialog is open, one at a time. The element focused before the first dialog opened gets focus
// back when the dialog closes, so a dialog opened from inside another returns to the original opener.
const active = ref(null);
const isAnyOpen = computed(() => active.value !== null);
let opener = null;

function open(name) {
  if (!active.value) opener = document.activeElement;
  active.value = name;
}

function close({ restore = true } = {}) {
  active.value = null;
  if (!restore) return;
  nextTick(() => {
    if (opener?.isConnected && opener !== document.body) opener.focus();
  });
}

export function useOverlay() {
  return { active, isAnyOpen, open, close };
}
```

- [x] **Step 2: Write the three dialog composables.** `useCommandPalette.js`:

```js
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useOverlay } from '@/composables/useOverlay.js';

// The palette's open state and its query. Empty, it lists recent tickets; a leading > lists commands.
const query = ref('');

export function useCommandPalette() {
  const router = useRouter();
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const isOpen = computed(() => active.value === 'palette');

  function open(prefill = '') {
    query.value = prefill;
    openOverlay('palette');
  }

  const close = () => closeOverlay();

  // The keyboard's way in: the same key closes it, a prefilled key replaces the query, and over
  // another dialog it does nothing.
  function toggle(prefill = '') {
    if (isOpen.value) {
      if (prefill) query.value = prefill;
      else close();
    } else if (!active.value) open(prefill);
  }

  function openTicket(code) {
    closeOverlay({ restore: false });
    router.push(`/board/${encodeURIComponent(code)}`);
  }

  return { isOpen, query, open, close, toggle, openTicket };
}
```

`useSettingsModal.js`:

```js
import { computed } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

export function useSettingsModal() {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const isOpen = computed(() => active.value === 'settings');
  const open = () => openOverlay('settings');
  const close = () => closeOverlay();

  // The same key closes it again; over another dialog it does nothing.
  function toggle() {
    if (isOpen.value) close();
    else if (!active.value) open();
  }

  return { isOpen, open, close, toggle };
}
```

`useShortcutsModal.js`:

```js
import { computed } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

export function useShortcutsModal() {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const isOpen = computed(() => active.value === 'shortcuts');
  return { isOpen, open: () => openOverlay('shortcuts'), close: () => closeOverlay() };
}
```

- [x] **Step 3: Write `useMediaQuery.js` and `useSidebar.js`.**

```js
import { getCurrentScope, onScopeDispose, ref } from 'vue';

// Whether a media query matches, kept up to date while the calling scope lives.
export function useMediaQuery(query) {
  const list = window.matchMedia(query);
  const matches = ref(list.matches);
  const onChange = (e) => {
    matches.value = e.matches;
  };
  list.addEventListener('change', onChange);
  if (getCurrentScope()) onScopeDispose(() => list.removeEventListener('change', onChange));
  return matches;
}
```

```js
import { computed, effectScope, nextTick, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useOverlay } from '@/composables/useOverlay.js';

// Beside the board the sidebar is a column that can be hidden; on a phone it is a bottom sheet over a scrim.
const PHONE = '(max-width: 760px)';
let scope = null;
let isPhone = null;
const shown = ref(!window.matchMedia(PHONE).matches);

// The watchers are shared by every caller, so they run once, in a scope no component owns.
function wire(route) {
  scope = effectScope(true);
  scope.run(() => {
    isPhone = useMediaQuery(PHONE);
    const { isAnyOpen } = useOverlay();
    watch(isPhone, (phone) => {
      shown.value = !phone;
    });
    watch(isAnyOpen, (open) => {
      if (open && isPhone.value) shown.value = false;
    });
    // The open sheet takes focus and the board behind it is inert; closing hands focus back to the toggle,
    // unless something else (a dialog, the ticket panel) has already taken it.
    watch(shown, (open) => {
      if (!isPhone.value) return;
      nextTick(() => {
        if (open) {
          document.querySelector('.dk-side a, .dk-side button')?.focus();
          return;
        }
        const at = document.activeElement;
        if (at && at !== document.body && !at.closest('.dk-side')) return;
        document.querySelector('.dk-bar button[aria-label="Toggle sidebar"]')?.focus();
      });
    });
    watch(
      () => route.params.code,
      (code) => {
        if (code && isPhone.value) shown.value = false;
      },
    );
  });
}

export function useSidebar() {
  const route = useRoute();
  if (!scope) wire(route);
  const ticketOpen = computed(() => !!route.params.code);

  function toggle() {
    // On a phone with a ticket open the board and sidebar are both inert, so a sheet would be unreachable.
    if (isPhone.value && ticketOpen.value) return;
    shown.value = !shown.value;
  }

  function closeSheet() {
    if (isPhone.value) shown.value = false;
  }

  // Escape closes the phone's sheet; the ticket panel and the dialogs handle their own.
  function closeOnEscape() {
    if (!isPhone.value || !shown.value) return false;
    shown.value = false;
    return true;
  }

  return { shown, isPhone, toggle, closeSheet, closeOnEscape };
}
```

- [x] **Step 4: Write `usePlatform.js`** and remove `isMac` from `useShortcuts.js`:

```js
const platform = typeof navigator === 'undefined' ? '' : navigator.userAgentData?.platform || navigator.platform || '';
const isMac = /Mac|iPhone|iPad/.test(platform);

export function usePlatform() {
  return { isMac };
}
```

`Kbd.vue` and `CommandPaletteTrigger.vue` read `const { isMac } = usePlatform();`.

- [x] **Step 5: Write `useCommands.js`** — the `commands` computed from `App.vue:114-141`, moved verbatim, with `show('settings')` as `useSettingsModal().open()`, `show('shortcuts')` as `useShortcutsModal().open()`, `hide()` as `useOverlay().close()`, `hide(false)` as `useOverlay().close({ restore: false })`, `toggleSide` as `useSidebar().toggle`, `code` as `useOpenTicket().code`, and the icon names as the icon components from Task 3. `then(fn)` and `pickTheme(name, said)` stay as private functions inside `useCommands`. Returns `{ commands }`.
- [x] **Step 6: Rewrite `useShortcuts.js`** so it takes no arguments and calls the composables itself: `palette('')` → `useCommandPalette().toggle('')`, `palette('>')` → `toggle('>')`, `settings()` → `useSettingsModal().toggle()`, `shortcuts()` → `useShortcutsModal().open()`, `side()` → `useSidebar().toggle()`, `escape()` → `useSidebar().closeOnEscape()`, `overlay()` → `useOverlay().isAnyOpen.value`. The key handling stays verbatim, and the file exports only `useShortcuts`.
- [x] **Step 7: Write `useDocumentTitle.js`, `useOpenTicket.js` and `useBootstrap.js`.**

```js
import { watch } from 'vue';
import { useMeta } from '@/composables/useMeta.js';

export function useDocumentTitle() {
  const { meta } = useMeta();
  watch(
    meta,
    (m) => {
      if (m) document.title = `${m.name} board`;
    },
    { immediate: true },
  );
}
```

```js
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRecent } from '@/composables/useRecent.js';

// The route names the open ticket; opening one adds it to the recently opened list.
export function useOpenTicket() {
  const route = useRoute();
  const router = useRouter();
  const { remember } = useRecent();
  const code = computed(() => route.params.code || '');
  watch(
    code,
    (c) => {
      if (c) remember(c);
    },
    { immediate: true },
  );
  const close = () => router.push('/board');
  return { code, close };
}
```

```js
import { onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useDocumentTitle } from '@/composables/useDocumentTitle.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { useShortcuts } from '@/composables/useShortcuts.js';

// What the app does once at start: load the project, follow its changes, bind the keys, title the page.
export function useBootstrap() {
  const route = useRoute();
  const { loadMeta } = useMeta();
  const { start } = useLiveUpdates();
  useDocumentTitle();
  useShortcuts();
  onMounted(() => {
    loadMeta().catch(() => {});
    start(() => route.params.code || '');
  });
}
```

The `remember` watch in `useOpenTicket` runs where the page calls it: `pages/board/[code].vue` adds `useOpenTicket();` to its script.

- [x] **Step 8: Write `directives/autofocus.js`** and register it in `main.js` as `.directive('autofocus', autofocus)`:

```js
// Focuses the element when it mounts, unless the bound value is false. An input also moves its caret
// to the end of its text.
const focus = (el) => {
  el.focus();
  if (typeof el.setSelectionRange === 'function') el.setSelectionRange(el.value.length, el.value.length);
};

export default {
  mounted(el, { value }) {
    if (value !== false) focus(el);
  },
};
```

- [x] **Step 9: Write `controls/Modal.vue`** — the dialog chrome the three dialogs repeat today (`SettingsModal.vue:28-37`, `ShortcutsModal.vue:18-26`, `CommandPalette.vue:138-162`):

```vue
<script setup>
import { useId, useTemplateRef } from 'vue';
import IconX from '@/components/icons/IconX.vue';
import { useEscapeClose } from '@/composables/useEscapeClose.js';
import { useFocusTrap } from '@/composables/useFocusTrap.js';

// A modal dialog over a backdrop: Escape, a press on the backdrop and the close button all emit close,
// and Tab stays inside. A title labels it; without one, label does. The head slot replaces the title row.
const props = defineProps({
  title: { type: String, default: '' },
  label: { type: String, default: '' },
  // Extra classes for the backdrop (dk-settings) and the dialog (flush, palette).
  backdropClass: { type: [String, Array], default: '' },
  dialogClass: { type: [String, Array], default: '' },
  // Focus the close button when the dialog opens, for a dialog with nothing else to focus.
  autofocusClose: { type: Boolean, default: false },
});
const emit = defineEmits(['close']);
const dialog = useTemplateRef('dialog');
const titleId = useId();

useEscapeClose(() => emit('close'));
useFocusTrap(dialog, () => true);
</script>

<template>
  <div :class="['backdrop', backdropClass]" @mousedown.self="emit('close')">
    <div
      ref="dialog"
      :class="['dialog', dialogClass]"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="props.title ? titleId : undefined"
      :aria-label="props.title ? undefined : props.label"
    >
      <div class="dialog-head">
        <slot name="head">
          <h2 :id="titleId" class="dialog-title">{{ title }}</h2>
        </slot>
        <button
          v-autofocus="autofocusClose"
          class="btn ghost icon-only sm"
          type="button"
          aria-label="Close"
          @click="emit('close')"
        >
          <IconX />
        </button>
      </div>
      <slot />
      <div v-if="$slots.foot" class="dialog-foot"><slot name="foot" /></div>
    </div>
  </div>
</template>
```

`useId()` is Vue 3.5's built-in id helper, so the title id is a composable call that `local/no-littering` accepts.

- [x] **Step 10: Each dialog renders itself from its own state.** `SettingsModal.vue`, `ShortcutsModal.vue` and `CommandPalette.vue` each wrap their markup in `<Teleport to="body"><FadeTransition><Modal v-if="isOpen" … @close="close">…</Modal></FadeTransition></Teleport>`, read `isOpen` and `close` from their composable, drop their own `useEscapeClose`, `useFocusTrap`, backdrop and close button, and put `v-autofocus` on what they focused in `onMounted`: Settings on the theme button with `aria-pressed="true"` (`v-autofocus="theme === t.key"`), Shortcuts on the Modal's close button (it passes `autofocus-close`), the palette on its input. The palette's `v-model:query` becomes `useCommandPalette().query`, its `commands` prop becomes `useCommands().commands`, and its `@open` becomes `openTicket`. `ShortcutsModal`'s body `<div class="dialog-body">` and Settings' body stay inside the default slot.
- [x] **Step 11: `App.vue` becomes the bootstrap and the overlays**

```vue
<script setup>
import DefaultLayout from '@/layouts/default.vue';
import CommandPalette from '@/components/command/CommandPalette.vue';
import SettingsModal from '@/components/settings/SettingsModal.vue';
import ShortcutsModal from '@/components/shortcuts/ShortcutsModal.vue';
import Toaster from '@/components/controls/Toaster.vue';
import { useBootstrap } from '@/composables/useBootstrap.js';

useBootstrap();
</script>

<template>
  <DefaultLayout>
    <router-view />
  </DefaultLayout>
  <CommandPalette />
  <SettingsModal />
  <ShortcutsModal />
  <Toaster />
</template>
```

- [x] **Step 12: The layout and the chrome read the composables.** `layouts/default.vue` drops the props and emits added when the frame first moved into it, and reads `useOverlay().isAnyOpen` (for `:inert` on `.dk-app`), `useSidebar()` (`shown`, `isPhone`, `closeSheet`), `useLiveUpdates()` (`connected`, `retry`), and the open ticket's code as `const ticketOpen = computed(() => !!route.params.code);` with `const route = useRoute();` (for the `:inert` on `<main>` and the Sidebar). `AppBar.vue` drops its props and emits and calls `useSidebar()` (`shown`, `toggle`), `useShortcutsModal().open` and `useSettingsModal().open`. `CommandPaletteTrigger.vue` calls `useCommandPalette().open` (`@click="open()"`). `Sidebar.vue` calls `useSettingsModal().open` for the identity button and `useSidebar().closeSheet` where it emitted `navigate`.
- [x] **Step 13: Check the old wiring is gone** — `grep -n -e "overlay" -e "show(" -e "toggleSide" web/src/App.vue` → no output.
- [x] **Step 14: Build** — `npm --prefix web run build` → exits 0.
- [x] **Step 15: Smoke test the dialogs** — `npm --prefix web run build`, then `go build -o /tmp/claude-1000/-storage-development-lioneil-diskette/1d69683f-7e25-4b47-83f6-274f8752c09c/scratchpad/diskette-after ./cmd/diskette`, then serve it in the background from the repo root with `--port 7702`, and in the browser at http://127.0.0.1:7702/board check: Ctrl+K opens the palette and Escape closes it with focus back on the page; Ctrl+Shift+P opens it in command mode; "Open settings" from the palette shows Settings and closing it returns focus to where it was before the palette; Ctrl+, opens and closes Settings; `?` opens the shortcuts; `[` hides and shows the sidebar; at 390×844 the sidebar is a sheet that opening the palette closes. Stop the server.
- [x] **Step 16: Commit** — `git -C /storage/development/lioneil/diskette add -A web`, then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): let each dialog and the sidebar own their state"`.

### Task 6: Extract the board and drawer behavior

**Files:**
- Create: `web/src/composables/{useBoardScroll,useResizablePanel,useLivePulse,useColumnNavigation,useCommentThreads,useBoardFilters}.js`
- Modify: `web/src/components/board/{KanbanBoard,KanbanCard,BoardToolbar,FilterPopover,SortControl}.vue`, `web/src/components/ticket/{ItemDetail,TicketComments}.vue`, `web/src/components/shells/AppBar.vue`, `web/src/components/sidebar/Sidebar.vue`

**Interfaces:**
- Produces:
  - `useBoardScroll(board: Ref<HTMLElement|null>) -> { onKeydown(e: KeyboardEvent): void }` — the wheel glide is attached and removed inside (today `KanbanBoard.vue:42-108`), and focus returns to the card that opened a closed ticket (`KanbanBoard.vue:23-34`).
  - `useResizablePanel(panel: Ref<HTMLElement|null>, options: { storageKey: string, min: number, initial: number, gap: number }) -> { width, max, min, initial, dragging, onDown, onMove, onUp, onResizeKey, setWidth(w: number, save: boolean) }` — today `ItemDetail.vue:58-123`; `storageKey` is `'diskette.drawer.width'`, `min` 360, `initial` 480, `gap` 160 (the viewport width minus 160 is the maximum).
  - `useLivePulse() -> { ringing: Ref<boolean> }` — today `AppBar.vue:14-23`.
  - `useColumnNavigation() -> { columns, total, countOf(name: string): number, isolated(name: string): boolean, goTo(name: string): Promise<void> }` — today `Sidebar.vue:28-40`; `goTo` also calls `useSidebar().closeSheet()`.
  - `useCommentThreads(comments: () => object[]) -> { threads: ComputedRef<{ comment, replies }[]> }` — today `TicketComments.vue:14-27`.
  - `useBoardFilters() -> { menus, anyMenuFilter, filtering, count, clear(), nextValues(current: string[], value: string): string[], sortItems, sortLabel, pickSort(key: string): void }` — today `BoardToolbar.vue:15-72`, `FilterPopover.vue:16-30` and `SortControl.vue:7-23`.

- [x] **Step 1: Move each function verbatim** into the composable named in the interface, keeping its comments (in US spelling), and make the component call the composable. A function that reads a template ref takes the ref as an argument, created in the component with `useTemplateRef('name')`. Listeners added in `onMounted` move into the composable with their `onMounted` and `onBeforeUnmount` pairs. `ItemDetail.vue`'s Escape handler (`ItemDetail.vue:127-132`) and its close-button focus on mount (`ItemDetail.vue:136-145`) and on code change (`ItemDetail.vue:42-51`) become `useTicketPanel(props, emit, { closeBtn, bodyEl })` in `web/src/composables/useTicketPanel.js`, which also holds the `refreshed` watch (`ItemDetail.vue:55-56`), the `shown`, `root` and `docs` computeds (`ItemDetail.vue:33-40`) and `copyLink`, and returns `{ ticket: shown, notFound, error, root, docs, copyLink, copyPath }`. `KanbanBoard.vue`'s `close` (`KanbanBoard.vue:36`) is replaced by `useOpenTicket().close` (`useOpenTicket() -> { code, close() }`, where `close()` is `router.push('/board')`), and its `filtering` computed (`KanbanBoard.vue:38-40`) by `useBoardFilters().filtering`, a computed that is true when the search text is not blank or any menu filter has a value.
- [x] **Step 2: `FilterPopover.vue` keeps its `v-model`** and emits the next list from `useBoardFilters().nextValues(current, value)`, which returns `current` without `value` when it holds it and with `value` appended otherwise: the template reads `@pick="emit('update:modelValue', nextValues(modelValue, $event))"`.
- [x] **Step 3: KanbanCard's `count`** (`KanbanCard.vue:13`) moves into `useFormat` in Task 8; for now import it from a new `web/src/composables/useFormat.js` that returns `{ count }`, which Task 8 extends.
- [x] **Step 4: Lint the touched files** — `web/node_modules/.bin/eslint web/src/components/board web/src/components/ticket web/src/components/shells web/src/components/sidebar` → no `local/no-littering` errors in these folders.
- [x] **Step 5: Build** — `npm --prefix web run build` → exits 0.
- [x] **Step 6: Commit** — `git -C /storage/development/lioneil/diskette add -A web`, then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): move board and drawer behavior into composables"`.

### Task 7: Extract the controls and document behavior

**Files:**
- Create: `web/src/composables/{useDropMenu,useMarkdown,useOutline,useListNavigation,useSearchShortcut,useTicketSearch,useDocumentFile,useCopyFeedback}.js`
- Modify: `web/src/components/controls/{DropMenu,SearchInput,CopyButton}.vue`, `web/src/components/document/{Markdown,OutlineRail,DocSection}.vue`, `web/src/components/command/CommandPalette.vue`

**Interfaces:**
- Produces:
  - `useDropMenu(props, emit, panel: Ref<HTMLElement|null>) -> { open, pos, toggle(e: Event): void, pick(i: number): void, keydown(e: KeyboardEvent): void }` — today `DropMenu.vue:16-93`.
  - `useMarkdown(props: { source, path, root }, host: Ref<HTMLElement|null>) -> { onClick(e: MouseEvent): void }` — today `Markdown.vue:21-165`, with `lib/links.js`'s `resolveLink` and its helpers as private functions in the same file.
  - `useOutline(scroller: () => HTMLElement|null) -> { headings, groups, active, LEAST: number, go(n: number): void }` — today `OutlineRail.vue:11-86`.
  - `useListNavigation(items: ComputedRef<any[]>, run: (item) => void) -> { selected: Ref<number>, select(i: number): void, move(by: number): void, runSelected(): void, onKeydown(e: KeyboardEvent): void }` — today `CommandPalette.vue:103-127`; `select(i)` replaces the template's `selected = i`.
  - `useTicketSearch(term: ComputedRef<string>, commandMode: ComputedRef<boolean>) -> { items, group, searched, parts(text: string, q: string) }` — today `CommandPalette.vue:21-101`; it calls `listTickets` from `@/api/tickets.js` and the `debounce` from `lib/live.js` moves in as a private function.
  - `useDocumentFile(doc: () => object, el: Ref<HTMLDetailsElement|null>, target: () => boolean) -> { text, failure, loading, fileName, kind, icon, fileUrl, onToggle(): Promise<void> }` — today `DocSection.vue:18-52`; it calls `getFile` from `@/api/files.js`.
  - `useSearchShortcut(input: Ref<HTMLInputElement|null>) -> void` — today `SearchInput.vue:8-18`.
  - `useCopyFeedback(copy: () => Promise<boolean>) -> { done: Ref<boolean>, onClick(): Promise<void> }` — today `CopyButton.vue:12-22`.

- [x] **Step 1: Move each function verbatim** into the composable named in the interface, keeping its comments (in US spelling), and make the component call the composable. A function that reads a template ref takes the ref as an argument, created in the component with `useTemplateRef('name')`. Listeners added in `onMounted` move into the composable with their `onMounted` and `onBeforeUnmount` pairs. `DocSection.vue`'s `:copy="() => copyPath(doc.path)"` and `ItemDetail.vue`'s `:copy="() => copyPath(shown.path)"` are template functions, which `local/no-littering` reports: give `CopyButton` a `text` prop (a string) as an alternative to `copy`, and have `useCopyFeedback` call `useCopy().copyPath(text)` when `text` is set. The two callers pass `:text="doc.path"` and `:text="shown.path"`.
- [x] **Step 2: Markdown keeps its `v-html`-free host.** `Markdown.vue` renders into `host` with `replaceChildren`, which `vue/no-v-html` does not report; it needs no disable comment. Confirm with `grep -rn "eslint-disable" web/src` → no output.
- [x] **Step 3: The palette's search field becomes a control.** `CommandPalette.vue` renders its `<input>` through `controls/SearchInput.vue`: add props `placeholder` (default `'Filter by code or title'`), `label` (default the same) and `shortcut` (Boolean, default `true`, binds `/` through `useSearchShortcut` only when true), and forward `$attrs` to the `<input>` with `defineOptions({ inheritAttrs: false })` and `v-bind="$attrs"` on it, so the palette can pass `role="combobox"`, `aria-*`, `v-autofocus` and `@keydown`. The palette passes `:shortcut="false"` and keeps its own icon markup through a `prefix` slot on `SearchInput`.
- [x] **Step 4: Lint the touched files** — `web/node_modules/.bin/eslint web/src/components/controls web/src/components/document web/src/components/command` → no `local/no-littering` or `no-restricted-imports` errors.
- [x] **Step 5: Build** — `npm --prefix web run build` → exits 0.
- [x] **Step 6: Commit** — `git -C /storage/development/lioneil/diskette add -A web`, then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): move control and document behavior into composables"`.

### Task 8: Fold `lib/` into composables and add `Button`

**Files:**
- Delete: `web/src/lib/`
- Create: `web/src/composables/useLabels.js`, `web/src/components/controls/Button.vue`
- Modify: `web/src/composables/{useBoardView,useLiveUpdates,useBoard,useFormat}.js`, and every SFC that imports from `lib/` or renders a raw `<button>` outside `controls/`

**Interfaces:**
- Produces: `useBoard() -> { columns, tickets, error, load, columnDot(name), columnTitle(name) }`; `useLabels() -> { labelClass(name) }`; `useFormat() -> { formatDay(iso), formatDate(iso), relativeTime(iso, now?), cap(s), count(n, noun) }`; `useBoardView() -> { text, filters, sort, viewColumns, collapsed, toggleColumn, isolated, isolateColumn, DEFAULT_FILTERS, NONE, PRIORITY_RANK, SORT_FIELDS }`.

- [x] **Step 1: Fold each `lib/` file into its composable as private functions:** `lib/boardView.js` into `useBoardView.js` (its constants that `BoardToolbar` and `useBoardFilters` read are returned from `useBoardView()`); `lib/live.js` into `useLiveUpdates.js` (`dispatch`, and `debounce`, which `useTicketSearch.js` also needs: copy the six-line `debounce` into that file as its own private function, since a composable file exports only its composable); `lib/links.js` into `useMarkdown.js` (done in Task 7; delete the file now); `lib/columns.js` into `useBoard.js`, returned as `columnDot` and `columnTitle`; `lib/labels.js` into a new `useLabels.js`; `lib/dates.js` and `lib/text.js` into `useFormat.js` beside `count`. Every SFC that imported a function from `lib/` gets it from the composable's return. Then `git -C /storage/development/lioneil/diskette rm -r web/src/lib`.
- [x] **Step 2: Write `controls/Button.vue`** over Gesso's button classes:

```vue
<script setup>
// A Gesso button. variant ghost, outline, depressed, link or primary; bare drops the button classes for
// rows and menu items that style themselves. to renders a router link and href an anchor.
const props = defineProps({
  variant: { type: String, default: 'ghost' },
  size: { type: String, default: 'sm' },
  iconOnly: { type: Boolean, default: false },
  to: { type: [String, Object], default: null },
  href: { type: String, default: null },
});
</script>

<template>
  <component
    :is="props.to ? 'router-link' : props.href ? 'a' : 'button'"
    :class="variant === 'bare' ? null : ['btn', variant, size, { 'icon-only': iconOnly }]"
    :to="props.to ?? undefined"
    :href="props.href ?? undefined"
    :type="props.to || props.href ? undefined : 'button'"
  >
    <slot />
  </component>
</template>
```

- [x] **Step 3: Replace every raw `<button>` outside `controls/`** with `<Button>`: `class="btn ghost icon-only sm"` becomes `<Button icon-only>`, `class="btn depressed sm"` becomes `<Button variant="depressed">`, `class="btn outline xs"` becomes `<Button variant="outline" size="xs">`, `class="btn ghost sm dk-clear"` becomes `<Button class="dk-clear">`, and a button with no `btn` class (palette rows, outline headings, the sidebar's identity row, the card) becomes `<Button variant="bare" class="…the same classes…">`. Every other attribute, `ref` and listener stays on the `<Button>`. A `ref` that code focuses (`closeBtn`) reads `ref.value.$el` where it read `ref.value`.
- [x] **Step 4: Check** — `web/node_modules/.bin/eslint web/src` → no `vue/no-restricted-html-elements`, `local/folder-structure` or `local/composable-shape` errors.
- [x] **Step 5: Build** — `npm --prefix web run build` → exits 0.
- [x] **Step 6: Commit** — `git -C /storage/development/lioneil/diskette add -A web`, then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): fold lib into composables and add a Button control"`.

### Task 9: Scoped styles, US spelling and formatting

**Files:**
- Modify: `web/src/styles/app.css` and the `<style scoped>` block of every SFC whose `dk-*` rules it holds; every file Prettier and cspell report

- [x] **Step 1: Move each `app.css` rule** into the `<style scoped>` block of the component that renders the class, keeping the rule's text. A rule for markup the component does not render itself uses `:deep()` (Markdown's `v-html`-free output under `.dk-md`, Gesso classes on child components) or `:slotted()` (slot content). A rule that must stay global stays in `app.css` with a comment above it saying why: `body`, `html`, the `.dk-resizing` class set on `<body>`, `@media` rules that span several components, and the Teleported `.dk-menu` and dialog rules when the component cannot reach them with `:deep()`.
- [x] **Step 2: Fix the spelling** — `npm --prefix web run lint:spelling` → fix each report: British spellings to US (`colour` → `color` in `SettingsModal.vue`'s copy, `normalise` → `normalize`, `sanitised` → `sanitized`, `neighbouring` → `neighboring`), and add real names to `web/cspell.json`'s `words`. Run until it exits 0.
- [x] **Step 3: Format** — `npm --prefix web run format` → exits 0.
- [x] **Step 4: Lint everything** — `npm --prefix web run lint` → exits 0. Fix what remains by moving logic into composables; no rule is switched off.
- [x] **Step 5: Rule specs** — `npm --prefix web run lint:rules` → passes.
- [x] **Step 6: Build** — `npm --prefix web run build` → exits 0.
- [x] **Step 7: Commit** — `git -C /storage/development/lioneil/diskette add -A web`, then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): scope component styles, use US spelling and format with semicolons"`.

### Testing

- [x] **Unit** · `npm --prefix web run lint:rules` → passes.
- [x] **Feature** · `npm --prefix web run lint` → exits 0; `npm --prefix web run build` → exits 0; `go build ./cmd/diskette` → exits 0.
- [x] **Verification** · Spec VP-3 and VP-4: tree matches the target (`find web/src -type d` lists only `api`, `pages/board`, `layouts`, `components/{animations,shells,command,controls,document,icons,board,ticket,settings,shortcuts,sidebar}`, `composables`, `directives`, `styles`); `grep -rn "eslint-disable" web/src` → no output; every rule left in `app.css` has a comment.

##### Manual *(covers VP-5)*
1. Build the after binary: `npm --prefix web run build`, then `go build -o /tmp/claude-1000/-storage-development-lioneil-diskette/1d69683f-7e25-4b47-83f6-274f8752c09c/scratchpad/diskette-after ./cmd/diskette`.
2. From the repo root, start `/tmp/claude-1000/-storage-development-lioneil-diskette/1d69683f-7e25-4b47-83f6-274f8752c09c/scratchpad/diskette-before serve --port 7701` and `/tmp/claude-1000/-storage-development-lioneil-diskette/1d69683f-7e25-4b47-83f6-274f8752c09c/scratchpad/diskette-after serve --port 7702` in the background.
3. At 1440×900, open http://127.0.0.1:7702/board. Expect the same board as http://127.0.0.1:7701/board: the toolbar, five lanes, card glyphs, label tints, the sidebar with Board and Columns counts and the Later items with their duotone glyphs.
4. Press Ctrl+K. Expect the palette with "Recently opened"; type `0027`, expect DEV-0027 listed with its code marked; press Enter, expect the drawer for DEV-0027 and the palette closed.
5. In the drawer, expect the type glyph, code, copy buttons, title, meta, the body, Documents with Spec first then Plan, and Comments. Open the Spec, expect the Markdown rendered and the outline rail at the left edge; hover the rail, expect the headings grouped by file.
6. Drag the drawer's left edge to widen it; reload; expect the width kept. Focus the edge and press Left arrow, expect it to widen by 24px.
7. Press Escape. Expect the drawer closed and focus on the DEV-0027 card.
8. Press Ctrl+Shift+P. Expect the palette in command mode with seven commands. Choose "Open settings". Expect Settings with the current theme button focused. Choose Dark, expect the dark theme; choose System. Press Escape, expect focus back where it was before the palette opened.
9. Press Ctrl+,, expect Settings; press Ctrl+, again, expect it closed.
10. Press `?`, expect the shortcuts dialog with nine rows and focus on its close button; press Escape.
11. Press `[`, expect the sidebar hidden; press `[`, expect it shown.
12. Press `/`, expect focus in the filter field; type `refactor`, expect only matching cards and "1 of N tickets"; clear the text. Open Type, choose task, expect only task cards and a badge on Type; choose Clear, expect every card back.
13. Open the sort menu, choose Priority, expect the cards reordered; reload, expect Priority kept; set Manual order again.
14. Collapse the backlog lane from its header, expect it collapsed; click "In progress" in the sidebar, expect every other lane collapsed; click it again, expect all lanes open.
15. Stop the 7702 server; expect the Offline pill and the banner within a few seconds. Start it again, press "Retry now", expect the banner gone and Live shown.
16. Resize to 390×844. Expect the sidebar hidden; press the toggle in the app bar, expect the sidebar as a bottom sheet over a scrim with focus inside; tap the scrim, expect it closed and focus on the toggle. Open the sheet, press Ctrl+K, expect the sheet closed and the palette open.
17. Compare the after screenshots of the board, DEV-0027's drawer, the palette, command mode, Settings and the shortcuts dialog at both sizes with `/tmp/claude-1000/-storage-development-lioneil-diskette/1d69683f-7e25-4b47-83f6-274f8752c09c/scratchpad/before/`. Expect no visible difference except the word "color" in Settings.
18. Cleanup: stop both servers.

---

## Phase 4: Verification and publishing

### Task 1: Rehearse the guide cold

**Files:**
- Modify: `/storage/development/lioneil/coding.wiki/*.md` where the rehearsal finds a gap

- [x] **Step 1: Check the links** — for every `[[Page Name]]` in the wiki, a file named `Page-Name.md` exists: `grep -rhoe "\[\[[^]]*\]\]" /storage/development/lioneil/coding.wiki` lists them; compare by hand with the file list from `ls /storage/development/lioneil/coding.wiki`.
- [x] **Step 2: Rehearse the Formatting and Linting page** *(Rehearsed twice on 2026-10-29: the first run caught the planted line and found 7 gaps; after the fixes the second run caught it again, adopted the fresh template to a clean `npm run lint` and a passing build, specs 60/60, and its 6 remaining polish gaps were fixed in the page.)* with a fresh subagent given only that page's text and a scratch folder `/tmp/claude-1000/-storage-development-lioneil-diskette/1d69683f-7e25-4b47-83f6-274f8752c09c/scratchpad/rehearsal/`: it runs `npm create vite@latest app -- --template vue`, follows the page to install and copy the configs, adds `src/components/demo/Demo.vue` with `function toggle() {}` in `<script setup>`, runs `npm run lint`, and reports whether `local/no-littering` named that line. Every step it could not follow from the page alone is fixed in the page, and the rehearsal runs again from the top until it passes.
- [x] **Step 3: Rehearse the rule pages** with a fresh subagent given the wiki and the refactored `web/src`: for each rule on each page, it confirms the "Enforced by" names a rule that exists in `web/eslint.config.js`, Prettier, Stylelint or cspell, or says review, and that the Good example passes `web/node_modules/.bin/eslint <file>` when dropped into `web/src` at the path the rule implies. Fix what it finds.
- [x] **Step 4: Add real examples** from this refactor where they teach more than the generic ones: `App.vue` before (the 226-line version at `git -C /storage/development/lioneil/diskette show main:web/src/App.vue`) and after; `SettingsModal.vue` before and after with `useSettingsModal.js`; `lib/boardView.js` folded into `useBoardView.js`. Keep each snippet under 40 lines.
- [x] **Step 5: Spell check** — `npx --yes cspell@10.4.0 --no-progress --config /storage/development/lioneil/coding.wiki/cspell.json --root /storage/development/lioneil/coding.wiki "**/*.md"` → exits 0.
- [x] **Step 6: Commit** — `git -C /storage/development/lioneil/coding.wiki add -A`, then `git -C /storage/development/lioneil/coding.wiki commit -m "docs: add examples from the diskette refactor"`.

### Task 2: Publish the wiki

**Files:** none in the repo.

- [x] **Step 1: Ask the owner to confirm** creating the private repository `codrasil/coding`. Stop until they confirm. *(The owner created it, private, on 2026-10-29.)*
- [x] **Step 2: Create it** — `gh repo create codrasil/coding --private --description "Coding style guides for codrasil projects"` → prints the URL. *(Done by the owner; the wiki was then enabled with `gh repo edit codrasil/coding --enable-wiki`.)*
- [x] **Step 3: Convert to plain repository files.** A wiki on a private repository needs a paid plan, so the owner chose plain files: `[[Page Name]]` links became relative `[Page Name](Page-Name.md)` links, `Home.md` became `README.md`, and `_Sidebar.md` and `_Footer.md` were folded into the README (commit `d6def1c` in the guide's repo). The wiki setting was turned back off.
- [x] **Step 4: Push** — `git -C /storage/development/lioneil/coding.wiki remote add origin git@github.com:codrasil/coding.git`, then `git -C /storage/development/lioneil/coding.wiki push -u origin main`.
- [x] **Step 5: Check** — `gh repo view codrasil/coding --json visibility,defaultBranchRef` reports `PRIVATE` and `main`; `gh api repos/codrasil/coding/contents --jq ".[].name"` lists `README.md` and the 11 pages.

### Testing

- [x] **Unit** · N/A — no code in this phase.
- [x] **Feature** · The rehearsal in Task 1, Step 2 passes from the top.
- [x] **Verification** · Spec VP-1 (Task 1, Steps 1 and 5), VP-2 (Task 1, Step 2), VP-6 (Task 2, Step 5).

##### Manual *(covers VP-6)*
1. Open https://github.com/codrasil/coding.
2. Expect the README to render as the guide's home page, listing Principles, Project Structure, Components, Composables, Directives and Renderless Components, Pages, Layouts and Routing, API Layer, Styling, Icons, Formatting and Linting, Vue Style Guide Overrides.
3. Open Principles, choose the Project Structure link, expect the Project Structure page.

---

## User Testing Guide

*Rehearsed 2026-10-29: driven end to end, 3 steps corrected (Setup 2, Walkthrough 4, Walkthrough 8 and 9). Walkthrough 10 rewritten after the guide was published as repository files.*
*Needs you: Setup step 2 (stop the `diskette serve` you already have running).*

### Setup
1. Already done: the branch `refactor/web-style-guide` is checked out in `/storage/development/lioneil/diskette`, and `make build` has produced `/storage/development/lioneil/diskette/diskette` with the refactored board.
2. Stop any `diskette serve` you already have running (a server from an older build was holding port 7700 during the rehearsal): press Ctrl+C in its terminal. Then, in a terminal in `/storage/development/lioneil/diskette`, run `./diskette serve` and leave it running.

### Walkthrough *(covers VP-3, VP-4, VP-5)*
1. Open http://127.0.0.1:7700/board. Expect the board as you know it.
2. Press Ctrl+K, type `0027`, press Enter. Expect this ticket's drawer with its Spec and Plan under Documents.
3. Press Escape. Expect the drawer closed and the DEV-0027 card focused.
4. Press Ctrl+Shift+P, type `dark`, press Enter on "Theme: dark". Expect the dark theme and a short "Dark theme" toast at the bottom. Then press Ctrl+, and choose System.
5. Press `?`. Expect the shortcuts list. Press Escape.
6. Press `[` twice. Expect the sidebar to hide, then show.
7. Narrow the window below 760px (or open the browser's device toolbar at 390px wide). Expect the sidebar hidden and the app bar's toggle opening it as a bottom sheet.
8. In a second terminal, run `npm --prefix /storage/development/lioneil/diskette/web run lint`. Expect it to exit 0, with ESLint, Prettier, Stylelint and cspell all clean.
9. Open `/storage/development/lioneil/diskette/web/src/App.vue`. Expect a script with imports and one `useBootstrap()` call, and a template with the layout and four overlays.
10. Open https://github.com/codrasil/coding. Expect the README to render as the guide's home page with links to its eleven pages, and the links to open those pages.

### Cleanup
1. Stop `./diskette serve` with Ctrl+C.
