# Icons

Every icon is a small component in `components/icons/`, copied from an icon set and painted with the text color around it. Two-tone artwork, such as a freehand illustration, is a component in `components/illustrations/`; see [Illustrations](#illustrations).

## Files

### One SFC per icon
**Priority:** Essential · **Enforced by:** `local/icon-shape` (the `Icon<Name>.vue` file name and a single `<svg>` root, for files in `components/icons/`), review (no script, and that every icon is in that folder)

Each icon is its own file, `components/icons/Icon<Name>.vue`, such as `IconSearch.vue`. Its template is a single `<svg>` and it has no script. A build then bundles only the icons a project imports, and a template names its icon by import. The `<svg>` has `width="1em"` and `height="1em"` and no class, so an icon with no `size` takes the size of the text around it. A consumer sizes an icon with the `size` attribute on the icon component, which takes the names Vuetify's `VIcon` uses: `x-small` is 12px, `small` is 14px, `default` is 16px, `large` is 18px and `x-large` is 24px. The icon file stays template-only: `size` is not a prop, so it falls through to the `<svg>`, and five `svg[size]` rules beside the `svg` reset in the app's global stylesheet set the sizes (shown below). `size` is not an SVG attribute, so browsers and Vue accept it without complaint and an HTML validator flags it.

<details><summary>Bad</summary>

```vue
<!-- components/controls/Icon.vue, one component that draws every icon from a map of path strings -->
<script setup>
import { icons } from '@/components/controls/icons.js';

defineProps({ name: { type: String, required: true } });
</script>

<template>
  <svg aria-hidden="true" height="1em" viewBox="0 0 24 24" width="1em" v-html="icons[name]" />
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- Lucide "search", https://lucide.dev/icons/search -->
<template>
  <svg aria-hidden="true" fill="none" height="1em" stroke="currentColor" viewBox="0 0 24 24" width="1em">
    <path d="m21 21-4.34-4.34" />
    <circle cx="11" cy="11" r="8" />
  </svg>
</template>
```
</details>

The sizes are in the app's global stylesheet, next to the reset that every `svg` gets:

```css
/* styles/app.css */
svg {
  flex-shrink: 0;
  vertical-align: middle;
}

svg[size='x-small'] {
  font-size: 12px;
}

svg[size='small'] {
  font-size: 14px;
}

svg[size='default'] {
  font-size: 16px;
}

svg[size='large'] {
  font-size: 18px;
}

svg[size='x-large'] {
  font-size: 24px;
}
```

<details><summary>Bad</summary>

```vue
<!-- components/controls/SearchBox.vue, a class that exists only to size the icon -->
<template>
  <IconSearch class="search-box-icon" />
</template>

<style scoped>
.search-box-icon {
  font-size: 14px;
}
</style>
```
</details>

<details><summary>Good</summary>

```vue
<template>
  <IconSearch size="small" />
</template>
```
</details>

### Lucide first, Tabler as the fallback, copied verbatim
**Priority:** Essential · **Enforced by:** review

Icons come from [Lucide](https://lucide.dev/). An icon Lucide does not have comes from [Tabler](https://tabler.io/icons). Fetch a Lucide icon's SVG from `https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/<name>.svg` and keep its elements and their values unchanged, so the icons share one stroke weight and one grid. Only the order of the attributes changes, because `eslint --fix` applies `vue/attributes-order` to them. A comment above the template names the icon and its URL. Any other source is agreed with the project owner first.

<details><summary>Bad</summary>

```vue
<!-- a search glyph drawn by hand, with no source -->
<template>
  <svg aria-hidden="true" fill="none" height="1em" stroke="currentColor" viewBox="0 0 24 24" width="1em">
    <circle cx="10" cy="10" r="7" />
    <path d="M15 15l6 6" />
  </svg>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- Lucide "search", https://lucide.dev/icons/search -->
<template>
  <svg aria-hidden="true" fill="none" height="1em" stroke="currentColor" viewBox="0 0 24 24" width="1em">
    <path d="m21 21-4.34-4.34" />
    <circle cx="11" cy="11" r="8" />
  </svg>
</template>
```
</details>

## Paint and accessibility

### `currentColor` on the paint
**Priority:** Essential · **Enforced by:** `local/icon-shape`

The icon's paint is `currentColor`: `stroke="currentColor"` for outline sets such as Lucide, and `fill="currentColor"` for filled sets. The icon then takes the text color of the button or link it is in, including hover and disabled states.

<details><summary>Bad</summary>

```vue
<template>
  <svg aria-hidden="true" fill="none" height="1em" stroke="#1f2328" viewBox="0 0 24 24" width="1em">
    <path d="m21 21-4.34-4.34" />
    <circle cx="11" cy="11" r="8" />
  </svg>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<template>
  <svg aria-hidden="true" fill="none" height="1em" stroke="currentColor" viewBox="0 0 24 24" width="1em">
    <path d="m21 21-4.34-4.34" />
    <circle cx="11" cy="11" r="8" />
  </svg>
</template>
```
</details>

### Decorative
**Priority:** Essential · **Enforced by:** `local/icon-shape` (`aria-hidden="true"` on the `<svg>`), review (the label on the control around it)

Every icon's `<svg>` has `aria-hidden="true"`, so a screen reader skips it. The button or link around the icon has the accessible name, as visible text or an `aria-label`. The lint reads the icon file only, so it cannot see the unlabeled button in the Bad example.

<details><summary>Bad</summary>

```vue
<template>
  <Button variant="text">
    <IconSearch />
  </Button>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<template>
  <Button aria-label="Search" variant="text">
    <IconSearch />
  </Button>
</template>
```
</details>

## Icons chosen by data

### An icon chosen by data holds the component
**Priority:** Recommended · **Enforced by:** review

When data decides which icon to show, the data holds the icon component itself, `{ label: 'Light', icon: IconSun }`, and the template renders it with `<component :is="item.icon" />`. A string name would need a lookup map, and a typo in it would show nothing without an error.

<details><summary>Bad</summary>

```vue
<!-- components/settings/ThemeList.vue -->
<script setup>
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import Icon from '@/components/controls/Icon.vue';

const themes = [
  { id: 'light', label: 'Light', icon: 'sun' },
  { id: 'dark', label: 'Dark', icon: 'moon' },
];
</script>

<template>
  <List>
    <ListItem v-for="item in themes" :key="item.id">
      <Icon :name="item.icon" />
      {{ item.label }}
    </ListItem>
  </List>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/settings/ThemeList.vue -->
<script setup>
import List from '@/components/containers/List.vue';
import ListItem from '@/components/containers/ListItem.vue';
import IconMoon from '@/components/icons/IconMoon.vue';
import IconSun from '@/components/icons/IconSun.vue';

const themes = [
  { id: 'light', label: 'Light', icon: IconSun },
  { id: 'dark', label: 'Dark', icon: IconMoon },
];
</script>

<template>
  <List>
    <ListItem v-for="item in themes" :key="item.id">
      <component :is="item.icon" />
      {{ item.label }}
    </ListItem>
  </List>
</template>
```
</details>

## Illustrations

### Illustrations in their own folder
**Priority:** Recommended · **Enforced by:** review (the folder, the two custom properties, and `aria-hidden`)

An illustration is drawn artwork in two tones, such as a Streamline Freehand duotone, shown larger than an icon: a menu glyph in the sidebar or the picture of an empty or offline state. Each one is its own file, `components/illustrations/Illustration<Name>.vue`, such as `IllustrationPlug.vue`, with a single `<svg>` root, no script and `aria-hidden="true"`. Its two paint groups are `fill="var(--illustration-ink, currentColor)"` and `fill="var(--illustration-tint, currentColor)"`. Its own classes start with its kebab name, as in `illustration-plug`.

The component that shows an illustration colors the two tones from the design system's tokens. It sets `--illustration-ink` and `--illustration-tint` on a class of its own and passes that class to the illustration's root, so no `:deep()` selector and no `ink` or `tint` class is needed. `components/icons/` keeps to one-color icons from Lucide or Tabler, and `local/icon-shape` reads only that folder, so an illustration is never checked against the icon rules.

<details><summary>Bad</summary>

```vue
<!-- components/icons/IconFreehandPlug.vue: two-tone artwork with its colors baked in, filed as an icon -->
<template>
  <svg viewBox="0 0 24 24">
    <path d="M3 17c2-3 4-5 7-6" fill="#020202" />
    <path d="M14 6l4 4-3 3-4-4z" fill="#0c6fff" />
  </svg>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/illustrations/IllustrationPlug.vue -->
<!-- Streamline Freehand Duotone (free set), https://streamlinehq.com -->
<template>
  <svg aria-hidden="true" class="illustration-plug" viewBox="0 0 24 24">
    <path d="M3 17c2-3 4-5 7-6" fill="var(--illustration-ink, currentColor)" />
    <path d="M14 6l4 4-3 3-4-4z" fill="var(--illustration-tint, currentColor)" />
  </svg>
</template>
```

```vue
<!-- components/ticket/TicketOffline.vue -->
<script setup>
import IllustrationPlug from '@/components/illustrations/IllustrationPlug.vue';
</script>

<template>
  <IllustrationPlug class="ticket-offline-art" />
</template>

<style scoped>
.ticket-offline-art {
  --illustration-ink: var(--color-text);
  --illustration-tint: var(--color-accent);
}
</style>
```
</details>

