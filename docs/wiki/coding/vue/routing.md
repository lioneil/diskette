# Pages, Layouts and Routing

A page is what a route renders, a layout is the frame a page renders into, and `router.js` connects URLs to pages. `App.vue` puts the three together.

## Pages

### A routed view is a page
**Priority:** Essential · **Enforced by:** `local/folder-structure` (file paths under `src/`), review (what the router imports and the identifiers it uses)

Every component a route renders is in `pages/`, at a path that mirrors the URL: `pages/board/[code].vue` serves `/board/:code?`. A dynamic segment is bracketed and named for what it holds (`[code]`, `[slug]`), and every other file name is kebab-case. The router imports the page under a PascalCase identifier ending in `Page`, such as `BoardPage`, so templates and route records read like any other component. The lint reads file paths only, so it reports a stray `views/` file but not the import lines below.

<details><summary>Bad</summary>

```js
// router.js
import BoardView from '@/views/BoardView.vue';
import TicketPage from '@/components/ticket/TicketPage.vue';

export const routes = [
  { path: '/board/:code?', component: BoardView },
  { path: '/ticket/:code', component: TicketPage },
];
```

```vue
<!-- views/BoardView.vue -->
<template>
  <KanbanBoard />
</template>
```
</details>

<details><summary>Good</summary>

```js
// router.js
import BoardPage from '@/pages/board/[code].vue';
import SettingsPage from '@/pages/settings/index.vue';

export const routes = [
  { path: '/board/:code?', component: BoardPage },
  { path: '/settings', component: SettingsPage },
];
```
</details>

### A page is thin
**Priority:** Strongly Recommended · **Enforced by:** review

A page reads the route through a composable and renders feature components. Data loading, filtering and markup belong to the composables and components it uses, so the same feature can appear on another page without moving code out of this one.

<details><summary>Bad</summary>

```vue
<!-- pages/board/[code].vue -->
<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import Block from '@/components/containers/Block.vue';
import { getTicket } from '@/api/tickets.js';

const route = useRoute();
const code = computed(() => route.params.code);
const ticket = ref(null);

watch(code, async (value) => {
  ticket.value = value ? await getTicket(value) : null;
});
</script>

<template>
  <Block>…</Block>
  <Block v-if="ticket" tag="aside">
    <h1>{{ ticket.title }}</h1>
  </Block>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- pages/board/[code].vue -->
<script setup>
import KanbanBoard from '@/components/board/KanbanBoard.vue';
import ItemDetail from '@/components/ticket/ItemDetail.vue';
import { useOpenTicket } from '@/composables/useOpenTicket.js';

const { code } = useOpenTicket();
</script>

<template>
  <KanbanBoard />
  <ItemDetail v-if="code" :code="code" />
</template>
```
</details>

## Layouts

### A frame is a layout
**Priority:** Strongly Recommended · **Enforced by:** `local/folder-structure` (the `layouts/` path and file name), review (what a layout contains and what a page repeats)

The chrome around pages is a layout in `layouts/`, with a kebab-case file name. `layouts/default.vue` holds the app bar, the sidebar, the banners and a `<Block tag="main">` with a slot for the page. A group of routes with a frame of its own uses its layout as the parent route record's component, and that layout renders `<RouterView />` where the default layout has its slot.

A shell such as `AppBar` has named slots for the domain pieces it shows, and the layout fills them. This is how a shell gets domain pieces while `App.vue` stays small.

<details><summary>Bad</summary>

```vue
<!-- pages/board/[code].vue, repeating the frame in every page -->
<script setup>
import KanbanBoard from '@/components/board/KanbanBoard.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import AppBar from '@/components/shells/AppBar.vue';
import Sidebar from '@/components/sidebar/Sidebar.vue';
</script>

<template>
  <AppBar />
  <Flex>
    <Sidebar />
    <Block tag="main">
      <KanbanBoard />
    </Block>
  </Flex>
</template>
```

