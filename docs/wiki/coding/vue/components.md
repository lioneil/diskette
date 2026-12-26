# Components

Rules for single-file components: where they go, what they are called, how their `<script setup>` is laid out, and what their templates may contain. The [Principles](principles.md) page has the two rules that shape every component: no littering, and a component owns its state.

## Naming and folders

### The folder is the namespace
**Priority:** Essential, overriding the Vue style guide · **Enforced by:** `local/folder-structure` (PascalCase file names), `vue/no-reserved-component-names` with `htmlElementCaseSensitive: true` (names equal to an HTML element or a Vue built-in), review (the rest)

A component's folder names its context, so its file name can be a single word: `controls/Button.vue`, `sidebar/Sidebar.vue`. The file name is PascalCase and is never an HTML element name in lowercase (`button`) or a Vue built-in (`Transition`, `KeepAlive`). A template resolves `<Button>` to the imported component before the native element, so a PascalCase name is safe. A prefix that repeats the folder's job, such as `Base` or `The`, adds nothing and is left to review. This replaces the Vue guide's multi-word rule; see [Vue Style Guide Overrides](overrides.md).

<details><summary>Bad</summary>

```
src/components/
  controls/button.vue
  controls/BaseButton.vue
  sidebar/TheSidebar.vue
  settings/Transition.vue
```
</details>

<details><summary>Good</summary>

```
src/components/
  controls/Button.vue
  sidebar/Sidebar.vue
  settings/SettingsModal.vue
  animations/FadeTransition.vue
```
</details>

### Component folders
**Priority:** Strongly Recommended · **Enforced by:** `local/folder-structure` (the path shape), review (which folder a component belongs in)

Eleven folders hold the components every feature shares, and every other folder is one feature. The shared folders group components by purpose, and a folder exists once it holds a component:

