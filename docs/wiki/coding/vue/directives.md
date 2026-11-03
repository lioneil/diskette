# Directives and Renderless Components

Most behavior belongs in a composable (see [Composables](composables.md)). Two other tools fit narrower cases: a custom directive for a DOM behavior on one element, and a renderless component for behavior a template has to place around content.

## Directives

### A directive is DOM behavior with no state of its own
**Priority:** Recommended · **Enforced by:** review

A behavior that acts on one element and keeps no state is a custom directive: focusing an element when it mounts, closing a menu on an outside click, growing a textarea with its text. Each directive is a file in `directives/`, registered globally in `main.js` under a kebab-case name, and used as `v-autofocus`. A component then uses the behavior with one attribute and no script.

```js
// directives/autofocus.js

/** Focuses the element when it mounts, or when the bound value turns true. An input also moves its caret to the end of its text. */
const focus = (el) => {
  el.focus();
  if (typeof el.setSelectionRange === 'function') el.setSelectionRange(el.value.length, el.value.length);
};

export default {
  mounted: (el, { value }) => {
    if (value !== false) focus(el);
  },
  updated: (el, { value, oldValue }) => {
    if (value === true && oldValue !== true) focus(el);
  },
};
```

```js
// main.js
import { createApp } from 'vue';
import App from '@/App.vue';
import autofocus from '@/directives/autofocus.js';
import router from '@/router.js';
import '@/styles/app.css';

createApp(App).use(router).directive('autofocus', autofocus).mount('#app');
```

<details><summary>Bad</summary>

```vue
<!-- components/controls/SearchInput.vue -->
<script setup>
import { onMounted, useTemplateRef } from 'vue';

const query = defineModel({ type: String, default: '' });
const input = useTemplateRef('input');

onMounted(() => input.value.focus());
</script>

<template>
  <input ref="input" v-model="query" type="search" />
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/controls/SearchInput.vue -->
<script setup>
const query = defineModel({ type: String, default: '' });
</script>

<template>
  <input v-model="query" v-autofocus type="search" />
</template>
```
</details>

## Renderless components

### A renderless component wraps behavior that needs the component lifecycle and a slot
**Priority:** Use with Caution · **Enforced by:** review

A renderless component is a `<script setup>` that calls a composable, and a template that is only `<slot v-bind="state" />`. Use one when the behavior has to be placed in a template, for example around a slot that a parent passes in. Everywhere else, the component calls the composable directly: it is one import and one line, and the template keeps one level less of nesting.

A renderless component that serves one feature is in that feature's folder, such as `components/board/`. A generic one, used across features, is in `components/renderless/`.

```vue
<!-- components/renderless/MediaQuery.vue -->
<script setup>
import { reactive } from 'vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';

const props = defineProps({ query: { type: String, required: true } });
const state = reactive(useMediaQuery(props.query));
</script>

<template>
  <slot v-bind="state" />
</template>
```

<details><summary>Bad</summary>

```vue
<!-- components/sidebar/Sidebar.vue, wrapping its own markup to read one value -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import MediaQuery from '@/components/renderless/MediaQuery.vue';
</script>

<template>
  <MediaQuery v-slot="{ matches }" query="(max-width: 760px)">
    <Flex tag="nav" direction="column" data-component="Sidebar" :class="{ 'sidebar-sheet': matches }">
      <slot />
    </Flex>
  </MediaQuery>
</template>

<style scoped>
.sidebar-sheet {
  position: fixed;
  inset: 0;
}
</style>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/sidebar/Sidebar.vue, calling the composable directly -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';

const { matches: isPhone } = useMediaQuery('(max-width: 760px)');
</script>

<template>
  <Flex tag="nav" direction="column" data-component="Sidebar" :class="{ 'sidebar-sheet': isPhone }">
    <slot />
  </Flex>
</template>

<style scoped>
.sidebar-sheet {
  position: fixed;
  inset: 0;
}
</style>
```

```vue
<!-- layouts/default.vue, handing the value to content its parent passes in -->
<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import MediaQuery from '@/components/renderless/MediaQuery.vue';
</script>

<template>
  <Flex data-component="DefaultLayout">
    <MediaQuery v-slot="{ matches }" query="(max-width: 760px)">
      <slot name="aside" :compact="matches" />
    </MediaQuery>
    <Block tag="main" class="frame-main">
      <slot />
    </Block>
  </Flex>
</template>

<style scoped>
.frame-main {
  flex: 1;
  min-width: 0;
}
</style>
```
</details>