```vue
<!-- layouts/Default.vue -->
<template>
  <slot />
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- layouts/default.vue -->
<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import AppBar from '@/components/shells/AppBar.vue';
import OfflineBanner from '@/components/shells/OfflineBanner.vue';
import SettingsTrigger from '@/components/settings/SettingsTrigger.vue';
import Sidebar from '@/components/sidebar/Sidebar.vue';
</script>

<template>
  <AppBar>
    <template #actions><SettingsTrigger /></template>
  </AppBar>
  <OfflineBanner />
  <Flex data-component="DefaultLayout">
    <Sidebar />
    <Block id="main" class="frame-main" tag="main">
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

```js
// router.js, a group of routes with its own frame
import AdminAuditPage from '@/pages/admin/audit.vue';
import AdminLayout from '@/layouts/admin.vue';
import AdminUsersPage from '@/pages/admin/users.vue';

export const adminRoutes = [
  {
    path: '/admin',
    component: AdminLayout,
    children: [
      { path: 'users', component: AdminUsersPage },
      { path: 'audit', component: AdminAuditPage },
    ],
  },
];
```
</details>

## Routing

### Routes are written by hand
**Priority:** Recommended · **Enforced by:** review

`router.js` lists every route as a record, imports each page by name, and exports the router. The whole route table is then readable in one file, optional parameters and redirects are explicit, and no build plugin has to generate it.

<details><summary>Bad</summary>

```js
// router.js
import { createRouter, createWebHistory } from 'vue-router';

const pages = import.meta.glob('./pages/**/*.vue');
const routes = Object.keys(pages).map((file) => ({
  path: file.replace('./pages', '').replace(/\[(\w+)\]/g, ':$1').replace(/\.vue$/, ''),
  component: pages[file],
}));

export default createRouter({ history: createWebHistory(), routes });
```
</details>

<details><summary>Good</summary>

```js
// router.js
import { createRouter, createWebHistory } from 'vue-router';
import BoardPage from '@/pages/board/[code].vue';

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/board' },
    { path: '/board/:code?', component: BoardPage },
  ],
});
```
</details>

## The root component

### `App.vue` holds the layout, the router view and the global overlays, nothing else
**Priority:** Essential · **Enforced by:** `local/no-littering` (the script), review (the template and the single `useBootstrap()` call)

`App.vue` renders the default layout around `<RouterView>`, then the overlays every page shares: the command palette, the dialogs and the toaster. Its only logic is one `useBootstrap()` call, which loads what the app needs at start. Each overlay reads its own state from its composable (see [Principles](principles.md)), so `App.vue` passes nothing down.

<details><summary>Bad</summary>

```vue
<!-- App.vue -->
<script setup>
import { onMounted, ref, watch } from 'vue';
import SettingsModal from '@/components/settings/SettingsModal.vue';
import DefaultLayout from '@/layouts/default.vue';
import { useMeta } from '@/composables/useMeta.js';

const { meta, loadMeta } = useMeta();
const settingsOpen = ref(false);

onMounted(loadMeta);
watch(meta, (value) => {
  document.title = value.name;
});
</script>

<template>
  <DefaultLayout @settings="settingsOpen = true">
    <RouterView />
  </DefaultLayout>
  <SettingsModal :open="settingsOpen" @close="settingsOpen = false" />
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- App.vue -->
<script setup>
import CommandPalette from '@/components/command/CommandPalette.vue';
import Toaster from '@/components/feedback/Toaster.vue';
import SettingsModal from '@/components/settings/SettingsModal.vue';
import DefaultLayout from '@/layouts/default.vue';
import { useBootstrap } from '@/composables/useBootstrap.js';

useBootstrap();
</script>

<template>
  <DefaultLayout>
    <RouterView />
  </DefaultLayout>
  <CommandPalette />
  <SettingsModal />
  <Toaster />
</template>
```
</details>