- `animations/`: transitions and animations, such as `FadeTransition.vue`.
- `shells/`: the app's chrome, such as the app bar, the offline banner and page frames.
- `containers/`: containment, such as boxes, lists, overlays, menus and strips: `Block`, `Flex`, `Grid`, `Columns`, `List`, `Modal`, `Popover`, `DropMenu`, `Chip`, `Toolbar` and `Divider`; see [A text part is a prop, a markup part is a family component](#a-text-part-is-a-prop-a-markup-part-is-a-family-component).
- `controls/`: form inputs and controls, such as `TextField`, `TextArea`, `SearchInput`, `RadioGroup`, `Button`, `ControlLabel` and `ControlGroup`, the `<fieldset>` of a group of controls.
- `feedback/`: states, alerts, progress and confirmations, such as `EmptyState`, `Banner`, `Badge`, `Toaster`, `ProgressBar` and `ConfirmDialog`.
- `display/`: data and display, such as `PlainTable` with its parts, `Kbd`, `KeyCombo` and `VisuallyHidden`.
- `images/`: pictures of people and things, such as `Avatar`, beside `icons/` and `illustrations/`.
- `selection/`: choosing among a set, such as `ButtonGroup`.
- `icons/`: one SFC per icon; see [Icons](icons.md).
- `illustrations/`: one SFC per two-tone illustration, such as a sidebar menu glyph or the picture of an empty state; see [Illustrations](icons.md#illustrations).
- `renderless/`: generic renderless components, such as `MediaQuery.vue`; see [Directives and Renderless Components](directives.md).
- `<feature>/`: the components of one feature, such as `board/`, `ticket/`, `sidebar/` or `settings/`. A renderless component that serves only that feature is in its folder.

A component's tier comes from the atoms it is made of, read as material, and each generic folder holds atoms and molecules. `Sheet`, in `containers/`, is the surface atom, and a card, `Banner`, `Modal`, `Popover` or `Toolbar` is a molecule shaped from it. A component that imports another component composes the primitives and renders no layout or grouping element, and a component that imports none is checked as an atom and renders them. A slot never changes the tier: an atom does not know what its slot holds. See [Higher tiers compose layout primitives](#higher-tiers-compose-layout-primitives).

The lint reports a component outside `components/<folder>/` and accepts any lowercase folder name, so the Bad tree below passes it except for the file directly in `components/`.

<details><summary>Bad</summary>

```
src/components/
  common/Modal.vue
  ui/Spinner.vue
  layout/Header.vue
  BoardColumn.vue
```
</details>

<details><summary>Good</summary>

```
src/components/
  containers/Modal.vue
  controls/Spinner.vue
  shells/AppBar.vue
  board/BoardColumn.vue
```
</details>

## Script

### Script setup only
**Priority:** Essential · **Enforced by:** `vue/component-api-style`

Every component uses `<script setup>`. The Options API and a plain `setup()` function are not used, so every component reads the same way and composables are called the same way everywhere.

<details><summary>Bad</summary>

```vue
<script>
export default {
  props: { title: { type: String, default: '' } },
  data() {
    return { isOpen: false };
  },
};
</script>
```
</details>

<details><summary>Good</summary>

```vue
<script setup>
import Modal from '@/components/containers/Modal.vue';
import { useSettingsModal } from '@/composables/useSettingsModal.js';

defineProps({
  /** The heading of the dialog. */
  title: { type: String, default: '' },
});

const { isOpen } = useSettingsModal();
</script>

<template>
  <Modal v-if="isOpen" :title="title"><slot /></Modal>
</template>
```
</details>

### Block order script, template, style
**Priority:** Recommended · **Enforced by:** `vue/block-order`

A component's blocks come in the order `<script setup>`, `<template>`, `<style scoped>`. The script declares the names the template uses, so reading top to bottom meets each name before its use.

<details><summary>Bad</summary>

```vue
<!-- components/feedback/Badge.vue -->
<template>
  <span class="badge"><slot /></span>
</template>

<script setup>
defineProps({
  /** The color family of the badge. */
  tone: { type: String, default: 'neutral' },
});
</script>

<style scoped>
.badge {
  padding: var(--space-1);
}
</style>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/feedback/Badge.vue -->
<script setup>
defineProps({
  /** The color family of the badge. */
  tone: { type: String, default: 'neutral' },
});
</script>

<template>
  <span class="badge"><slot /></span>
</template>

<style scoped>
.badge {
  padding: var(--space-1);
}
</style>
```
</details>

### Macros first, in order
**Priority:** Recommended · **Enforced by:** `vue/define-macros-order`

`defineProps` and then `defineEmits` come straight after the imports, before any other statement. A reader finds a component's inputs and outputs in the same place in every file.
<details><summary>Bad</summary>

```vue
<!-- components/sidebar/SidebarMenu.vue -->
<script setup>
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import { useSidebar } from '@/composables/useSidebar.js';

const { isShown } = useSidebar();
defineProps({
  /** The entries the sidebar lists. */
  items: { type: Array, default: () => [] },
});
defineEmits(['select']);
</script>

<template>
  <List v-if="isShown">
    <ListItem v-for="item in items" :key="String(item)" :title="String(item)" />
  </List>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/sidebar/SidebarMenu.vue -->
<script setup>
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import { useSidebar } from '@/composables/useSidebar.js';

defineProps({
  /** The entries the sidebar lists. */
  items: { type: Array, default: () => [] },
});
defineEmits(['select']);

const { isShown } = useSidebar();
</script>

<template>
  <List v-if="isShown">
    <ListItem v-for="item in items" :key="String(item)" :title="String(item)" />
  </List>
</template>
```
</details>

### Props are declared with types and defaults
**Priority:** Essential · **Enforced by:** `vue/require-prop-types`, `vue/require-default-prop`

Every prop has a type, and every prop that is not `required: true` has a default. The declaration then documents the component's inputs, and Vue warns in development when a caller passes the wrong type. An array or object default is a factory, `default: () => []`, so each instance gets its own copy; `local/no-littering` allows that arrow inside a `defineProps` call.

<details><summary>Bad</summary>

```vue
<script setup>
defineProps(['title', 'open', 'items']);
</script>
```
</details>

<details><summary>Good</summary>

```vue
<script setup>
defineProps({
  /** The heading of the panel. */
  title: { type: String, required: true },
  /** Whether the panel is expanded. */
  open: { type: Boolean, default: false },
  /** The entries the panel lists. */
  items: { type: Array, default: () => [] },
});
</script>
```
</details>

### Prop names follow Vuetify
**Priority:** Recommended · **Enforced by:** review

When Vuetify has a prop for a concept, a component uses Vuetify's name and its values. A concept Vuetify lacks gets a name in the same style. A reader who knows Vuetify then guesses the prop, and a project that later adopts Vuetify components keeps its templates.

| Pattern | Vuetify examples |
|---|---|
| A plain noun for content | `label`, `hint`, `title`, `text`, `placeholder`, `items` |
| An adjective for a capability or state | `disabled`, `readonly`, `loading`, `active`, `closable`, `clearable`, `persistent` |
| `persistent<Thing>` keeps something visible | `persistentHint`, `persistentPlaceholder` |
| `hide<Thing>` removes a part | `hideDetails`, `hideSpinButtons` |
| `<part>Class` targets an inner element | `contentClass` |
| `item<Key>` names the key to read in each item | `itemTitle`, `itemValue`, `itemProps` |
| `label` for a form control's visible name | `VTextField`'s `label` |
| `aria-label` attribute for an accessible name with no visible text, an `ariaLabel` prop only when the component also shows the name, hands it to two elements or binds it where its other attributes never reach | `VPagination`'s `ariaLabel` |
| `<part>AriaLabel` for one part's accessible name | `VPagination`'s `nextAriaLabel` |
| `text` for visible text the component draws | `VBtn`, `VChip` |
| `color` for the color, `variant` for the treatment (values in the next rule) | `color="error"`, `variant="soft"` |
| `location` for a side or position | `location="left"` |
| `modelValue` for v-model | every input |

The value scales are fixed:

- `size`: `x-small`, `small`, `default`, `large`, `x-large`
- `density`: `default`, `comfortable`, `compact`

A prop with another meaning takes another name: `label` is never an accessible name or a heading, so a component that names one part for assistive technology takes `<part>AriaLabel`, and one that draws text takes `text`.

A project maps each step to its own design tokens in the control's scoped style. These names are common to forms and overlays:

- `label`, `hint`, `errorMessages`, `placeholder`
- `disabled`, `readonly`, `loading`, `clearable`, `closable`, `autofocus`
- `title`, `text`, `items`
- `contentClass`, `maxWidth`, `location`

<details><summary>Bad</summary>

```vue
<!-- components/containers/Modal.vue -->
<script setup>
defineProps({
  /** The heading of the dialog. */
  heading: { type: String, default: '' },
  /** Whether the dialog shows a close button. */
  dismissible: { type: Boolean, default: false },
  /** The class of the dialog panel. */
  dialogClass: { type: String, default: '' },
  /** Whether the dialog is narrow. */
  narrow: { type: Boolean, default: false },
});
</script>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/containers/Modal.vue -->
<script setup>
defineProps({
  /** The heading of the dialog. */
  title: { type: String, default: '' },
  /** Whether the dialog shows a close button. */
  closable: { type: Boolean, default: false },
  /** The class of the dialog panel. */
  contentClass: { type: String, default: '' },
  /** The class of the scrim behind the dialog. */
  scrimClass: { type: String, default: '' },
  /** The widest the dialog grows, as a CSS length. */
  maxWidth: { type: String, default: '' },
});
</script>
```
</details>

### `color` and `variant` mean the same on every component
**Priority:** Recommended · **Enforced by:** review

`color` names the color and `variant` names the treatment, and each value means one thing wherever it appears. A button, an alert, a card and a badge with `color="warning" variant="soft"` all draw the same tint, so a reader learns the vocabulary once and a designer can swap one component for another without relearning its props. Each component accepts the whole set and picks its own default; it never invents a variant name for a look another value already covers, and it never puts a color into `variant`. How a component declares and draws them is in [A component takes `color` and `variant` from the shared set](#a-component-takes-color-and-variant-from-the-shared-set). Both props come from one shared factory, so the values and their documentation exist in one place. The variant names are this guide's own in place of Vuetify's `flat`, `tonal`, `outlined` and `text`, since they read the same on a field, a chip and a button.

- `color`: `default`, `primary`, `info`, `success`, `warning`, `error`. `default` is the neutral look: the text color and the default border.
- `variant`: `solid` (the color as the fill, on-color text), `soft` (the color at about 14% as the fill, colored text), `outline` (a 1px colored border, no fill), `ghost` (no fill and no border, colored text; a button takes the soft fill on hover), `plain` (no box at all).

A container that holds content, such as a sheet, a card or a banner, keeps the content's text color for every variant but `solid`, so text, links and code inside stay readable; a control, such as a button or a badge, colors its own label as listed. A treatment no variant covers is a different prop with its own name, never a new `variant` value. A layout choice is not a treatment: a centered empty message takes a `centered` boolean, never `variant="centered"`. A field's border style is a treatment, so fields take `outline` and `plain` from the same list.

<details><summary>Bad</summary>

```vue
<template>
  <Banner title="The last sync failed." variant="warning">
    <Button variant="warning-soft">Retry</Button>
  </Banner>
  <EmptyMessage variant="centered">No results.</EmptyMessage>
  <TextField label="Name" variant="outlined" />
</template>
```
</details>

<details><summary>Good</summary>

```vue
<template>
  <Banner color="warning" title="The last sync failed.">
    <Button color="warning" variant="soft">Retry</Button>
  </Banner>
  <EmptyMessage centered>No results.</EmptyMessage>
  <TextField label="Name" variant="outline" />
</template>
```
</details>

### A component takes `color` and `variant` from the shared set
**Priority:** Recommended · **Enforced by:** the guard test below, [local/props-shape](linting.md#localprops-shape), `vue-tsc`, review

A component that paints a color spreads `...makeColorProps()` and `...makeVariantProps()` into `defineProps`, calls `useVariant`, binds its two results on the root element, and writes one CSS rule set per variant. It gets the whole shared set and nothing else, so every component answers `color="error" variant="soft"` the same way and a new component needs no design decision about either prop. The pieces:

1. **Props.** `color` is `default`, `primary`, `info`, `success`, `warning` or `error`, with the default `'default'` (the neutral look). `variant` is `solid`, `soft`, `outline`, `ghost` or `plain`. A component never narrows either list and never adds a value, because the editor, the validator and every consumer assume the full set. The one thing a component passes through the factory argument is its own default, as in the block below, the same way Vuetify passes its own variant default. The factories apply that default with [`usePropDefaults`](composables.md#a-props-factory-sets-its-defaults-with-usepropdefaults) and are in `props/` (see [`props/` holds shared prop declarations](structure.md#props-holds-shared-prop-declarations) and [A family shares its props through a factory](#a-family-shares-its-props-through-a-factory)). `type` is the HTML attribute of an input or a button, as in Vuetify's `VTextField` and `VBtn`, so a field or a button takes `type="email"` or `type="submit"` and passes it to the native element. A prop that means something else takes another name, such as `ticketType` for a ticket's type, because `color` and `variant` belong to this vocabulary.

   ```js
   ...makeVariantProps({ variant: 'ghost' })
   ```

2. **Color is global.** One block in the global stylesheet maps each `color` to five custom properties on `[data-color]`: `--color` (the color), `--color-label` (the label color of the quiet variants: the dim text color for `default`, the color for the others), `--color-tint` (the color at about 14%), `--color-tint-hover` (the color at about 22%) and `--on-color` (the text on the color). Every color sets all five, because custom properties inherit: a color that left one out would show the value of the nearest colored ancestor. A project maps the values to its own tokens. A component never writes a rule for a colored value, so a new color is one more block and no component changes. The neutral `default` color is the one exception: it has no color of its own, so a component may give `default` its own rule where the text color alone would look wrong or where the app's established neutral look differs, such as a `solid` button drawn as a white surface with a gray border and an accent hover, or the regular surface field of a `solid` text field. An active `default` component may take the accent, as a selected toggle does. A sheet's or toolbar's neutral background fill is `bgColor` (`bg-color="surface"`), Vuetify's name for a background fill, so it never clashes with `color`.
3. **`useVariant`.** `useVariant(props, name)` pairs with `makeVariantProps` and returns `variantClass`, the computed class `<name>-variant-<variant>`, and `colorAttrs`, the computed `{ 'data-color': props.color }`. The class starts with the component's name, which is what [local/class-name-prefix](linting.md#localclass-name-prefix) requires. The component binds both on its root, as `:class="[variantClass, 'button']" v-bind="colorAttrs"`.
4. **Variant is per component.** The scoped style has exactly one rule set per variant (`.<name>-variant-solid`, `-soft`, `-outline`, `-ghost` and `-plain`), with that variant's hover, focus, pressed, active (`[aria-pressed='true']`) and disabled states where the component has them. Each rule reads only the five custom properties and the base text token, never a status token such as `--error`. The meanings follow Vuetify: `solid` is flat (the color fill with `--on-color` text), `soft` is tonal (the 14% tint as the fill, the color pulled 70% toward the text color as the text), `outline` is outlined (a 1px colored border and no fill), `ghost` is text (no fill and no border, the label color as text, and the tint on hover and when active for an interactive component) and `plain` is plain (no box at all; an interactive component dims the label at rest and brings it to full on hover and focus). An element that needs none of the looks, such as a menu row built on a button, takes a boolean prop of its own (`unstyled`) and no variant. A container that holds content keeps the content's text color for every variant but `solid`, as [the rule above](#color-and-variant-mean-the-same-on-every-component) says and [Content in a colored container takes the soft variant](styling.md#content-in-a-colored-container-takes-the-soft-variant) shows.
5. **A component cut from another passes both props through.** A component whose root is another component of this recipe, such as a banner or a toolbar built on a sheet, passes `color` and `variant` to it, and the inner component binds `data-color` and paints the variant. The outer component calls `useVariant` only for rules of its own, such as a banner's icon color and caret, binds only `variantClass` because the inner component has set `data-color` on the same element, and writes rules only for the variants it draws differently. A divider or border it adds is part of the box, so `plain` draws none.
6. **A component with one look takes only `color`.** A component with no treatment to vary, such as a progress bar, spreads only `...makeColorProps()`, binds `:data-color="color"` on its root and reads `--color` in its rules. It calls no `useVariant` and has no variant class, as Vuetify's `VProgressLinear` takes a color and no variant. Its own `default` goes through the factory argument when its neutral look is a color, as a progress bar passes `primary`.

A new component is ready for review when each line holds:

1. Both factories are spread, and no list is narrowed or extended. A component with one look spreads only `makeColorProps` (piece 6).
2. `useVariant(props, '<name>')` is called, unless the component is cut from another and has no rules of its own (piece 5).
3. `variantClass` and `colorAttrs` are bound on the root element; a component cut from another binds only `variantClass`, and only when it calls `useVariant`; a component with one look binds `:data-color` itself.
4. The scoped style has one rule set per variant, with its active state where the component has one, and each reads only the custom properties. A component cut from another writes rules only for the variants it draws differently.
5. No rule names a colored value. A rule for the neutral `default` color appears only where the text color alone would look wrong or the app's neutral look differs.
6. A mockup or story page shows all six colors by all five variants with the component's states, or the six colors alone for a component with one look, and the reviewer has seen it.
7. The guard test passes.

The guard is one unit test that imports every component and fails when a `color` or `variant` prop accepts other values than the shared set. A `validator` that rejects a shared value or accepts a value outside it fails the test, so a narrowed list, an added value and a prop that reuses the name for something else are all caught before review. The probes in the test are values a component has been tempted to add, and a new tempting value is added to the list. A component with one look goes in the test's second list, which checks `color` alone and fails when the component declares a `variant`.

<details><summary>Bad</summary>

```vue
<!-- components/display/Badge.vue, narrows variant and writes a rule per color -->
<script setup>
defineProps({
  /** The treatment of the badge. */
  variant: {
    type: String,
    default: 'soft',
    validator: (v) => ['soft', 'outline'].includes(v),
  },
  /** The color of the badge. */
  color: { type: String, default: 'default' },
});
</script>

<template>
  <span :class="['badge', `badge-${variant}`, `badge-color-${color}`]"><slot /></span>
</template>

<style scoped>
.badge-color-error {
  color: var(--error);
}

.badge-color-success {
  color: var(--success);
}
</style>
```

```vue
<!-- components/controls/Button.vue, adds a value of its own -->
<script setup>
defineProps({
  /** The treatment of the button. */
  variant: {
    type: String,
    default: 'solid',
    validator: (v) => ['solid', 'soft', 'outline', 'ghost', 'plain', 'link'].includes(v),
  },
});
</script>
```
</details>

<details><summary>Good</summary>

```css
/* styles/app.css, the one place that knows the types */
[data-color='default'] {
  --color: var(--text);
  --color-label: var(--text-dim);
  --color-tint: var(--surface-tint);
  --color-tint-hover: var(--surface-tint-hover);
  --on-color: var(--surface);
}

[data-color='primary'] {
  --color: var(--primary);
  --color-label: var(--primary);
  --color-tint: var(--primary-tint);
  --color-tint-hover: var(--primary-tint-hover);
  --on-color: var(--on-primary);
}

[data-color='error'] {
  --color: var(--error);
  --color-label: var(--error);
  --color-tint: var(--error-tint);
  --color-tint-hover: var(--error-tint-hover);
  --on-color: var(--on-error);
}

/* info, success and warning follow the same five lines */
```

```js
// composables/useVariant.js
import { computed } from 'vue';

/**
 * Names the variant class and the color attribute of a component that takes `color` and `variant`.
 *
 * @param {{ color: string, variant: string }} props - The component's props, spread from `makeColorProps` and `makeVariantProps`.
 * @param {string} name - The component's kebab-case name, the prefix of the variant class.
 * @returns {{ variantClass: import('vue').ComputedRef<string>, colorAttrs: import('vue').ComputedRef<{ 'data-color': string }> }} The class for the variant and the attributes that select the color.
 */
export const useVariant = (props, name) => {
  const variantClass = computed(() => `${name}-variant-${props.variant}`);
  const colorAttrs = computed(() => ({ 'data-color': props.color }));

  return { variantClass, colorAttrs };
};
```

```vue
<!-- components/controls/Button.vue -->
<script setup>
import { useVariant } from '@/composables/useVariant.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

const props = defineProps({
  ...makeColorProps(),
  ...makeVariantProps({ variant: 'solid' }),
});
const { variantClass, colorAttrs } = useVariant(props, 'button');
</script>

<template>
  <button :class="['button', variantClass]" v-bind="colorAttrs"><slot /></button>
</template>

<style scoped>
.button {
  border: 1px solid transparent;
}

.button:focus-visible {
  outline: 2px solid var(--color);
  outline-offset: 2px;
}

.button-variant-solid {
  background: var(--color);
  color: var(--on-color);
}

.button-variant-solid:hover {
  background: color-mix(in srgb, var(--color) 85%, var(--on-color));
}

.button-variant-soft {
  background: var(--color-tint);
  color: color-mix(in srgb, var(--color) 70%, var(--text));
}

.button-variant-soft:hover {
  background: var(--color-tint-hover);
}

.button-variant-outline {
  border-color: var(--color);
  background: transparent;
  color: var(--color);
}

.button-variant-outline:hover {
  background: var(--color-tint);
}

.button-variant-ghost {
  background: transparent;
  color: var(--color-label);
}

.button-variant-ghost:hover,
.button-variant-ghost[aria-pressed='true'] {
  background: var(--color-tint);
  color: var(--color);
}

.button-variant-plain {
  background: none;
  color: var(--color);
  opacity: 0.62;
}

.button-variant-plain:hover,
.button-variant-plain:focus-visible {
  opacity: 1;
}

/* The neutral default color: the white button, the one rule that names a color */
.button-variant-solid[data-color='default'] {
  border-color: var(--border-strong);
  background: var(--surface);
  color: var(--text);
}
</style>
```

```vue
<!-- components/display/Badge.vue, a different default and nothing else -->
<script setup>
import { useVariant } from '@/composables/useVariant.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

const props = defineProps({
  ...makeColorProps(),
  ...makeVariantProps({ variant: 'soft' }),
});
const { variantClass, colorAttrs } = useVariant(props, 'badge');
</script>

<template>
  <span :class="['badge', variantClass]" v-bind="colorAttrs"><slot /></span>
</template>
```

```js
// tests/colorAndVariant.test.js, the guard
import { describe, expect, it } from 'vitest';

const shared = {
  color: ['default', 'primary', 'info', 'success', 'warning', 'error'],
  variant: ['solid', 'soft', 'outline', 'ghost', 'plain'],
};
// Values a component has been tempted to add.
const probes = ['link', 'tonal', 'outlined', 'text', 'flat', 'centered', 'warning-soft', 'checkbox', 'email'];

const modules = import.meta.glob('/src/components/**/*.vue', { eager: true });
const declared = Object.entries(modules).flatMap(([path, module]) =>
  Object.keys(shared)
    .filter((name) => module.default.props?.[name])
    .map((name) => [path, name, module.default.props[name]]),
);

describe('color and variant props', () => {
  it.each(declared)('%s declares %s as the shared set', (path, name, prop) => {
    expect(prop.validator).toBeTypeOf('function');
    for (const value of shared[name]) expect(prop.validator(value)).toBe(true);
    for (const value of probes) expect(prop.validator(value)).toBe(false);
    expect(shared[name]).toContain(prop.default);
  });
});
```
</details>

### A family shares its props through a factory
**Priority:** Recommended · **Enforced by:** [local/props-shape](linting.md#localprops-shape), [local/props-from-factory](linting.md#localprops-from-factory), review (a component calls a factory and never writes a shared key again)

A factory holds one shared concept, as Vuetify's `makeTagProps` does, and a component spreads the factory of each concept it draws into `defineProps`, whatever its family, and writes its own props beside the spreads. A family factory, such as `makeControlProps` for the form controls or `makeLayoutProps` for `Flex` and `Grid`, is made of concept factories and its own keys, and a component spreads it when it draws the family's whole set. A component never spreads a factory whose props it does not draw, so a menu trigger that is only disabled spreads `makeDisabledProps`, as in the second block below. The form is the first block below.

```js
defineProps({ ...makeControlProps(), rows: { type: Number, default: 3 } });
```

```js
defineProps({ ...makeDisabledProps() });
```

A component that changes the default of a shared prop, such as `label` or `variant`, passes only that default by name as the factory's argument.

```js
...makeControlProps({ label: 'Search' })
```

The factory replaces the `default` of that prop with [`usePropDefaults`](composables.md#a-props-factory-sets-its-defaults-with-usepropdefaults) and keeps its `type` and `validator`, so the rest of the declaration stays as the family wrote it. A component that narrows an array or object prop passes a function that returns a typed value.

```js
...makeItemsProps({ items: () => /** @type {Ticket[]} */ ([]) })
```

A component never writes by hand a key a factory declares, and [local/props-from-factory](linting.md#localprops-from-factory) reports one that does. A component never writes a shared key again after the spread: the second key replaces the shared declaration whole, so the component restates every option, and an option the family adds later never reaches it. With several factories, the spreads come in order, each with the defaults it changes, and the component's own keys come beside them. The factory file, the two-consumer test and its JSDoc are in [`props/` holds shared prop declarations](structure.md#props-holds-shared-prop-declarations).

<details><summary>Bad</summary>

```vue
<!-- components/controls/TextArea.vue -->
<script setup>
import { useId } from 'vue';
import ControlField from '@/components/controls/ControlField.vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';

// Repeats the props TextField also declares
const props = defineProps({
  /** Visible text above the control. */
  label: { type: String, default: '' },
  /** Help text under the control. */
  hint: { type: String, default: '' },
  /** Whether the control is disabled. */
  disabled: { type: Boolean, default: false },
  /** The number of visible lines. */
  rows: { type: Number, default: 3 },
});
const inputId = useId();
</script>

<template>
  <div class="text-area">
    <ControlLabel :for="inputId">{{ props.label }}</ControlLabel>
    <ControlField :disabled="props.disabled">
      <textarea :id="inputId" :disabled="props.disabled" :rows="props.rows" class="text-area-input" />
    </ControlField>
  </div>
</template>
```

```vue
<!-- components/controls/SearchField.vue -->
<script setup>
import { makeControlProps } from '@/props/makeControlProps.js';

const props = defineProps({
  ...makeControlProps(),
  // Writes the shared key again after the spread to change its default, so the whole declaration is restated.
  /** Visible text above the search box. */
  label: { type: String, default: 'Search' },
});
</script>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/controls/TextArea.vue -->
<script setup>
import { useId } from 'vue';
import ControlField from '@/components/controls/ControlField.vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';
import { makeControlProps } from '@/props/makeControlProps.js';

const props = defineProps({
  ...makeControlProps(),
  /** The number of visible lines. */
  rows: { type: Number, default: 3 },
});
const inputId = useId();
</script>

<template>
  <div class="text-area">
    <ControlLabel :for="inputId">{{ props.label }}</ControlLabel>
    <ControlField :disabled="props.disabled">
      <textarea :id="inputId" :disabled="props.disabled" :rows="props.rows" class="text-area-input" />
    </ControlField>
  </div>
</template>
```

```vue
<!-- components/controls/SearchField.vue -->
<script setup>
import { makeControlProps } from '@/props/makeControlProps.js';

const props = defineProps({
  ...makeControlProps({ label: 'Search' }),
  /** Whether the search runs as the user types. */
  live: { type: Boolean, default: false },
});
</script>
```
</details>

## Events

### Emit only what the component's own markup triggers
**Priority:** Strongly Recommended · **Enforced by:** review

A component emits an event when something in its own markup happens: a control's value changes, a card is picked. A component that only opens another component's state calls that component's composable, so no parent has to catch an event and hold the state in between.

<details><summary>Bad</summary>

```vue
<!-- components/sidebar/Sidebar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';

defineEmits(['settings']);
</script>

<template>
  <Flex data-component="Sidebar" tag="nav">
    <Button @click="$emit('settings')">Settings</Button>
  </Flex>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/sidebar/Sidebar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import { useSettingsModal } from '@/composables/useSettingsModal.js';

const { open } = useSettingsModal();
</script>

<template>
  <Flex data-component="Sidebar" tag="nav">
    <Button @click="open">Settings</Button>
  </Flex>
</template>
```
</details>

## Markup

### Only atoms and the controls render native elements
**Priority:** Strongly Recommended · **Enforced by:** `vue/no-restricted-html-elements`, `local/molecule-elements`

A template uses `Button`, `SearchInput`, `ControlLabel` and the other controls in place of `<button>`, `<input>`, `<select>`, `<textarea>` and `<label>`. Only an atom renders those elements, and a molecule in a generic folder renders `<input>` and `<textarea>` itself, as `TextField` renders its `input`. A domain component reaches them through a control. Focus styles, disabled states and accessible names are then written once, in the control. `Button` has a `text` variant for list rows and menu items that style themselves, as Vuetify's does. It takes Vuetify's names for its props and renders a `RouterLink` when `to` is set and an `<a>` when `href` is set, so a link that looks like a button is still a link.

<details><summary>Bad</summary>

```vue
<!-- components/board/BoardColumn.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import { useBoardColumn } from '@/composables/useBoardColumn.js';

const { filter, addCard } = useBoardColumn();
</script>

<template>
  <Flex data-component="BoardColumn" direction="column" tag="section">
    <!-- A native button and input in a component that composes others -->
    <button type="button" @click="addCard">New card</button>
    <input v-model="filter" type="search" />
  </Flex>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/board/BoardColumn.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import SearchInput from '@/components/controls/SearchInput.vue';
import { useBoardColumn } from '@/composables/useBoardColumn.js';

const { filter, addCard } = useBoardColumn();
</script>

<template>
  <Flex data-component="BoardColumn" direction="column" tag="section">
    <Button variant="text" @click="addCard">New card</Button>
    <SearchInput v-model="filter" />
  </Flex>
</template>
```

```vue
<!-- components/controls/Button.vue -->
<script setup>
const props = defineProps({
  /** The look of the button. */
  variant: {
    type: /** @type {import('vue').PropType<'elevated' | 'flat' | 'tonal' | 'outlined' | 'text' | 'plain'>} */ (String),
    default: 'flat',
  },
  /** How large the button is. */
  size: {
    type: /** @type {import('vue').PropType<'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (String),
    default: 'default',
  },
  /** Whether the button holds only an icon. */
  icon: { type: Boolean, default: false },
  /** The route a link goes to; the button renders a `RouterLink`. */
  to: { type: String, default: '' },
  /** The address a link goes to; the button renders an `<a>`. */
  href: { type: String, default: '' },
  /** Whether the button is disabled. */
  disabled: { type: Boolean, default: false },
  /** Whether the button is busy. */
  loading: { type: Boolean, default: false },
});
</script>

<template>
  <RouterLink
    v-if="props.to"
    :aria-busy="props.loading"
    :aria-disabled="props.disabled"
    :class="['button', `button-${props.variant}`, `button-${props.size}`, { 'button-icon': props.icon, loading: props.loading }]"
    :to="props.to"
  >
    <slot />
  </RouterLink>
  <a
    v-else-if="props.href"
    :aria-busy="props.loading"
    :aria-disabled="props.disabled"
    :class="['button', `button-${props.variant}`, `button-${props.size}`, { 'button-icon': props.icon, loading: props.loading }]"
    :href="props.href"
  >
    <slot />
  </a>
  <button
    v-else
    :aria-busy="props.loading"
    :class="['button', `button-${props.variant}`, `button-${props.size}`, { 'button-icon': props.icon, loading: props.loading }]"
    :disabled="props.disabled"
    type="button"
  >
    <slot />
  </button>
</template>
```
</details>

### Higher tiers compose layout primitives
**Priority:** Strongly Recommended · **Enforced by:** `vue/no-restricted-html-elements`, [local/molecule-elements](linting.md#localmolecule-elements), [local/no-own-surface](linting.md#localno-own-surface), [local/no-unstyled-class](linting.md#localno-unstyled-class)

Only an atom renders layout and grouping elements, and the lint's floor for an atom is a component that imports no component. A molecule composes atoms, and an organism composes molecules, so neither writes a `div`, a `span` or a `ul`. Neither styles a surface of its own either: a background with a border or a radius is `Sheet`'s job, as [A component's tier is read as material](structure.md#a-components-tier-is-read-as-material-and-its-folder-comes-from-its-purpose) sets out, and `local/no-own-surface` reports a molecule that writes one. A domain folder, `shells/`, `renderless/`, `layouts/`, `pages/` and `App.vue` compose the primitives in `containers/` and the controls. Outside the generic folders (`containers/`, `controls/`, `feedback/`, `display/`, `images/`, `selection/`, `animations/`, `icons/` and `illustrations/`) `vue/no-restricted-html-elements` reports these elements. Inside them `local/molecule-elements` reports the same elements in a file that imports a `.vue` component, with `input` and `textarea` allowed in a molecule and `dialog` reported:

| Element | Use instead |
|---|---|
| `div`, `span`, `section`, `article`, `aside`, `nav`, `header`, `footer`, `main`, `form` | `Flex`, `Grid` or `Block`, with the element in `tag` |
| `table`, `caption`, `thead`, `tbody`, `tfoot`, `tr`, `th`, `td` | `PlainTable`, `TableHead`, `TableBody`, `TableFoot`, `TableRow` and `TableCell`, or `DataTable` |
| `ul`, `ol`, `li` | `List` and `ListItem` |
| `fieldset`, `legend` | `ControlGroup` |
| `button`, `input`, `select`, `textarea`, `label` | the controls (a molecule may render `input` and `textarea`), as in [Only atoms and the controls render native elements](#only-atoms-and-the-controls-render-native-elements) |

Text elements (`p`, `h1` to `h6`, `strong`, `em`, `small`, `code`, `a`), `RouterLink`, `RouterView`, `slot`, `template`, `component`, `Transition` and `Teleport` are allowed everywhere. A primitive keeps the element's meaning through its `tag` prop: `<Block tag="section">`, `<Flex tag="nav">`, `<List tag="ol">`. Elements the config does not list (`img`, `hr`, `br`, `pre`, `dl`, `figure`, `blockquote`, `time`) pass. A raw `dialog` outside the generic folders is for review because `Modal` draws it, and so is a primitive's `tag` that names a restricted element, such as `<Block tag="button">`. Text elements stay allowed in organisms.

A class outside the generic folders exists only for the component's own `<style scoped>`, and [local/no-unstyled-class](linting.md#localno-unstyled-class) reports one that no scoped selector names. A component whose look the primitives already give writes no class, and it identifies itself with `data-component="KanbanToolbar"` when a test or a debugging session needs to find it. A molecule that draws something the primitives do not, such as the column background below, keeps its prefixed class and styles it in its own scoped style. An organism writes no override class: a look the primitives do not give belongs to a molecule, such as a `Toolbar` for any horizontal strip with a height, a border and a background, which the molecule takes from `Sheet`.

`Grid` is CSS Grid only, so there are no `Container`, `Row` or `Column` components, and a child's column span is in the child's own class.

`Columns` is for blocks of unequal height, such as the groups of a long list. It fills each column from the top before the next one starts and keeps every block whole, where `Grid` lines the blocks up in rows and leaves a gap under each short one. It takes fewer columns in a narrow container, so it needs no media query. The reading order goes down each column, so it does not suit blocks that are read across.

<details><summary>Bad</summary>

```vue
<!-- components/board/KanbanBoard.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import { useKanbanBoard } from '@/composables/useKanbanBoard.js';

const { addCard } = useKanbanBoard();
</script>

<template>
  <Flex data-component="KanbanBoard" direction="column" tag="section">
    <!-- A div and a button in a component that imports another component -->
    <div>
      <button type="button" @click="addCard">Add card</button>
    </div>
  </Flex>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/board/KanbanToolbar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import { useKanbanToolbar } from '@/composables/useKanbanToolbar.js';

const { addCard } = useKanbanToolbar();
</script>

<template>
  <Flex align="center" data-component="KanbanToolbar" gap="small">
    <Button aria-label="Add card" icon variant="text" @click="addCard"><IconPlus /></Button>
  </Flex>
</template>
```

```vue
<!-- components/board/KanbanColumn.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
</script>

<template>
  <Flex class="kanban-column" direction="column"><slot /></Flex>
</template>

<style scoped>
.kanban-column {
  background: var(--surface-muted);
}
</style>
```

```vue
<!-- components/board/KanbanBoard.vue -->
<script setup>
import KanbanToolbar from '@/components/board/KanbanToolbar.vue';
import Flex from '@/components/containers/Flex.vue';
</script>

<template>
  <Flex data-component="KanbanBoard" direction="column" tag="section">
    <KanbanToolbar />
  </Flex>
</template>
```

```vue
<!-- components/shells/AppBar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import Toolbar from '@/components/containers/Toolbar.vue';
</script>

<template>
  <Toolbar data-component="AppBar">
    <Flex>
      <slot name="prepend" />
    </Flex>
    <Flex grow justify="center">
      <slot />
    </Flex>
    <Flex justify="end">
      <slot name="append" />
    </Flex>
  </Toolbar>
</template>
```

```vue
<!-- layouts/default.vue -->
<script setup>
import AppBar from '@/components/shells/AppBar.vue';
import AppVersion from '@/components/shells/AppVersion.vue';
import Brand from '@/components/shells/Brand.vue';
import CommandPalette from '@/components/command/CommandPalette.vue';
import NotificationsPopover from '@/components/notifications/NotificationsPopover.vue';
import ShortcutsButton from '@/components/shortcuts/ShortcutsButton.vue';
import SidebarToggleButton from '@/components/sidebar/SidebarToggleButton.vue';
import SprintStatusPopover from '@/components/sprint/SprintStatusPopover.vue';
import UserMenu from '@/components/user/UserMenu.vue';
</script>

<template>
  <AppBar>
    <template #prepend>
      <SidebarToggleButton />
      <Brand variant="combomark" />
      <AppVersion />
    </template>
    <CommandPalette />
    <template #append>
      <SprintStatusPopover />
      <NotificationsPopover />
      <ShortcutsButton />
      <UserMenu />
    </template>
  </AppBar>
  <slot />
</template>
```

```vue
<!-- components/containers/Block.vue -->
<script setup>
const props = defineProps({
  /** The element to render, such as `section`, `nav` or `ul`. */
  tag: { type: String, default: 'div' },
});
</script>

<template>
  <component :is="props.tag" class="block"><slot /></component>
</template>
```

```vue
<!-- components/containers/Flex.vue -->
<script setup>
import { makeLayoutProps } from '@/props/makeLayoutProps.js';

const props = defineProps({
  ...makeLayoutProps(),
  /** The main axis. */
  direction: { type: /** @type {import('vue').PropType<'row' | 'column'>} */ (String), default: 'row' },
  /** How children line up on the cross axis. */
  align: {
    type: /** @type {import('vue').PropType<'start' | 'center' | 'end' | 'baseline' | 'stretch'>} */ (String),
    default: 'stretch',
  },
  /** How children spread along the main axis. */
  justify: {
    type: /** @type {import('vue').PropType<'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly'>} */ (
      String
    ),
    default: 'start',
  },
  /** Whether children wrap onto new lines. */
  wrap: { type: Boolean, default: false },
});
</script>

<template>
  <component
    :is="props.tag"
    :class="[
      'flex',
      `flex-${props.direction}`,
      `flex-align-${props.align}`,
      `flex-justify-${props.justify}`,
      `flex-gap-${props.gap}`,
      { 'flex-wrap': props.wrap },
    ]"
  >
    <slot />
  </component>
</template>

<style scoped>
:where(.flex) {
  display: flex;
}

:where(.flex-row) {
  flex-direction: row;
}

:where(.flex-column) {
  flex-direction: column;
}

:where(.flex-align-start) {
  align-items: flex-start;
}

:where(.flex-align-center) {
  align-items: center;
}

:where(.flex-align-end) {
  align-items: flex-end;
}

:where(.flex-align-baseline) {
  align-items: baseline;
}

:where(.flex-align-stretch) {
  align-items: stretch;
}

:where(.flex-justify-start) {
  justify-content: flex-start;
}

:where(.flex-justify-center) {
  justify-content: center;
}

:where(.flex-justify-end) {
  justify-content: flex-end;
}

:where(.flex-justify-space-between) {
  justify-content: space-between;
}

:where(.flex-justify-space-around) {
  justify-content: space-around;
}

:where(.flex-justify-space-evenly) {
  justify-content: space-evenly;
}

:where(.flex-wrap) {
  flex-wrap: wrap;
}

:where(.flex-gap-none) {
  gap: 0;
}

:where(.flex-gap-x-small) {
  gap: var(--space-1);
}

:where(.flex-gap-small) {
  gap: var(--space-2);
}

:where(.flex-gap-default) {
  gap: var(--space-3);
}

:where(.flex-gap-large) {
  gap: var(--space-4);
}

:where(.flex-gap-x-large) {
  gap: var(--space-5);
}
</style>
```

```vue
<!-- components/containers/Grid.vue -->
<script setup>
import { makeLayoutProps } from '@/props/makeLayoutProps.js';

const props = defineProps({
  ...makeLayoutProps(),
  /** The number of equal columns, from 1 to 12. */
  columns: {
    type: /** @type {import('vue').PropType<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12>} */ (Number),
    default: 1,
  },
});
</script>

<template>
  <component :is="props.tag" :class="['grid', `grid-columns-${props.columns}`, `grid-gap-${props.gap}`]">
    <slot />
  </component>
</template>

<style scoped>
:where(.grid) {
  display: grid;
}

:where(.grid-columns-1) {
  grid-template-columns: repeat(1, minmax(0, 1fr));
}

:where(.grid-columns-2) {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

:where(.grid-columns-3) {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

:where(.grid-columns-4) {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

:where(.grid-columns-5) {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

:where(.grid-columns-6) {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

:where(.grid-columns-7) {
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

:where(.grid-columns-8) {
  grid-template-columns: repeat(8, minmax(0, 1fr));
}

:where(.grid-columns-9) {
  grid-template-columns: repeat(9, minmax(0, 1fr));
}

:where(.grid-columns-10) {
  grid-template-columns: repeat(10, minmax(0, 1fr));
}

:where(.grid-columns-11) {
  grid-template-columns: repeat(11, minmax(0, 1fr));
}

:where(.grid-columns-12) {
  grid-template-columns: repeat(12, minmax(0, 1fr));
}

:where(.grid-gap-none) {
  gap: 0;
}

:where(.grid-gap-x-small) {
  gap: var(--space-1);
}

:where(.grid-gap-small) {
  gap: var(--space-2);
}

:where(.grid-gap-default) {
  gap: var(--space-3);
}

:where(.grid-gap-large) {
  gap: var(--space-4);
}

:where(.grid-gap-x-large) {
  gap: var(--space-5);
}
</style>
```

```vue
<!-- components/containers/Columns.vue -->
<script setup>
import { makeLayoutProps } from '@/props/makeLayoutProps.js';

const props = defineProps({
  ...makeLayoutProps({ gap: 'x-large' }),
  /** The most columns the children take. */
  count: { type: Number, default: 2 },
  /** The narrowest a column gets, as a CSS length; a narrower container takes fewer columns. */
  minWidth: { type: String, default: '240px' },
});
</script>

<template>
  <component
    :is="props.tag"
    :class="['columns', `columns-gap-${props.gap}`]"
    :style="{ '--columns-count': props.count, '--columns-min-width': props.minWidth }"
  >
    <slot />
  </component>
</template>

<style scoped>
:where(.columns) {
  columns: var(--columns-count) var(--columns-min-width);
  column-gap: var(--columns-gap);
}

/* Columns have no row gap, so each child has the space under it, and the last child has none. */
:where(.columns) > :slotted(*) {
  break-inside: avoid;
  margin-block-end: var(--columns-gap);
}

:where(.columns) > :slotted(:last-child) {
  margin-block-end: 0;
}

:where(.columns-gap-none) {
  --columns-gap: 0px;
}

:where(.columns-gap-x-small) {
  --columns-gap: var(--space-1);
}

:where(.columns-gap-small) {
  --columns-gap: var(--space-2);
}

:where(.columns-gap-default) {
  --columns-gap: var(--space-3);
}

:where(.columns-gap-large) {
  --columns-gap: var(--space-4);
}

:where(.columns-gap-x-large) {
  --columns-gap: var(--space-5);
}
</style>
```
</details>

### A control draws its own parts
**Priority:** Strongly Recommended · **Enforced by:** [local/no-shared-class](linting.md#localno-shared-class), [local/class-name-prefix](linting.md#localclass-name-prefix), review (which parts a control draws)

A control draws its label, its field, its hint and its error messages from four atoms in `controls/`, wires their ARIA itself, and styles its own parts in its own scoped style:

- `ControlLabel` draws the `<label>` from its `for` prop, with a `required` mark.
- `ControlField` draws the box around the native element, with `prepend` and `append` slots, the `invalid` and `disabled` states, and the focus ring (`.control-field:focus-within`).
- `ControlHint` and `ControlErrorMessages` draw the two lines under the field, each read by its own composable.

The guide has no wrapper like Vuetify's `VInput`: `input`, `textarea` and `select` share no attributes or events, so each control keeps its own native element and composes the atoms itself. `TextField` and `TextArea` differ only in that element, and `Select` builds the same parts around a `<select>`.

A part knows nothing about another: the control builds the hint and the errors, and while it has errors they replace the hint. A consumer passes the text through props or slots (`hint="…"`). The lint reports a class that starts with another component's name (`control-hint` is `ControlHint`'s) and a class that does not start with the file's own name, so a hand-drawn hint in a consumer is caught. The ids of the hint and the error list and the `aria-describedby` value come from composables, because `<script setup>` only wires. The control calls `useId()` itself for the id that joins its label to its input.

<details><summary>Bad</summary>

```vue
<!-- components/settings/SettingsModal.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import RadioOption from '@/components/controls/RadioOption.vue';
</script>

<template>
  <Flex data-component="SettingsModal" direction="column" tag="section">
    <RadioOption value="sprint">Active sprint</RadioOption>
    <!-- The modal draws a hint that RadioOption should draw -->
    <p class="control-hint">Cards from the current sprint.</p>
  </Flex>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/controls/TextField.vue -->
<script setup>
import { useId } from 'vue';
import ControlErrorMessages from '@/components/controls/ControlErrorMessages.vue';
import ControlField from '@/components/controls/ControlField.vue';
import ControlHint from '@/components/controls/ControlHint.vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';
import { useControlHint } from '@/composables/useControlHint.js';
import { useDescribedBy } from '@/composables/useDescribedBy.js';
import { useErrorMessages } from '@/composables/useErrorMessages.js';
import { makeControlProps } from '@/props/makeControlProps.js';

const props = defineProps({
  ...makeControlProps(),
  /** The kind of native input. */
  type: { type: String, default: 'text' },
});
const inputId = useId();
const { hintId, hasHint } = useControlHint(props);
const { errorId, messages, isInvalid } = useErrorMessages(props);
const { describedBy, showsHint } = useDescribedBy({ hintId, hasHint, errorId, isInvalid });
</script>

<template>
  <div :class="['text-field', { invalid: isInvalid }]">
    <ControlLabel :for="inputId">{{ props.label }}</ControlLabel>
    <ControlField :disabled="props.disabled" :invalid="isInvalid">
      <input
        :id="inputId"
        :aria-describedby="describedBy"
        :aria-invalid="isInvalid"
        :disabled="props.disabled"
        :type="props.type"
        class="text-field-input"
      />
    </ControlField>
    <ControlHint v-if="showsHint" :id="hintId">{{ props.hint }}</ControlHint>
    <ControlErrorMessages v-if="isInvalid" :id="errorId" :messages="messages" />
  </div>
</template>
```

```vue
<!-- components/controls/ControlLabel.vue -->
<script setup>
const props = defineProps({
  /** The id of the control the label names. */
  for: { type: String, required: true },
  /** Whether the control is required. */
  required: { type: Boolean, default: false },
});
</script>

<template>
  <label :for="props.for" class="control-label">
    <slot />
    <span v-if="props.required" aria-hidden="true" class="control-label-required">*</span>
  </label>
</template>
```

```vue
<!-- components/controls/ControlField.vue -->
<script setup>
const props = defineProps({
  /** Whether the control is invalid. */
  invalid: { type: Boolean, default: false },
  /** Whether the control is disabled. */
  disabled: { type: Boolean, default: false },
});
</script>

<template>
  <div :class="['control-field', { invalid: props.invalid, disabled: props.disabled }]">
    <span v-if="$slots.prepend" class="control-field-prepend"><slot name="prepend" /></span>
    <slot />
    <span v-if="$slots.append" class="control-field-append"><slot name="append" /></span>
  </div>
</template>

<style scoped>
.control-field {
  display: flex;
  border: 1px solid var(--color-border);
}

.control-field:focus-within {
  outline: 2px solid var(--color-focus);
}

.control-field.invalid {
  border-color: var(--color-danger);
}
</style>
```

```vue
<!-- components/controls/ControlHint.vue -->
<script setup>
const props = defineProps({
  /** The id the control's `aria-describedby` points to. */
  id: { type: String, required: true },
});
</script>

<template>
  <p :id="props.id" class="control-hint"><slot /></p>
</template>
```

```vue
<!-- components/controls/ControlErrorMessages.vue -->
<script setup>
const props = defineProps({
  /** The id the control's `aria-describedby` points to. */
  id: { type: String, required: true },
  /** The messages to list, one per item. */
  messages: { type: /** @type {import('vue').PropType<string[]>} */ (Array), required: true },
});
</script>

<template>
  <ul :id="props.id" class="control-error-messages">
    <li v-for="message in props.messages" :key="message" class="control-error-messages-item">{{ message }}</li>
  </ul>
</template>
```

```vue
<!-- components/controls/RadioOption.vue -->
<script setup>
import ControlHint from '@/components/controls/ControlHint.vue';
import ControlSelection from '@/components/controls/ControlSelection.vue';
import { useControlHint } from '@/composables/useControlHint.js';
import { useDescribedBy } from '@/composables/useDescribedBy.js';
import { useRadioGroup } from '@/composables/useRadioGroup.js';

const props = defineProps({
  /** The value the option selects. */
  value: { type: String, required: true },
  /** Help text under the option. */
  hint: { type: String, default: '' },
});
const { model, name } = useRadioGroup();
const { hintId, hasHint } = useControlHint(props);
const { describedBy } = useDescribedBy({ hintId, hasHint });
</script>

<template>
  <div class="radio-option">
    <ControlSelection v-model="model" :aria-describedby="describedBy" :name="name" :value="props.value" type="radio">
      <template #visual="{ checked }">
        <span class="radio-option-dot"><span v-if="checked" class="radio-option-dot-mark" /></span>
      </template>
      <slot />
    </ControlSelection>
    <ControlHint v-if="hasHint" :id="hintId">{{ props.hint }}</ControlHint>
  </div>
</template>
```

```vue
<!-- components/settings/SettingsModal.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import RadioOption from '@/components/controls/RadioOption.vue';
</script>

<template>
  <Flex data-component="SettingsModal" direction="column" tag="section">
    <RadioOption hint="Cards from the current sprint." value="sprint">Active sprint</RadioOption>
  </Flex>
</template>
```
</details>

### Checkbox, radio and switch share one selection base
**Priority:** Recommended · **Enforced by:** review

`ControlSelection` is the base of `Checkbox`, `Switch` and `RadioOption`. It holds what the three share:

- the `<label>` and the native `<input>`, of `type="checkbox"` or `type="radio"`
- the checked state and the model, read and written by `useSelection`
- the pass-through attributes: `class` and `style` go to the root `<label>`, and the other attributes, such as `aria-*`, `name` and `role`, go to the native input, as in [ARIA attributes pass through](#aria-attributes-pass-through)

Each control draws only its own visual, in the `visual` slot, which receives `checked`, and styles it under its own name: `.checkbox-box`, `.switch-track` and `.radio-option-dot`. `useSelection` reads `checked` three ways: a radio is checked when the model equals its `value`, a checkbox with an array model is checked when the array includes its `value`, and any other checkbox is checked when the model equals `trueValue`. A control that writes its own label, input and checked state repeats the base, and the three drift apart.

<details><summary>Bad</summary>

```vue
<!-- components/controls/Switch.vue -->
<script setup>
const model = defineModel({ type: Boolean, default: false });
</script>

<template>
  <label class="switch">
    <!-- The label, the input and the checked state repeat what ControlSelection holds -->
    <input v-model="model" class="switch-input" type="checkbox" />
    <span class="switch-track" />
    <span class="switch-label"><slot /></span>
  </label>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/controls/ControlSelection.vue -->
<script setup>
import { toRef } from 'vue';
import { useSelection } from '@/composables/useSelection.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';

const props = defineProps({
  /** The kind of native input. */
  type: { type: /** @type {import('vue').PropType<'checkbox' | 'radio'>} */ (String), required: true },
  /** The value a radio, or a checkbox in a group, stands for. */
  value: { type: null, default: undefined },
  /** The model value of a checked single checkbox. */
  trueValue: { type: null, default: true },
  /** The model value of an unchecked single checkbox. */
  falseValue: { type: null, default: false },
});
const model = defineModel({ type: null, default: undefined });
const { isChecked, select } = useSelection({
  model,
  type: toRef(props, 'type'),
  value: toRef(props, 'value'),
  trueValue: toRef(props, 'trueValue'),
  falseValue: toRef(props, 'falseValue'),
});
const { rootAttrs, elementAttrs } = useSplitAttrs();
defineOptions({ inheritAttrs: false });
</script>

<template>
  <label class="control-selection" v-bind="rootAttrs">
    <input
      :checked="isChecked"
      :type="props.type"
      class="control-selection-input"
      v-bind="elementAttrs"
      @change="select(/** @type {HTMLInputElement} */ ($event.target).checked)"
    />
    <span class="control-selection-visual"><slot :checked="isChecked" name="visual" /></span>
    <span class="control-selection-label"><slot /></span>
  </label>
</template>
```

```js
// composables/useSelection.js
import { computed, toValue } from 'vue';

/**
 * Reads and writes the checked state of a checkbox, a radio or a switch.
 *
 * @param {object} options - The model and what the control stands for.
 * @param {import('vue').Ref<unknown>} options.model - The model the control reads and writes.
 * @param {import('vue').MaybeRefOrGetter<'checkbox' | 'radio'>} options.type - The kind of control.
 * @param {import('vue').MaybeRefOrGetter<unknown>} options.value - The value a radio or a checkbox in a group stands for.
 * @param {import('vue').MaybeRefOrGetter<unknown>} options.trueValue - The model value of a checked single checkbox.
 * @param {import('vue').MaybeRefOrGetter<unknown>} options.falseValue - The model value of an unchecked single checkbox.
 * @returns {{
 *   isChecked: import('vue').ComputedRef<boolean>,
 *   select: (checked: boolean) => void,
 * }} Whether the control is checked, and the action that sets the model from a change.
 */
export const useSelection = ({ model, type, value, trueValue, falseValue }) => {
  const isChecked = computed(() => {
    if (toValue(type) === 'radio') return model.value === toValue(value);
    if (Array.isArray(model.value)) return model.value.includes(toValue(value));

    return model.value === toValue(trueValue);
  });

  const select = (checked) => {
    if (toValue(type) === 'radio') {
      model.value = toValue(value);
    } else if (Array.isArray(model.value)) {
      const others = model.value.filter((item) => item !== toValue(value));
      model.value = checked ? [...others, toValue(value)] : others;
    } else {
      model.value = checked ? toValue(trueValue) : toValue(falseValue);
    }
  };

  return { isChecked, select };
};
```

```js
// composables/useSplitAttrs.js
import { computed, useAttrs } from 'vue';

/**
 * Splits the attributes a consumer passes into the ones for a component's root and the ones for the element inside it.
 *
 * @returns {{
 *   rootAttrs: import('vue').ComputedRef<{ class: unknown, style: import('vue').StyleValue }>,
 *   elementAttrs: import('vue').ComputedRef<Record<string, unknown>>,
 * }} The `class` and `style` for the root, and every other attribute for the element that takes them.
 */
export const useSplitAttrs = () => {
  const attrs = useAttrs();
  const rootAttrs = computed(() => ({
    class: attrs.class,
    style: /** @type {import('vue').StyleValue} */ (attrs.style),
  }));
  const elementAttrs = computed(() =>
    Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'class' && name !== 'style')),
  );

  return { rootAttrs, elementAttrs };
};
```

```vue
<!-- components/controls/Switch.vue -->
<script setup>
import ControlSelection from '@/components/controls/ControlSelection.vue';

const model = defineModel({ type: Boolean, default: false });
</script>

<template>
  <ControlSelection v-model="model" :class="['switch', { checked: model }]" role="switch" type="checkbox">
    <template #visual>
      <span class="switch-track"><span class="switch-thumb" /></span>
    </template>
    <slot />
  </ControlSelection>
</template>

<style scoped>
.switch.checked .switch-track {
  background: var(--color-accent);
}
</style>
```
</details>

### Compose through slots
**Priority:** Recommended · **Enforced by:** review

A group of controls takes its members as slot content: `RadioGroup` holds `RadioOption` children, and each option holds its own value, hint and label. An `options` array prop would make the group draw every option, so each new option feature (a hint, an icon, a disabled state) becomes a field in the array that the group has to learn. With slots the option is a component that gains features without changes to the group. `RadioGroup` builds on `ControlGroup`, the `<fieldset>` with a `<legend>`, as `<ControlGroup :legend="props.label" class="radio-group">`. It generates the group's `name` with `useId()` and shares it and its model with the options through `useRadioGroup`, which provides when it is given a group and injects when it is called with none.

<details><summary>Bad</summary>

```vue
<!-- components/settings/SettingsModal.vue -->
<script setup>
import RadioGroup from '@/components/controls/RadioGroup.vue';
import { useSettingsModal } from '@/composables/useSettingsModal.js';

const { setting } = useSettingsModal();
</script>

<template>
  <!-- The options are data, so the group has to draw them -->
  <RadioGroup
    v-model="setting"
    :options="[
      { value: 'sprint', label: 'Active sprint', hint: 'Cards from the current sprint.' },
      { value: 'days', label: 'Last 14 days' },
    ]"
    label="Done column"
  />
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/settings/SettingsModal.vue -->
<script setup>
import RadioGroup from '@/components/controls/RadioGroup.vue';
import RadioOption from '@/components/controls/RadioOption.vue';
import { useSettingsModal } from '@/composables/useSettingsModal.js';

const { setting } = useSettingsModal();
</script>

<template>
  <RadioGroup v-model="setting" label="Done column">
    <RadioOption hint="Cards from the current sprint." value="sprint">Active sprint</RadioOption>
    <RadioOption value="days">Last 14 days</RadioOption>
  </RadioGroup>
</template>
```

```vue
<!-- components/controls/ControlGroup.vue -->
<script setup>
const props = defineProps({
  /** The name of the group, read by assistive technology. */
  legend: { type: String, required: true },
});
</script>

<template>
  <fieldset class="control-group">
    <legend class="control-group-legend">{{ props.legend }}</legend>
    <slot />
  </fieldset>
</template>
```

```vue
<!-- components/controls/RadioGroup.vue -->
<script setup>
import { useId } from 'vue';
import ControlGroup from '@/components/controls/ControlGroup.vue';
import { useRadioGroup } from '@/composables/useRadioGroup.js';

const props = defineProps({
  /** The name of the group, read by assistive technology. */
  label: { type: String, required: true },
});
const model = defineModel({ type: String, default: '' });
useRadioGroup({ model, name: useId() });
</script>

<template>
  <ControlGroup :legend="props.label" class="radio-group"><slot /></ControlGroup>
</template>
```

```js
// composables/useRadioGroup.js
import { inject, provide } from 'vue';

const key = Symbol('radio-group');

/**
 * Shares a radio group's model and name with its options. Given a group, it provides that group to the options below it; called with none, it returns the group the enclosing `RadioGroup` provided.
 *
 * @param {{ model: import('vue').Ref<string>, name: string }} [group] - The model and name to provide.
 * @returns {{ model: import('vue').Ref<string>, name: string }} The model and name of the group.
 */
export const useRadioGroup = (group) => {
  if (group) {
    provide(key, group);

    return group;
  }

  return /** @type {{ model: import('vue').Ref<string>, name: string }} */ (inject(key));
};
```
</details>

### A text part is a prop, a markup part is a family component
**Priority:** Recommended · **Enforced by:** [local/no-shared-class](linting.md#localno-shared-class) (a consumer that writes a family's class), review (the rest)

A family is a root component with part components, such as `Card` with `CardHeader`, `CardBody` and `CardFooter`. A part whose content is text is a prop the root draws: `<Card text="Paid monthly." title="Billing" />` draws its own header and body. A part whose content is markup is a part component the consumer puts in the root's default slot. A part has one form, chosen by what its content is, and the parts of a family are in the same folder.

The naming rule gives `.card-header` to `CardHeader`, so the lint reports a consumer that writes `<Block class="card-header">`, and the consumer uses `<CardHeader>`. The lint cannot tell text from markup, so that choice is for review.

| Family | Text props | Part components | Shared state |
|---|---|---|---|
| `Card` | `title`, `text` | `CardHeader`, `CardBody`, `CardFooter` | none |
| `Modal` | `title` | `ModalHeader`, `ModalBody`, `ModalFooter` | the open state, through its composable |
| `Tabs` | none | `Tab`, `TabPanel` | the active tab, through `useTabs`, as `RadioGroup` shares its model |
| `List` | none on the root | `ListItem`, with `title` and `subtitle` | none |
| `PlainTable` | `caption` | `TableHead`, `TableBody`, `TableFoot`, `TableRow`, `TableCell` | none |
| `ControlGroup` | `legend` | none | none |

Each group provides its state to its own children with provide and inject, in `useRadioGroup` and `useTabs`, so two groups on one page stay separate. State at module level would join every group in the app.

<details><summary>Bad</summary>

```vue
<!-- components/billing/BillingDetails.vue -->
<script setup>
import Block from '@/components/containers/Block.vue';
import Card from '@/components/containers/Card.vue';
import CardBody from '@/components/containers/CardBody.vue';
</script>

<template>
  <Card>
    <!-- card-header is CardHeader's class -->
    <Block class="card-header">Billing</Block>
    <CardBody>Paid monthly.</CardBody>
  </Card>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/containers/Card.vue -->
<script setup>
import CardBody from '@/components/containers/CardBody.vue';
import CardHeader from '@/components/containers/CardHeader.vue';

const props = defineProps({
  /** The heading of the card. */
  title: { type: String, default: '' },
  /** The text of the card. */
  text: { type: String, default: '' },
});
</script>

<template>
  <section class="card">
    <slot>
      <CardHeader v-if="props.title">{{ props.title }}</CardHeader>
      <CardBody v-if="props.text">{{ props.text }}</CardBody>
    </slot>
  </section>
</template>
```

```vue
<!-- components/containers/CardHeader.vue -->
<template>
  <header class="card-header"><slot /></header>
</template>
```

```vue
<!-- components/billing/BillingSummary.vue -->
<script setup>
import Card from '@/components/containers/Card.vue';
</script>

<template>
  <Card text="Paid monthly." title="Billing" />
</template>
```

```vue
<!-- components/billing/BillingDetails.vue -->
<script setup>
import Card from '@/components/containers/Card.vue';
import CardBody from '@/components/containers/CardBody.vue';
import CardFooter from '@/components/containers/CardFooter.vue';
import CardHeader from '@/components/containers/CardHeader.vue';
import Button from '@/components/controls/Button.vue';
</script>

<template>
  <Card>
    <CardHeader>Billing <a href="/billing/history">History</a></CardHeader>
    <CardBody>Paid monthly.</CardBody>
    <CardFooter><Button>Change plan</Button></CardFooter>
  </Card>
</template>
```

```vue
<!-- components/display/PlainTable.vue -->
<script setup>
const props = defineProps({
  /** The caption of the table. */
  caption: { type: String, default: '' },
});
</script>

<template>
  <table class="plain-table">
    <caption v-if="props.caption" class="plain-table-caption">
      {{
        props.caption
      }}
    </caption>
    <slot />
  </table>
</template>
```

```vue
<!-- components/display/TableHead.vue -->
<template>
  <thead class="table-head">
    <slot />
  </thead>
</template>
```

```vue
<!-- components/display/TableBody.vue -->
<template>
  <tbody class="table-body">
    <slot />
  </tbody>
</template>
```

```vue
<!-- components/display/TableFoot.vue -->
<template>
  <tfoot class="table-foot">
    <slot />
  </tfoot>
</template>
```

```vue
<!-- components/display/TableRow.vue -->
<template>
  <tr class="table-row">
    <slot />
  </tr>
</template>
```

```vue
<!-- components/display/TableCell.vue -->
<script setup>
const props = defineProps({
  /** Whether the cell is a header, drawn as a `th`. */
  header: { type: Boolean, default: false },
  /** What a header cell names, for assistive technology. */
  scope: { type: /** @type {import('vue').PropType<'col' | 'row' | ''>} */ (String), default: '' },
});
</script>

<template>
  <component
    :is="props.header ? 'th' : 'td'"
    :scope="props.header && props.scope ? props.scope : undefined"
    class="table-cell"
  >
    <slot />
  </component>
</template>
```

```vue
<!-- components/display/DataTable.vue -->
<script setup>
import PlainTable from '@/components/display/PlainTable.vue';
import TableBody from '@/components/display/TableBody.vue';
import TableCell from '@/components/display/TableCell.vue';
import TableHead from '@/components/display/TableHead.vue';
import TableRow from '@/components/display/TableRow.vue';

const props = defineProps({
  /** The columns: the key to read in each item and the title of its header. */
  headers: { type: /** @type {import('vue').PropType<{ key: string, title: string }[]>} */ (Array), required: true },
  /** The rows, one object per row. */
  items: { type: /** @type {import('vue').PropType<Record<string, unknown>[]>} */ (Array), default: () => [] },
  /** The caption of the table. */
  caption: { type: String, default: '' },
});
</script>

<template>
  <PlainTable :caption="props.caption">
    <TableHead>
      <TableRow>
        <TableCell v-for="header in props.headers" :key="header.key" header scope="col">{{ header.title }}</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow v-for="(item, index) in props.items" :key="index">
        <TableCell v-for="header in props.headers" :key="header.key">
          <slot :item="item" :name="header.key">{{ item[header.key] }}</slot>
        </TableCell>
      </TableRow>
    </TableBody>
  </PlainTable>
</template>
```

```vue
<!-- components/containers/List.vue -->
<script setup>
const props = defineProps({
  /** The element to render. */
  tag: { type: /** @type {import('vue').PropType<'ul' | 'ol'>} */ (String), default: 'ul' },
});
</script>

<template>
  <component :is="props.tag" class="list"><slot /></component>
</template>
```

```vue
<!-- components/containers/ListItem.vue -->
<script setup>
const props = defineProps({
  /** The first line of the item. */
  title: { type: String, default: '' },
  /** The second line of the item. */
  subtitle: { type: String, default: '' },
});
</script>

<template>
  <li class="list-item">
    <span v-if="props.title" class="list-item-title">{{ props.title }}</span>
    <span v-if="props.subtitle" class="list-item-subtitle">{{ props.subtitle }}</span>
    <slot />
  </li>
</template>
```
</details>

### ARIA attributes pass through
**Priority:** Strongly Recommended · **Enforced by:** review

A component takes `aria-*` attributes from its consumer as plain attributes and binds them to the element that needs them. Vue puts fallthrough attributes on the root element, which for a modal is the scrim or the `Teleport` wrapper, so the component sets `inheritAttrs: false` and splits the attributes with `useSplitAttrs` from [the selection base](#checkbox-radio-and-switch-share-one-selection-base): `class` and `style` go to the root (the scrim), and the other attributes go to the element that needs them (the one with `role="dialog"`). The consumer then writes `aria-label` and `aria-describedby` as it would on a native element, and the component adds no prop for each one. The `Modal` examples show only this rule: the `title` prop is the text part of the family, which `Modal` draws as its heading.

A component declares `ariaLabel` only when it also shows the name (a tooltip or hidden text), hands it to two elements, or binds it on an element its other attributes never reach. Handing it to one inner element is no reason for the prop: `useSplitAttrs` already sends the attribute there. Vue fills the prop from the same `aria-label` attribute, so the consumer writes `aria-label` either way. A name for one part of a component is `<part>AriaLabel`, as Vuetify's `VPagination` takes `nextAriaLabel`.

A name the component cannot work without is `required`. For `vue-tsc` to accept that, the project sets this option in its `jsconfig.json` (or `tsconfig.json`):

```json
{
  "vueCompilerOptions": { "htmlAttributes": [] }
}
```

`@vue/language-core` defaults `htmlAttributes` to `['aria-*']` and then type-checks `aria-label` as the native attribute only, so a required `ariaLabel` reports every caller. With the option, `vue-tsc` maps `aria-label` to the `ariaLabel` prop as Vue does at runtime.

<details><summary>Bad</summary>

```vue
<!-- components/containers/Modal.vue -->
<script setup>
defineProps({
  /** The heading of the dialog. */
  title: { type: String, default: '' },
  /** The accessible name of the dialog. */
  label: { type: String, default: '' },
  /** The id of the element that describes the dialog. */
  describedby: { type: String, default: '' },
});
</script>

<template>
  <Teleport to="body">
    <div class="modal-scrim">
      <section :aria-describedby="describedby" :aria-label="label" aria-modal="true" class="modal" role="dialog">
        <h2 class="modal-title">{{ title }}</h2>
        <slot />
      </section>
    </div>
  </Teleport>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/containers/Modal.vue -->
<script setup>
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';

defineProps({
  /** The heading of the dialog. */
  title: { type: String, default: '' },
});
const { rootAttrs, elementAttrs } = useSplitAttrs();
defineOptions({ inheritAttrs: false });
</script>

<template>
  <Teleport to="body">
    <div class="modal-scrim" v-bind="rootAttrs">
      <section aria-modal="true" class="modal" role="dialog" v-bind="elementAttrs">
        <h2 class="modal-title">{{ title }}</h2>
        <slot />
      </section>
    </div>
  </Teleport>
</template>
```

```vue
<!-- components/settings/SettingsModal.vue -->
<script setup>
import Modal from '@/components/containers/Modal.vue';
</script>

<template>
  <Modal aria-describedby="settings-help" aria-label="Settings" title="Settings">
    <p id="settings-help">Changes apply to every board.</p>
  </Modal>
</template>
```
</details>

### Attributes come in one order
**Priority:** Recommended · **Enforced by:** `vue/attributes-order`

The attributes on a template tag come in the order below, so a tag reads the same in every file. Attributes in one group are alphabetical, and a binding sorts by its name without the `:`. `eslint --fix` applies the order.

| # | Group | Attributes |
|---|---|---|
| 1 | Definition | `is`, `:is` |
| 2 | List | `v-for` |
| 3 | Conditionals | `v-if`, `v-else-if`, `v-else`, `v-show`, `v-cloak` |
| 4 | Render modifiers | `v-once`, `v-pre` |
| 5 | Global | `id`, `:id` |
| 6 | Unique and slot | `key`, `:key`, `ref`, `:ref`, `v-slot` or `#name`, `slot`, `slot-scope` |
| 7 | Two-way binding | `v-model` |
| 8 | Other directives | `v-tooltip` and other custom directives |
| 9 | Bindings | `:label`, `:class` and so on |
| 10 | Static and boolean | `class`, `name`, `required` and so on |
| 11 | Content | `v-text`, `v-html` |
| 12 | Events | `@click` and so on |

A static attribute and its binding are in different groups, so `class` and `:class` are not side by side. `v-bind="object"` has no position of its own. In Vue 3 the later value wins when both set the same attribute, except for `class`, `style` and listeners, which merge, so moving an attribute past it can change the value that applies. When an attribute or a binding is out of order across a `v-bind="object"`, the rule reports it and leaves the fix to the author. It still moves an event, which can change the order in which two handlers of that event run. The order differs from the Vue style guide's in two places, which [Vue Style Guide Overrides](overrides.md) records.

The first tag in the Good example has an attribute from every group, as a reference for the positions only. Real markup never combines them: `vue/no-duplicate-attributes` reports `name` beside `:name`, and `vue/no-v-text-v-html-on-component` reports `v-text` on a component. The other tags are ordinary markup.

<details><summary>Bad</summary>

```vue
<template>
  <TextField
    class="ticket-title-field"
    name="title"
    @blur="commit"
    :label="label"
    required
    v-model="title"
    :error-messages="error"
    id="title"
  />
</template>
```
</details>

<details><summary>Good</summary>

```vue
<template>
  <component
    :is="panel"
    v-for="ticket in tickets"
    v-show="visible"
    v-once
    id="ticket-panel"
    :key="ticket.code"
    ref="panelRef"
    v-model="title"
    v-tooltip="hint"
    :aria-label="label"
    :class="{ open }"
    :name="fieldName"
    aria-live="polite"
    class="ticket-panel"
    disabled
    name="title"
    v-text="summary"
    @blur="commit"
    @click.stop="toggle"
    @update:model-value="save"
  />

  <Flex v-if="ticket" :gap="8" align="center" class="ticket-title" @click="open">
    <TextField
      id="title"
      ref="field"
      v-model="title"
      :error-messages="error"
      :label="label"
      class="ticket-title-field"
      name="title"
      required
      @blur="commit"
      @keydown.esc="cancel"
    />
  </Flex>

  <Button v-else-if="canAdd" :disabled="busy" size="small" @click="add">Add</Button>

  <Modal v-else v-bind="$attrs" :max-width="440" class="ticket-modal" @close="close">
    <template #actions="{ busy }">
      <Button :disabled="busy" type="submit">Save</Button>
    </template>
  </Modal>

  <input :id="inputId" :value="value" autofocus class="text-field-input" type="text" @input="update" />
</template>
```
</details>

### No `v-html`
**Priority:** Essential · **Enforced by:** `vue/no-v-html`

`v-html` renders a string as markup, so any user text in it is a cross-site scripting hole. The one exception is a Markdown renderer whose HTML passes through a sanitizer first. That line has a disable comment naming the sanitizer, so a reviewer can check it.

<details><summary>Bad</summary>

```vue
<!-- components/ticket/CommentItem.vue -->
<script setup>
defineProps({
  /** The text of the comment. */
  body: { type: String, default: '' },
});
</script>

<template>
  <p v-html="body" />
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/containers/Markdown.vue -->
<script setup>
import { useMarkdown } from '@/composables/useMarkdown.js';

const props = defineProps({
  /** The Markdown text to render. */
  source: { type: String, default: '' },
});
const { html } = useMarkdown(() => props.source);
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- useMarkdown sanitizes the HTML with DOMPurify -->
  <div class="markdown" v-html="html" />
</template>
```
</details>

## Design

### A component's shape is approved before it is written
**Priority:** Recommended · **Enforced by:** review

Each new or changed component is written down as a shape, with no Vue file, and approved together with the mockup. A shape lists:

- the file and its folder
- the tier, and the reason for that folder
- the root class
- the props, each with its type and either its default or `required`, named from Vuetify where Vuetify has the concept
- the model, the emits and the slots
- shares: a composable or provide and inject the component uses to share state with its children
- the precedent it follows, as a `file:line`
- one usage line at the consumer

Once approved, a change to a file, folder, class, prop, slot or emit stops for a new approval. A shape catches a wrong API, such as an `options` prop on `RadioGroup`, before any code exists.

<details><summary>Bad</summary>

```
RadioGroup
  props   options: Array
```
</details>

<details><summary>Good</summary>

```
src/components/controls/RadioGroup.vue      generic molecule
  class   radio-group
  props   label: String, required
  model   String
  slots   default: RadioOption children
  shares  model and name with its options through useRadioGroup()
  follows src/components/controls/TextField.vue:12

src/components/controls/RadioOption.vue     atom
  class   radio-option
  props   value: String, required
          hint: String, default ''
  model   from the enclosing RadioGroup
  slots   default: the label text
  follows src/components/controls/TextField.vue:12

src/components/settings/SettingsModal.vue   domain organism, settings (changed)
  uses    <RadioGroup v-model="setting" label="Done column">
            <RadioOption value="sprint" hint="Cards from the current sprint.">Active sprint</RadioOption>
            <RadioOption value="days">Last 14 days</RadioOption>
          </RadioGroup>
```
</details>
