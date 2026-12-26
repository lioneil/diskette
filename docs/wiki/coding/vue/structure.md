# Project Structure

Every project uses the same `src/` tree, so a file's folder tells a reader what kind of file it is before they open it. The custom ESLint rule `local/folder-structure` reports any file outside this tree.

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
    shells/          app chrome: app bar, offline banner, page frames
    containers/      containment: Block, Flex, Grid, Columns, List, Modal, Popover, DropMenu, Chip, Toolbar, Divider
    controls/        form inputs and controls: TextField, SearchInput, RadioGroup, Button
    feedback/        states, alerts, progress and confirmations: EmptyState, Banner, Badge, Toaster, ConfirmDialog
    display/         data and display: PlainTable with its parts, Kbd, KeyCombo, VisuallyHidden
    images/          Avatar
    selection/       ButtonGroup
    icons/           one SFC per icon
    illustrations/   one SFC per two-tone illustration
    renderless/      generic renderless components: a composable wrapped around a slot
    <feature>/       components of one feature (board/, ticket/, sidebar/ …), with its own renderless components
  composables/       useX.js, one composable per file
  props/             one make<Name>Props.js per shared concept or family
  directives/        DOM behaviors as custom directives
  styles/            global CSS: a vendored design system and the few rules that cannot be scoped
```

## The folders

### Four files at the top of `src/`
**Priority:** Strongly Recommended · **Enforced by:** `local/folder-structure`

The top of `src/` has `main.js`, `App.vue`, `router.js` and `preferences.js`, and nothing else. `main.js` creates the app, installs the router and the global directives, and imports the global CSS. `App.vue` renders the layout around `<RouterView>`, then the global overlays (see [Pages, Layouts and Routing](routing.md)). `router.js` lists the routes. `preferences.js` holds the keys the composables use for the user's saved preferences in browser storage, such as the theme and the sidebar state. It is a root file because every composable that saves a preference imports it, and no feature has the list.

<details><summary>Bad</summary>

```
src/
  main.js
  App.vue
  router.js
  preferences.js
  api.js
  constants.js
  store.js
```
</details>

<details><summary>Good</summary>

```
src/
  main.js
  App.vue
  router.js
  preferences.js
  api/client.js
  api/tickets.js
  composables/useBoard.js
```
</details>

### `api/` talks to the server
**Priority:** Strongly Recommended · **Enforced by:** `local/folder-structure` (file paths under `api/` start with a lowercase letter), review (one module per resource, no Vue imports)

`api/` holds `client.js`, the only file that calls `fetch`, plus one module per REST resource with that resource's calls. It has no state, no Vue imports and no formatting for display: those belong to the composables that call it. See [API Layer](api.md).

The lint accepts any lowercase `.js` name in `api/`, so a reviewer catches the files in the Bad tree below.

<details><summary>Bad</summary>

```
src/api/
  client.js
  getTicket.js
  listTickets.js
  useTickets.js
```
</details>

<details><summary>Good</summary>

```
src/api/
  client.js
  tickets.js
  files.js
```
</details>

### `pages/` mirrors the URL
**Priority:** Essential · **Enforced by:** `local/folder-structure` (file paths), review (that a page only reads the route and renders feature components)

`pages/` has one file per route, at a path that mirrors the URL. A file name is kebab-case, or a bracketed parameter such as `[code].vue` for a dynamic segment. A page reads the route and renders feature components; the components themselves are in `components/`. See [Pages, Layouts and Routing](routing.md).

<details><summary>Bad</summary>

```
src/pages/
  BoardPage.vue
  board/TicketCard.vue
```
</details>

<details><summary>Good</summary>

```
src/pages/
  board/[code].vue
  settings/index.vue
```
</details>

### `layouts/` holds the frames
**Priority:** Strongly Recommended · **Enforced by:** `local/folder-structure` (file paths), review (what a layout contains)

A layout is the frame a page renders into: the app bar, the sidebar, the banners and a slot for the page. Layout file names are kebab-case (`default.vue`). The app bar and the other pieces of chrome are components in `components/shells/`, which the layout renders.

<details><summary>Bad</summary>

```
src/components/
  DefaultLayout.vue
  AppBar.vue
