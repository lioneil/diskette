<div align="center">

# Vue Coding Style Guide

How Codrasil writes Vue 3 and Vite apps: components that only wire, behavior in composables, folders by role, and a linter that checks all of it.

[![Vue 3](https://img.shields.io/badge/Vue-3-42b883?logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![ESLint](https://img.shields.io/badge/ESLint-flat_config-4b32c3?logo=eslint&logoColor=white)](https://eslint.org/)
[![Prettier](https://img.shields.io/badge/Prettier-semicolons-f7b93e?logo=prettier&logoColor=black)](https://prettier.io/)
[![Spelling](https://img.shields.io/badge/spelling-en--US-0a7ea4)](https://cspell.org/)
[![Extends](https://img.shields.io/badge/extends-Vue_style_guide-42b883)](https://vuejs.org/style-guide/)

[Principles](principles.md) · [Project Structure](structure.md) · [Components](components.md) · [Composables](composables.md) · [JSDoc](jsdoc.md) · [Formatting and Linting](linting.md)

</div>

---

The [JavaScript guide](../javascript/README.md) is the base standard: this guide adds what Vue needs and leaves the language rules to it. A project written in TypeScript also follows the [TypeScript guide](https://github.com/codrasil/coding/blob/91563063a41f745081df4a12d877d9af977540a6/typescript/README.md).

## The Idea

A component's `<script setup>` imports, declares and calls composables. Everything it does comes from somewhere else, so the behavior can be read, reused and tested without mounting the component.

<table>
<tr>
<th>Littered</th>
<th>Wired</th>
</tr>
<tr>
<td valign="top">

```vue
<!-- App.vue -->
<script setup>
import { ref } from 'vue';

const isSidebarShown = ref(true);

const toggleSide = () => {
  isSidebarShown.value = !isSidebarShown.value;
};
</script>

<template>
  <AppBar @toggle-side="toggleSide" />
  <Sidebar v-if="isSidebarShown" />
</template>
```

</td>
<td valign="top">

```js
// composables/useSidebarToggle.js
import { ref } from 'vue';

const isShown = ref(true);

export const useSidebarToggle = () => {
  const toggle = () => {
    isShown.value = !isShown.value;
  };

  return { isShown, toggle };
};
```

```vue
<!-- components/shells/AppBar.vue -->
<script setup>
import Button from '@/components/controls/Button.vue';
import { useSidebarToggle } from '@/composables/useSidebarToggle.js';

const { toggle } = useSidebarToggle();
</script>
```

</td>
</tr>
</table>

`local/no-littering` reports the function on the left. The full rule, with a real before and after, is in [Principles](principles.md#no-littering).

## Principles

1. **Componentize, always.** Markup that repeats, or that has its own state or behavior, is a component. Native buttons and layout elements appear only in atoms, and a molecule adds `input` and `textarea`: a component that imports another component composes `Flex`, `Grid` and `Block`.
2. **No littering.** `<script setup>` holds imports, macros, composable calls and reactive declarations. Functions, watchers and lifecycle hooks belong in a composable, a directive, a third-party import or a renderless component.
3. **A component owns its state.** `SettingsModal.vue` reads its state from `useSettingsModal`, and any other component opens it by calling the same composable.
4. **Dependencies point one way.** Components depend on composables, composables depend on `api/`, and nothing else imports `api/`.
5. **US spelling, and semicolons.** `color`, `behavior`, `center`, in code, comments and docs alike.

## The `src/` tree

```
src/
  main.js            create the app, install the router and global directives, import global CSS
  App.vue            the layout around <RouterView>, then the global overlays
  router.js          routes written by hand, each pointing into pages/
  preferences.js     the browser-storage keys the composables use for saved user preferences
  api/               client.js plus one module per REST resource
  pages/             one file per route, path mirrors the URL, [param].vue for a dynamic segment
  layouts/           the frames pages render into
  components/
    animations/      transitions and animations
    shells/          app chrome: app bar, banners, scrims, page frames
    controls/        form controls, buttons, menus
    containers/      the layout primitives (Block, Flex, Grid, Columns, table family, List) and generic families: cards, tabs, dialogs
    icons/           one SFC per icon, painted with currentColor
    illustrations/   one SFC per two-tone illustration
    renderless/      a composable wrapped around a slot
    <feature>/       the components of one feature: board/, sidebar/, settings/ …
  composables/       useX.js, one composable per file
  props/             one make<Name>Props.js per shared concept or family
  directives/        DOM behaviors as custom directives
  styles/            a vendored design system and the few rules that cannot be scoped
```

[Project Structure](structure.md) explains each folder and the folders a project leaves out.

## Pages

| Page | What it covers |
|---|---|
| [Principles](principles.md) | Componentize always, no littering, a component owns its state, SOLID applied to components and composables, placement is not abstraction, US spelling |
| [Project Structure](structure.md) | The `src/` tree, what each folder holds, which folder a component goes in, which way imports go, shared props, and the folders a project does not use |
| [Components](components.md) | Naming, folders, `<script setup>`, props and emits, Vuetify names, shared props through a factory, controls that draw their own parts, the selection base, container families, composing through slots, ARIA pass-through, component shapes, `v-html` |
| [Composables](composables.md) | One per file, naming, shared state, watchers, cleanup, shared props, the API boundary, and when to add Pinia |
| [JSDoc](jsdoc.md) | Props and emits documented on their declarations, refs typed from their value, a composable's block, and the API call |
| [Directives and Renderless Components](directives.md) | When DOM behavior is a directive, and when a slot-only component is the right tool |
| [Pages, Layouts and Routing](routing.md) | `pages/` mirrors the URL, `layouts/` holds the frames, routes are written by hand, `App.vue` stays small |
| [API Layer](api.md) | One client, one module per REST resource, and only composables import it |
| [Styling](styling.md) | Scoped styles, class naming, class names in full, design tokens, and the few rules that stay global |
| [Icons](icons.md) | One SFC per icon, copied from Lucide or Tabler, painted with `currentColor` |
| [Formatting and Linting](linting.md) | Prettier, ESLint with the local rules, Stylelint and cspell, with every config in full |
| [Vue Style Guide Overrides](overrides.md) | Each rule of the Vue style guide this guide changes, and why |

## Enforced by the linter

`npm run lint` runs ESLint, Prettier, Stylelint, cspell and the type check (`lint:types`, which runs `vue-tsc`) in that order. Thirteen local ESLint rules check what the stock plugins cannot:

| Rule | Checks |
|---|---|
| `local/no-littering` | A component's `<script setup>` only wires |
| `local/folder-structure` | Every file is in an allowed folder, under an allowed name |
| `local/composable-shape` | A file in `composables/` exports one `useX` |
| `local/props-shape` | A file in `props/` exports one `make<Name>Props` |
| `local/props-from-factory` | A component takes every prop a factory in `props/` declares from that factory |
| `local/icon-shape` | An icon is one decorative `<svg>` painted with `currentColor` |
| `local/no-global-component-class` | A class a component renders is styled in the component's own `<style>` |
| `local/class-name-prefix` | Every class a component writes starts with its name |
| `local/no-shared-class` | A class that starts with a component's name is written only by that component |
| `local/no-own-surface` | A component that imports another draws no surface of its own: it composes `Sheet` |
| `local/no-unstyled-class` | A class outside the generic folders is named by the component's own `<style scoped>` |
| `local/import-direction` | A shared component imports only from the folders its tier allows |
| `local/molecule-elements` | A component that imports another composes the primitives in place of layout and control elements |

Each rule ships with a `RuleTester` spec, run by `npm run lint:rules`. [Formatting and Linting](linting.md#what-the-config-turns-on) lists every rule the config turns on.

## Priority levels

Every rule carries one of the four levels of the official [Vue style guide](https://vuejs.org/style-guide/), and the line under it names what enforces it.

| Level | Meaning |
|---|---|
| [Essential](https://vuejs.org/style-guide/rules-essential.html) | Prevents errors |
| [Strongly Recommended](https://vuejs.org/style-guide/rules-strongly-recommended.html) | Keeps code readable across projects |
| [Recommended](https://vuejs.org/style-guide/rules-recommended.html) | One choice among several good ones, picked for consistency |
| [Use with Caution](https://vuejs.org/style-guide/rules-use-with-caution.html) | Works, and invites bugs when used carelessly |

Everything in the Vue style guide applies unless [Vue Style Guide Overrides](overrides.md) says otherwise.

## Adopting the guide

1. Install the packages, copy the configs and the `eslint/` folder from [Formatting and Linting](linting.md), which builds on the [JavaScript guide's config](../javascript/linting.md), and set up the `@/` alias.
2. Run `npm run lint:rules` to confirm the local rules pass their specs.
3. Run `npm run format` once, so the formatting reports are gone before the others are read.
4. Fix the remaining reports in order: folders and names, then API imports, then littering, then styles, then types.
5. Run `npm run lint` and expect all five checks to pass.

[Adopting in a project](linting.md#adopting-in-a-project) walks an empty folder through every step, from the Vite template to a passing `npm run lint`.
