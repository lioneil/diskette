# Styling

A component's styles are scoped to it and built from the design system's tokens. Global CSS is kept for the vendored design system and a short list of rules that cannot be scoped.

## Scope

### Scoped by default
**Priority:** Strongly Recommended · **Enforced by:** [local/no-global-component-class](linting.md#localno-global-component-class) for a class a component renders that `app.css` styles, and review for the rest

A component's styles go in its own `<style scoped>` block, so they apply only to its markup and are deleted with it. Two pseudo-classes style markup the scope attribute does not cover: `:deep()` styles HTML a component renders through `v-html` and the inside of a child component, and `:slotted()` styles the content a parent passes into a slot.

<details><summary>Bad</summary>

```css
/* styles/app.css */
.kanban-card {
  padding: var(--space-2);
  border: 1px solid var(--border);
}

.markdown pre {
  border-radius: var(--radius-control);
}
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/board/KanbanCard.vue -->
<script setup>
import Block from '@/components/containers/Block.vue';
</script>

<template>
  <Block class="kanban-card" tag="article"><slot /></Block>
</template>

<style scoped>
.kanban-card {
  padding: var(--space-2);
  border: 1px solid var(--border);
}
</style>
```

```vue
<!-- components/containers/Markdown.vue -->
<style scoped>
.markdown :deep(pre) {
  border-radius: var(--radius-control);
}
</style>
```
</details>

### Layout CSS is in the primitives
**Priority:** Recommended · **Enforced by:** review

Layout CSS (`display`, `gap` and alignment) is in `Flex` and `Grid`, and a component sets it through their props: `gap`, `align`, `justify`, `direction` and `columns`. The scoped style of a component outside the generic folders holds only what is its own, such as its padding, border and colors, on its root class and its parts. A component with nothing of its own to style has no class and no style. A child's column span in a `Grid` is a rule on the child's own class.

The primitives write their rules inside `:where()`, which has no specificity, so a consumer's root class always overrides them. A consumer changes a layout at a breakpoint with a media query on its own root class, such as `@media (width < 40rem) { .kanban-toolbar { flex-direction: column; } }`, which wins because the primitives' rules are in `:where()`. The primitives' root classes (`block`, `flex`, `grid`, `list-item`, `table-row` and `table-cell`) match common utility class names, so a project whose vendored stylesheet defines those classes renames them in the vendored file or keeps that stylesheet out of the app.

<details><summary>Bad</summary>

```vue
<!-- components/board/KanbanToolbar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
</script>

<template>
  <Flex class="kanban-toolbar"><slot /></Flex>
</template>

<style scoped>
/* The layout is repeated here, and Flex has props for it */
.kanban-toolbar {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  padding: var(--space-2);
}
</style>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/board/KanbanToolbar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
</script>

<template>
  <Flex align="center" class="kanban-toolbar" gap="small"><slot /></Flex>
</template>

<style scoped>
.kanban-toolbar {
  padding: var(--space-2);
}
</style>
```
</details>

## Names

### A class starts with its component's name
**Priority:** Strongly Recommended · **Enforced by:** [local/class-name-prefix](linting.md#localclass-name-prefix), [local/no-shared-class](linting.md#localno-shared-class)

A class a component writes is the component's file name in kebab case, and each part extends it with a hyphen; [A class outside the generic folders is for the component's own styles](#a-class-outside-the-generic-folders-is-for-the-components-own-styles) sets which classes a component writes at all. A modifier is a bare class on the root that changes how the component looks or behaves, with no prefix: `.text-field.invalid`. `local/class-name-prefix` reports a class that does not start with the file's own name, and `local/no-shared-class` reports a class that starts with another component's name, so a reader finds the file that writes a class from the class alone.

The prefix rule accepts the classes in its `modifiers` option (by default `active`, `checked`, `disabled`, `invalid`, `loading`, `open` and `selected`) on an element that also has the root class, and in a scoped selector together with the root class, as in `.text-field.invalid`. The modifier follows a value the component already has: a state such as `isInvalid` from `useErrorMessages`, or a prop such as a `flush` that a family's parts share, which writes `flushed`. The option replaces the default list, so a project that adds a modifier lists the defaults with it, as `modifiers: ['active', 'checked', 'disabled', 'invalid', 'loading', 'open', 'selected', 'flushed']`.

| File | Classes |
|---|---|
| `controls/ControlLabel.vue` | `.control-label` |
| `controls/RadioOption.vue` | `.radio-option`, `.radio-option-dot`, `.radio-option-dot-mark` |
| `controls/TextField.vue` | `.text-field`, `.text-field-input`, `.text-field.invalid` |

<details><summary>Bad</summary>

```vue
<!-- components/controls/TextField.vue -->
<script setup>
defineProps({
  /** Whether the value is invalid. */
  invalid: { type: Boolean, default: false },
});
</script>

<template>
  <!-- field and field-input do not start with the file's name -->
  <div :class="{ invalid }" class="field">
    <input class="field-input" />
  </div>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/controls/TextField.vue -->
<script setup>
defineProps({
  /** Whether the value is invalid. */
  invalid: { type: Boolean, default: false },
});
</script>

<template>
  <div :class="{ invalid }" class="text-field">
    <input class="text-field-input" />
  </div>
</template>

<style scoped>
.text-field.invalid .text-field-input {
  border-color: var(--color-danger);
}
</style>
```
</details>

### A class outside the generic folders is for the component's own styles
**Priority:** Strongly Recommended · **Enforced by:** [local/no-unstyled-class](linting.md#localno-unstyled-class)

Outside the generic folders (domain folders, `shells/`, `renderless/`, `layouts/`, `pages/` and `App.vue`), a class exists for the component's own `<style scoped>`. `local/no-unstyled-class` reports a class a component writes, in `class`, `:class` or a `*-class` prop, that no selector of its scoped style names, and a file with no scoped style reports every class it writes. A component whose look the primitives already give writes no class. When a test or a debugging session needs to find it, it identifies itself with `data-component="<PascalName>"`. A molecule or an organism that draws something the primitives do not keeps its prefixed classes and styles them in its own scoped style.

<details><summary>Bad</summary>

```vue
<!-- components/board/KanbanToolbar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
</script>

<template>
  <!-- kanban-toolbar only names the component, and nothing styles it -->
  <Flex align="center" class="kanban-toolbar" gap="small"><slot /></Flex>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/board/KanbanToolbar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
</script>

<template>
  <Flex align="center" data-component="KanbanToolbar" gap="small"><slot /></Flex>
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
</details>

### Class names spelled out in full
**Priority:** Strongly Recommended · **Enforced by:** review

A class name is made of whole words joined by hyphens: `header`, `description`, `button`, `divider`, `button-small`, `button-x-small`. An abbreviation such as `hdr`, `desc`, `btn`, `sep`, `sm` or `xs` has to be decoded by every reader, and two people shorten the same word in different ways, so a search for one misses the other. The words come after the component's name, as [A class starts with its component's name](#a-class-starts-with-its-components-name) sets out. A class a vendored design system defines keeps the design system's spelling until a control takes it over, as [A vendored design system moves into the controls](#a-vendored-design-system-moves-into-the-controls) describes.

<details><summary>Bad</summary>

```vue
<!-- components/ticket/TicketCard.vue -->
<script setup>
import Block from '@/components/containers/Block.vue';

defineProps({
  /** The heading of the card. */
  title: { type: String, required: true },
  /** The line of text under the heading. */
  summary: { type: String, default: '' },
});
</script>

<template>
  <Block class="ticket-card" tag="article">
    <h3 class="ticket-card-hdr">{{ title }}</h3>
    <p class="ticket-card-desc">{{ summary }}</p>
  </Block>
</template>

<style scoped>
.ticket-card {
  border: 1px solid var(--border);
}

.ticket-card-hdr {
  font-weight: 600;
}

.ticket-card-desc {
  color: var(--text-dim);
}
</style>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/ticket/TicketCard.vue -->
<script setup>
import Block from '@/components/containers/Block.vue';

defineProps({
  /** The heading of the card. */
  title: { type: String, required: true },
  /** The line of text under the heading. */
  summary: { type: String, default: '' },
});
</script>

<template>
  <Block class="ticket-card" tag="article">
    <h3 class="ticket-card-header">{{ title }}</h3>
    <p class="ticket-card-description">{{ summary }}</p>
  </Block>
</template>

<style scoped>
.ticket-card {
  border: 1px solid var(--border);
}

.ticket-card-header {
  font-weight: 600;
}

.ticket-card-description {
  color: var(--text-dim);
}
</style>
```
</details>

## Values

### Tokens only
**Priority:** Essential · **Enforced by:** Stylelint `color-no-hex` and `color-named` (hex and named colors), review (color functions, spacing, radii, shadows)

Colors, spacing, radii and shadows come from the design system's custom properties. A theme or a dark mode then changes every component by changing the tokens. Stylelint reports hex colors and named colors. It does not report the `rgb()`, `rgba()`, `hsl()` and `hsla()` color functions, so review catches those, along with spacing, radii and shadows.

<details><summary>Bad</summary>

```vue
<!-- components/feedback/Badge.vue -->
<style scoped>
.badge {
  padding: 2px 6px;
  color: white;
  background: #2f6fed;
  border-radius: 999px;
}
</style>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/feedback/Badge.vue -->
<style scoped>
.badge {
  padding: var(--space-1) var(--space-2);
  color: var(--text-on-accent);
  background: var(--accent);
  border-radius: var(--radius-pill);
}
</style>
```
</details>

### Content in a colored container takes the soft variant
**Priority:** Recommended · **Enforced by:** review

A colored, contextual container is a `Banner` or alert with a `color` of `info`, `success`, `warning` or `error`. What it holds takes the same `color` with `variant="soft"`. A soft color is the color at about 14% opacity (Vuetify's `tonal`), so a soft card or button reads a step deeper on the container's own soft fill, and close to it on a plain surface. A button in the container is `<Button color="warning" variant="soft">`: no border, the 14% fill, the color as text, and a deeper fill on hover. A nested card or panel is `<Sheet color="warning" variant="soft">` in place of a plain surface, with no border. A neutral surface or an outline button inside a colored container breaks the container's color, and this rule prevents it.

<details><summary>Bad</summary>

```vue
<!-- components/feedback/SyncWarning.vue -->
<template>
  <Banner color="warning">
    <Sheet bg-color="surface" border>
      <p>The last sync failed.</p>
    </Sheet>
    <Button variant="outline">Retry</Button>
  </Banner>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/feedback/SyncWarning.vue -->
<template>
  <Banner color="warning">
    <Sheet color="warning" variant="soft">
      <p>The last sync failed.</p>
    </Sheet>
    <Button color="warning" variant="soft">Retry</Button>
  </Banner>
</template>
```
</details>

## Global CSS

### Global CSS only for a vendored design system and the few rules that cannot be scoped
**Priority:** Strongly Recommended · **Enforced by:** review

`styles/` has the vendored design system's files, copied unchanged, and one small file of rules that cannot be scoped: rules for `html` and `body`, and rules for markup that no single component renders. Each rule in that file has a comment saying why it is global.

<details><summary>Bad</summary>

```css
/* styles/app.css */
body {
  overflow: hidden;
}

.sidebar {
  width: 260px;
}
```
</details>

<details><summary>Good</summary>

```css
/* styles/app.css */

/* The app scrolls inside its panes; the page itself never scrolls. A component cannot style body. */
body {
  overflow: hidden;
}
```
</details>

### A vendored design system moves into the controls
**Priority:** Recommended · **Enforced by:** [local/class-name-prefix](linting.md#localclass-name-prefix) (its `allow` option), review

A control takes over the vendored rules it uses and writes them in its own scoped style, under its own name: the vendored `.field` rules for a text input become `.text-field` rules in `TextField.vue`. Until a control is moved, the `allow` option of [local/class-name-prefix](linting.md#localclass-name-prefix) lists, for that file, the vendored classes it still writes. Each move removes the rules from the vendored file and the names from `allow`, so the vendored file shrinks until the design system's own tokens are what is left.

```js
// eslint.config.js
'local/class-name-prefix': ['error', { allow: { 'controls/TextField.vue': ['field'] } }]
```

<details><summary>Bad</summary>

```vue
<!-- components/controls/TextField.vue -->
<script setup>
import { useId } from 'vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';

const inputId = useId();
</script>

<template>
  <!-- The vendored class stays in the markup, and the rules stay in the vendored file -->
  <div class="field">
    <ControlLabel :for="inputId">Name</ControlLabel>
    <input :id="inputId" class="text-field-input" />
  </div>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/controls/TextField.vue -->
<script setup>
import { useId } from 'vue';
import ControlLabel from '@/components/controls/ControlLabel.vue';

const inputId = useId();
</script>

<template>
  <div class="text-field">
    <ControlLabel :for="inputId">Name</ControlLabel>
    <input :id="inputId" class="text-field-input" />
  </div>
</template>

<style scoped>
.text-field-input {
  border: 1px solid var(--color-border);
}
</style>
```
</details>