```
</details>

<details><summary>Good</summary>

```
src/layouts/
  default.vue
src/components/shells/
  AppBar.vue
```
</details>

### `components/` is grouped by kind, then by feature
**Priority:** Strongly Recommended · **Enforced by:** `local/folder-structure` (the path shape), review (which folder a component belongs in)

Every component is one level down, in `components/<folder>/<Name>.vue`. The folder is lowercase and the file is PascalCase. `animations/`, `shells/`, `containers/`, `controls/`, `feedback/`, `display/`, `images/`, `selection/`, `icons/`, `illustrations/` and `renderless/` hold the shared kinds, and a shared folder exists once it holds a component; every other folder is one feature. A renderless component that serves one feature goes in that feature's folder, and a generic one goes in `renderless/`. A component file directly in `components/`, or in a folder nested two levels down, is reported. The lint accepts any lowercase folder name, so whether a folder is a shared kind or a real feature is for review. See [Components](components.md).

<details><summary>Bad</summary>

```
src/components/
  KanbanCard.vue
  Board/Toolbar.vue
  board/toolbar/FilterPopover.vue
```
</details>

<details><summary>Good</summary>

```
src/components/
  board/KanbanCard.vue
  board/BoardToolbar.vue
  board/FilterPopover.vue
```
</details>

### A component's tier is read as material and its folder comes from its purpose
**Priority:** Recommended · **Enforced by:** `local/molecule-elements`, `local/no-own-surface`, `vue/no-restricted-html-elements`, review

A component has a tier, and the tier comes from the atoms it is made of, read as material. An atom is a primitive that renders native HTML elements configured for the app: ARIA attributes, automatic ids and accessible names, where they apply. `Button`, `Block`, `Flex`, `Kbd`, `StatusDot` and `Sheet` are atoms. `Sheet`, in `containers/`, is the surface atom: the plane with a background, a border, a radius and an elevation, all from the design tokens. `Banner`, `Modal`, `Popover`, `Toolbar` and the cards are molecules shaped from `Sheet`, so none of them styles its own surface, and a component that styles a surface on a native element is a molecule whose atom is missing: it composes `Sheet` instead. A component that draws an icon imports the icon component, so it is a molecule. What a caller puts in a slot never changes a component's tier, because an atom does not know or care what its slot holds. The import test stays as the lint's floor: a component that imports no component is checked as an atom. A molecule composes atoms with the allowed native elements (`input`, `textarea` and the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`) and has one purpose. `TextField` is the model: it composes `ControlLabel`, `ControlField`, `ControlHint`, `ControlErrorMessages` and a `Grid`, and renders only the `input` itself. An organism composes molecules, may have more than one purpose, renders no native element other than a text element, and writes no bespoke override class. A look the primitives do not give belongs to a molecule, such as a `Toolbar` for any horizontal strip with a height, a border and a background. The allowed natives may become atoms one day, so that only the reset and theme CSS stays global; the guide does not require it.

The folder comes from the purpose. A component is generic when its props hold no domain data shape and its name has no domain word: `TextField` is generic and `TicketCard` is not. A generic component goes in the folder for what it does, and each generic folder holds atoms and molecules:

| Folder | Purpose | Examples |
|---|---|---|
| `containers/` | Containment: boxes, lists, overlays, menus and strips | `Block`, `Flex`, `Grid`, `Columns`, `List`, `Modal`, `Popover`, `DropMenu`, `Chip`, `Toolbar`, `Divider` |
| `controls/` | Form inputs and controls | `TextField`, `TextArea`, `SearchInput`, `RadioGroup`, `Button`, `ControlLabel` |
| `feedback/` | States, alerts, progress and confirmations | `EmptyState`, `Banner`, `Badge`, `Toaster`, `ProgressBar`, `ConfirmDialog` |
| `display/` | Data and display | `PlainTable` with `TableHead`, `TableBody`, `TableFoot`, `TableRow` and `TableCell`, `Kbd`, `KeyCombo`, `VisuallyHidden` |
| `images/` | Pictures of people and things, beside `icons/` and `illustrations/` | `Avatar` |
| `selection/` | Choosing among a set | `ButtonGroup` |
| `animations/`, `icons/`, `illustrations/` | One kind of asset each | `FadeTransition`, `IconCheck`, `EmptyStateIllustration` |

The names of the generic folders follow Vuetify's component categories. A folder exists once it holds a component, and a component that needs a missing atom or molecule builds it in the same change, such as a `Divider` for a rule between two sections.

The other folders keep their meaning:

| Folder | What it holds | Examples |
|---|---|---|
| a domain folder | Domain molecules and organisms | `board/KanbanColumn` |
| `shells/` | App frame organisms | `AppBar`, `PageHeader` |
| `layouts/` | Templates | `default.vue` |
| `pages/` | Pages | `board/[code].vue` |
| `renderless/` | Generic renderless components | `MediaQuery` |

Outside the generic folders, `vue/no-restricted-html-elements` reports the layout, grouping, table, list and control elements. Inside them, `local/molecule-elements` reports the layout, grouping, table, list and control elements, `input` and `textarea` excepted, in a file whose script imports another `.vue` component, so a file that imports none is an atom and renders them freely. See [Higher tiers compose layout primitives](components.md#higher-tiers-compose-layout-primitives) for the elements.

<details><summary>Bad</summary>

```
src/components/
  board/TextField.vue
  controls/KanbanColumn.vue
```
</details>

<details><summary>Good</summary>

```
src/components/
  controls/TextField.vue
  board/KanbanColumn.vue
```
</details>

A molecule takes its surface from `Sheet`. The Bad `Banner` below draws a background, a border and a radius on a `div`, and `local/no-own-surface` reports it.

<details><summary>Bad</summary>

```vue
<!-- components/feedback/Banner.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';

defineProps({
  /** The heading line. */
  title: { type: String, required: true },
});
</script>

<template>
  <Flex align="center" class="banner" gap="default">
    <strong>{{ title }}</strong>
  </Flex>
</template>

<style scoped>
.banner {
  background: var(--info-soft);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
</style>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/feedback/Banner.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';

defineProps({
  /** The heading line. */
  title: { type: String, required: true },
});
</script>

<template>
  <Sheet border class="banner" color="info" rounded="default">
    <Flex align="center" gap="default">
      <strong>{{ title }}</strong>
    </Flex>
  </Sheet>
</template>

<style scoped>
.banner {
  padding: 10px 16px;
}
</style>
```
</details>

`Sheet` paints the plane from its props, each one a design token:

```vue
<!-- components/containers/Sheet.vue, trimmed to the color, the border and the radius -->
<script setup>
const props = defineProps({
  /** The element to render, such as `section`, `nav` or `aside`. */
  tag: { type: String, default: 'div' },
  /** The background the sheet paints. */
  color: { type: String, default: 'surface' },
  /** Draws the border on all sides. */
  border: { type: Boolean, default: false },
  /** The corner radius, on the radius token scale. */
  rounded: { type: String, default: 'none' },
});
</script>

<template>
  <component
    :is="props.tag"
    :class="['sheet', `sheet-color-${props.color}`, { 'sheet-border': props.border }, `sheet-rounded-${props.rounded}`]"
  >
    <slot />
  </component>
</template>

<style scoped>
.sheet-color-surface {
  background: var(--surface);
}

.sheet-color-info {
  background: var(--info-soft);
}

.sheet-border {
  border: 1px solid var(--border);
}

.sheet-rounded-none {
  border-radius: 0;
}

.sheet-rounded-default {
  border-radius: var(--radius);
}
</style>
```

### Imports go down the tiers
**Priority:** Strongly Recommended · **Enforced by:** [local/import-direction](linting.md#localimport-direction), review (for domain folders)

The import rule for each folder:

- `containers/`, `controls/`, `feedback/`, `display/`, `selection/`, `shells/` and `renderless/` import components from `containers/`, `controls/`, `feedback/`, `display/`, `images/`, `selection/`, `icons/`, `animations/`, `illustrations/` and `renderless/`.
- `images/` imports what `controls/` imports.
- `icons/` and `illustrations/` import components from their own folder only.
- `animations/` imports components from `animations/`.
- Every folder may import from `composables/` and `props/`. The rule checks component imports only, so that part is for review.
- Domain folders import from the shared folders and their own folder. The rule does not check them, so imports between two domain folders are for review.

A shared component that needs a domain piece, such as a glyph for a ticket priority, takes it through a slot or an icon prop and the domain component supplies it. The shared folders then work in any project, and a domain change does not change them.

<details><summary>Bad</summary>

```vue
<!-- components/containers/DropMenu.vue -->
<script setup>
import PriorityMark from '@/components/ticket/PriorityMark.vue';
</script>

<template>
  <ul class="drop-menu">
    <li><PriorityMark /></li>
  </ul>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/containers/DropMenu.vue -->
<template>
  <ul class="drop-menu">
    <li><slot name="item" /></li>
  </ul>
</template>
```

```vue
<!-- components/ticket/TicketMenu.vue -->
<script setup>
import DropMenu from '@/components/containers/DropMenu.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
</script>

<template>
  <DropMenu>
    <template #item><PriorityMark /></template>
  </DropMenu>
</template>
```
</details>

### A shell takes domain pieces through slots
**Priority:** Strongly Recommended · **Enforced by:** [local/import-direction](linting.md#localimport-direction)

`shells/` follows the same import list as `containers/`. An `AppBar` that shows a settings button has a named slot for it, and `layouts/default.vue` fills the slot with `settings/SettingsTrigger.vue`. The layout is not a shared folder, so it imports domain components. See [Pages, Layouts and Routing](routing.md).

<details><summary>Bad</summary>

```vue
<!-- components/shells/AppBar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import SettingsTrigger from '@/components/settings/SettingsTrigger.vue';
</script>

<template>
  <Flex align="center" data-component="AppBar" tag="header">
    <SettingsTrigger />
  </Flex>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/shells/AppBar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
</script>

<template>
  <Flex align="center" data-component="AppBar" tag="header">
    <slot name="actions" />
  </Flex>
</template>
```

```vue
<!-- layouts/default.vue -->
<script setup>
import AppBar from '@/components/shells/AppBar.vue';
import SettingsTrigger from '@/components/settings/SettingsTrigger.vue';
</script>

<template>
  <AppBar>
    <template #actions><SettingsTrigger /></template>
  </AppBar>
  <slot />
</template>
```
</details>

### `composables/` holds every composable
**Priority:** Essential · **Enforced by:** `local/folder-structure`, `local/composable-shape`

`composables/` has one composable per file, named `useX.js` (`useX.ts` in a [TypeScript project](https://github.com/codrasil/coding/blob/91563063a41f745081df4a12d877d9af977540a6/typescript/README.md)) and exporting `useX`. Logic that is not a component, a directive or an API call is a composable. See [Composables](composables.md).

<details><summary>Bad</summary>

```
src/components/sidebar/useSidebar.js
src/composables/sidebar.js
```
</details>

<details><summary>Good</summary>

```
src/composables/useSidebar.js
src/composables/useMediaQuery.js
```
</details>

### `props/` holds shared prop declarations
**Priority:** Recommended · **Enforced by:** [local/props-shape](linting.md#localprops-shape), [local/props-from-factory](linting.md#localprops-from-factory), [local/folder-structure](linting.md#localfolder-structure), review (the two-consumer test, a component spreads only the factories whose props it draws)

`props/` has one `make<Name>Props.js` per shared concept or family. A factory holds one concept that two or more components share, as Vuetify's `makeTagProps`, `makeBorderProps` and `makeRoundedProps` do, and any component that draws the concept spreads it, whatever its family: `makeTagProps` declares `tag`, `makeGapProps` declares `gap`, `makeDisabledProps` declares `disabled` and `makeHintProps` declares `hint`. A family factory is made of concept factories and its own keys, and passes its `defaults` to each part: `makeControlProps` for the form controls declares `label`, `errorMessages` and `hideDetails` beside `makeDisabledProps` and `makeHintProps`, and `makeLayoutProps` for `Flex` and `Grid` is `makeTagProps` and `makeGapProps`. A component never spreads a factory whose props it does not draw, so a menu trigger that is only disabled spreads `makeDisabledProps` and never `makeControlProps`. A factory takes one optional parameter, `defaults`, the default values a component sets by prop name, and returns a fresh copy of the shared props with the `default` of each named prop replaced, by the [`usePropDefaults` composable](composables.md#a-props-factory-sets-its-defaults-with-usepropdefaults), while `type` and `validator` stay as the factory wrote them. A component spreads the factory into `defineProps` and writes its own props beside the spread. A component that changes the default of a shared prop passes only that default by name and restates nothing else. A component that narrows an array or object prop passes a function that returns a typed value as its default, and the factory's JSDoc `@template` makes the return type the prop's type, which lets `vue-tsc` read it. Props that one component declares stay in that component, and a key a factory declares is never written by hand in `defineProps`. A factory is worth a file when it meets these conditions:

- It holds one concept, or one family's set of concepts.
- Two or more components use it and give the props one meaning.
- It holds declarations and no reactive state.
- A composable that reads the props takes `props` as an argument and stays in `composables/`.
- Prop names and values follow Vuetify (`size="small"`, from `x-small` to `x-large`). See [Components](components.md).

<details><summary>Bad</summary>

```js
// composables/props/useControlProps.js, state inside a props file
import { computed } from 'vue';

export const useControlProps = (props) => ({
  isDisabled: computed(() => props.disabled),
});
```

```js
// props/makeBadgeProps.js
// Used only by Badge.vue.
import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const badgeProps = {
  color: { type: String, default: '' },
};

/**
 * The props a badge declares. A component passes the defaults it changes, by prop name.
 *
 * @param {{ color?: string }} [defaults] - The default a component sets for `color`, by name.
 * @returns {typeof badgeProps} The options object to spread into defineProps.
 */
export const makeBadgeProps = (defaults) => applyDefaults(badgeProps, defaults);
```

```vue
<!-- components/controls/MenuTrigger.vue -->
<script setup>
import Button from '@/components/controls/Button.vue';
import { makeControlProps } from '@/props/makeControlProps.js';

// Draws only disabled, and receives label, hint and errorMessages it never draws
const props = defineProps({
  ...makeControlProps(),
});
</script>

<template>
  <Button :disabled="props.disabled"><slot /></Button>
</template>
```
</details>

<details><summary>Good</summary>

```js
// props/makeDisabledProps.js
import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const disabledProps = {
  /** Whether the component is disabled. */
  disabled: { type: Boolean, default: false },
};

/**
 * The `disabled` prop, shared by every component that can be disabled: the form controls through `makeControlProps`,
 * and on its own a menu trigger, a nav row or a glyph button.
 *
 * @param {{ disabled?: boolean }} [defaults] - The default a component sets for `disabled`, by name.
 * @returns {typeof disabledProps} The options object to spread into defineProps.
 */
export const makeDisabledProps = (defaults) => applyDefaults(disabledProps, defaults);
```

```js
// props/makeHintProps.js
import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const hintProps = {
  /** Help text under the control, shown while the control has no errors. */
  hint: { type: String, default: '' },
};

/**
 * The `hint` prop, help text under a control that describes it, shared by the form controls through
 * `makeControlProps` and on its own by a radio option and the details line.
 *
 * @param {{ hint?: string }} [defaults] - The default a component sets for `hint`, by name.
 * @returns {typeof hintProps} The options object to spread into defineProps.
 */
export const makeHintProps = (defaults) => applyDefaults(hintProps, defaults);
```

```js
// props/makeControlProps.js
import { usePropDefaults } from '@/composables/usePropDefaults.js';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';
import { makeHintProps } from '@/props/makeHintProps.js';

const { applyDefaults } = usePropDefaults();

const controlProps = {
  /** Visible text above the control. */
  label: { type: String, default: '' },
  /** One message or a list of messages; any message marks the control invalid. */
  errorMessages: { type: /** @type {import('vue').PropType<string | string[]>} */ ([String, Array]), default: '' },
  /** The line under the box that holds the hint or the errors: `false` always keeps it, `'auto'` shows it only while there is a message, `true` never renders it. */
  hideDetails: { type: /** @type {import('vue').PropType<boolean | 'auto'>} */ ([Boolean, String]), default: false },
};

/**
 * The family factory of the form controls, made of `label`, `errorMessages` and `hideDetails` with `makeHintProps` and
 * `makeDisabledProps`. `label` is a form control's visible name. A component that draws only `disabled` or `hint`
 * spreads that factory alone. A component spreads the result into `defineProps` and writes its own props after it.
 *
 * @param {{ label?: string, hint?: string, errorMessages?: string | string[], hideDetails?: boolean | 'auto', disabled?: boolean }} [defaults] - The defaults a component sets, by prop name.
 * @returns {typeof controlProps & ReturnType<typeof makeDisabledProps> & ReturnType<typeof makeHintProps>} The options object to spread into defineProps.
 */
export const makeControlProps = (defaults) => ({
  ...applyDefaults(controlProps, defaults),
  ...makeDisabledProps(defaults),
  ...makeHintProps(defaults),
});
```

```js
// props/makeTagProps.js
import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const tagProps = {
  /** The element to render, such as `section`, `article` or `ul`. */
  tag: { type: String, default: 'div' },
};

/**
 * The `tag` prop, the element a component renders, shared by every component that renders a chosen element.
 *
 * @param {{ tag?: string }} [defaults] - The default a component sets for `tag`, by name.
 * @returns {typeof tagProps} The options object to spread into defineProps.
 */
export const makeTagProps = (defaults) => applyDefaults(tagProps, defaults);
```

```js
// props/makeGapProps.js
import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

/** @typedef {'none' | 'x-small' | 'small' | 'default' | 'large' | 'x-large'} Gap */

const gapProps = {
  /** The space between children, on the size scale. */
  gap: {
    type: /** @type {import('vue').PropType<Gap>} */ (String),
    default: 'default',
  },
};

/**
 * The `gap` prop, the space between a component's children on the size scale, shared by every component that spaces
 * its children.
 *
 * @param {{ gap?: Gap }} [defaults] - The default a component sets for `gap`, by name.
 * @returns {typeof gapProps} The options object to spread into defineProps.
 */
export const makeGapProps = (defaults) => applyDefaults(gapProps, defaults);
```

```js
// props/makeLayoutProps.js
import { makeGapProps } from '@/props/makeGapProps.js';
import { makeTagProps } from '@/props/makeTagProps.js';

/**
 * The family factory of `Flex`, `Grid`, `Columns` and `List`, made of `makeTagProps` and `makeGapProps`. It passes `defaults` to
 * both, and a component spreads the result into `defineProps` and writes its own props after it.
 *
 * @param {{ tag?: string, gap?: import('@/props/makeGapProps.js').Gap }} [defaults] - The defaults a component sets, by prop name.
 * @returns {ReturnType<typeof makeTagProps> & ReturnType<typeof makeGapProps>} The options object to spread into defineProps.
 */
export const makeLayoutProps = (defaults) => ({ ...makeTagProps(defaults), ...makeGapProps(defaults) });
```

```js
// props/makeItemsProps.js
import { usePropDefaults } from '@/composables/usePropDefaults.js';

const { applyDefaults } = usePropDefaults();

const itemsProps = {
  /** The items to list, one row each. */
  items: { type: /** @type {import('vue').PropType<Record<string, unknown>[]>} */ (Array), default: () => [] },
  /** The key of an item that holds its text. */
  itemTitle: { type: String, default: 'title' },
  /** The key of an item that identifies it, also each row's key. */
  itemValue: { type: String, default: 'value' },
};

/**
 * The props every component that lists items declares. A component spreads this into `defineProps` and writes its own props
 * beside it; it passes the defaults it changes by name: a plain string for `itemTitle` or `itemValue`, and for `items` a
 * function that returns a typed list, whose return type becomes the prop's type so the component narrows `items` to its
 * own item type.
 *
 * @template {Record<string, unknown>[] | null} [T=Record<string, unknown>[]]
 * @param {{ items?: () => T, itemTitle?: string, itemValue?: string }} [defaults] - The defaults a component sets, by prop name.
 * @returns {Omit<typeof itemsProps, 'items'> & { items: { type: import('vue').PropType<T>, default: () => T } }} The options object to spread into defineProps.
 */
export const makeItemsProps = (defaults) =>
  /** @type {Omit<typeof itemsProps, 'items'> & { items: { type: import('vue').PropType<T>, default: () => T } }} */ (
    applyDefaults(itemsProps, defaults)
  );
```

```vue
<!-- components/planning/PlanningRows.vue -->
<script setup>
import { makeItemsProps } from '@/props/makeItemsProps.js';

const props = defineProps({
  ...makeItemsProps({
    items: () => /** @type {Ticket[]} */ ([]),
    itemValue: 'code',
  }),
});
</script>
```

```vue
<!-- components/controls/TextField.vue -->
<script setup>
import { useId } from 'vue';
import ControlField from '@/components/controls/ControlField.vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';
import { makeControlProps } from '@/props/makeControlProps.js';

const props = defineProps({
  ...makeControlProps(),
  /** The kind of native input. */
  type: { type: String, default: 'text' },
});
const inputId = useId();
</script>

<template>
  <div class="text-field">
    <ControlLabel :for="inputId">{{ props.label }}</ControlLabel>
    <ControlField :disabled="props.disabled">
      <input :id="inputId" :disabled="props.disabled" :type="props.type" class="text-field-input" />
    </ControlField>
  </div>
</template>
```

```vue
<!-- components/controls/MenuTrigger.vue -->
<script setup>
import Button from '@/components/controls/Button.vue';
import { makeDisabledProps } from '@/props/makeDisabledProps.js';

const props = defineProps({
  ...makeDisabledProps(),
});
</script>

<template>
  <Button :disabled="props.disabled"><slot /></Button>
</template>
```
</details>

### `directives/` holds DOM behaviors
**Priority:** Recommended · **Enforced by:** `local/folder-structure` (file paths), review (that a directive has no state)

`directives/` has one custom directive per file, each a DOM behavior with no state of its own, such as focusing an element when it mounts. `main.js` registers them globally. See [Directives and Renderless Components](directives.md).

<details><summary>Bad</summary>

```
src/components/controls/autofocus.js
```
</details>

<details><summary>Good</summary>

```
src/directives/autofocus.js
```
</details>

### `styles/` holds the global CSS
**Priority:** Strongly Recommended · **Enforced by:** review

`styles/` has a vendored design system and the few rules that cannot be scoped to a component. A component's own styles are in its `<style scoped>` block. See [Styling](styling.md).

<details><summary>Bad</summary>

```
src/styles/
  design-system.css
  kanban-card.css
  sidebar.css
```
</details>

<details><summary>Good</summary>

```
src/styles/
  design-system.css
  app.css
```
</details>

### Imports use the `@/` alias
**Priority:** Strongly Recommended · **Enforced by:** `no-restricted-imports`

An import of another folder starts at `@/`, which points at `src/`. A file can then move without the imports in it changing, and every import of a file reads the same. A relative `../` path is reported anywhere in `src/`.

<details><summary>Bad</summary>

```js
import { useSidebar } from '../../composables/useSidebar.js';

export const sidebar = useSidebar();
```
</details>

<details><summary>Good</summary>

```js
import { useSidebar } from '@/composables/useSidebar.js';

export const sidebar = useSidebar();
```
</details>

## Banned folders

### No `lib/`, `utils/`, `helpers/` or `services/`
**Priority:** Essential · **Enforced by:** `local/folder-structure` (for `.js` and `.vue` files)

A catch-all folder fills with code nobody gave a place, and any file in the project can import from it. Its contents move to folders with a defined job:

- Pure logic used by one composable becomes a private function in that composable's file, which keeps the logic free of Vue and easy to read.
- Logic used by several composables or components becomes its own composable.
- A wrapper around `fetch` or a REST resource becomes a module in `api/`.
- A DOM behavior becomes a directive in `directives/`.

<details><summary>Bad</summary>

```
src/
  lib/dates.js
  utils/text.js
  helpers/columns.js
  services/tickets.js
```
</details>

<details><summary>Good</summary>

```
src/
  composables/useFormat.js
  composables/useBoard.js
  api/tickets.js
```
</details>

## Moving an existing project to this tree

Fix the lint reports in this order, so each step starts from a tree the next one can rely on:

1. Folders: move every file to the folder this page gives it, and switch imports to the `@/` alias.
2. Littering: move the behavior out of each `<script setup>` into composables, directives and renderless components, as [Principles](principles.md) describes.
3. Styles: move each component's rules from the global CSS into its `<style scoped>` block, and replace hard-coded colors with design tokens.
