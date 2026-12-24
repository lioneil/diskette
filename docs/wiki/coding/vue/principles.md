# Principles

These rules shape every other page. A rule elsewhere in the guide usually applies one of them to a single folder or file type.

## Components and behavior

### Componentize, always
**Priority:** Strongly Recommended · **Enforced by:** review, `vue/no-restricted-html-elements` (native and layout elements), `local/molecule-elements`

Markup that repeats, or that has its own state or behavior, is a component. A feature component reaches the `<button>`, `<input>`, `<select>`, `<textarea>` and `<label>` elements through the components in `components/controls/`, so their markup, styling and accessibility are written once. It builds its layout from `Flex`, `Grid` and `Block` in `components/containers/`, so only an atom writes layout elements.

<details><summary>Bad</summary>

```vue
<!-- components/board/BoardToolbar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import { useBoardView } from '@/composables/useBoardView.js';

const { view, setView } = useBoardView();
</script>

<template>
  <Flex data-component="BoardToolbar">
    <button :aria-pressed="view === 'board'" @click="setView('board')">Board</button>
    <button :aria-pressed="view === 'list'" @click="setView('list')">List</button>
  </Flex>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/board/BoardToolbar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import { useBoardView } from '@/composables/useBoardView.js';

const { view, setView } = useBoardView();
const views = [
  { id: 'board', label: 'Board' },
  { id: 'list', label: 'List' },
];
</script>

<template>
  <Flex data-component="BoardToolbar">
    <Button v-for="item in views" :key="item.id" :active="view === item.id" @click="setView(item.id)">
      {{ item.label }}
    </Button>
  </Flex>
</template>
```
</details>

### No littering
**Priority:** Essential · **Enforced by:** `local/no-littering`

A component's `<script setup>` only wires: it imports, declares, and calls composables. Behavior comes from a composable, a directive, a third-party import, or a renderless component, so it can be read, reused and tested without mounting the component.

The top level of `<script setup>` may hold:

- imports;
- `define*` macros, such as `defineProps` and `defineEmits`;
- a `use*()` call;
- `const` declarations whose value is `ref()`, `reactive()`, `shallowRef()`, `useTemplateRef()`, `computed()`, a `define*` macro, a composable's return, or plain data. Plain data is a literal, a template literal, or an array or object literal that holds no calls and no functions. Identifiers and member reads are allowed inside such a literal, so `const THEMES = [{ icon: IconSun }]` passes, while a bare `const x = other` or `const address = window.location.origin` is reported.

A `computed` getter, or a getter passed to a composable, is one expression with no callbacks inside it. `computed(() => items.value.length)` passes. `computed(() => items.value.filter((item) => item.done))` has a callback inside the getter, so the filtering moves into a composable. A function inside the arguments of `defineProps` or `withDefaults`, such as a prop default or a validator, is allowed when its body is an expression. A function in `defineExpose` or `defineEmits` is reported.

In the template, a `v-on` handler is a method reference or a single call, such as `$emit(…)` or the optional call `menu?.close()`. An inline arrow function, an assignment, several statements, or the `v-on="{ … }"` object form is behavior and moves into a composable too.

<details><summary>Bad</summary>

```vue
<!-- App.vue -->
<script setup>
import { ref } from 'vue';
import AppBar from '@/components/shells/AppBar.vue';
import Sidebar from '@/components/sidebar/Sidebar.vue';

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
</details>

<details><summary>Good</summary>

```js
// composables/useSidebarToggle.js
import { ref } from 'vue';

const isShown = ref(true);

/**
 * Shares the sidebar visibility across components.
 *
 * @returns {{ isShown: import('vue').Ref<boolean>, toggle: () => void }} Whether the sidebar is shown, and a
 * function that flips it.
 */
export const useSidebarToggle = () => {
  const toggle = () => {
    isShown.value = !isShown.value;
  };

  return { isShown, toggle };
};
```

```vue
<!-- components/sidebar/Sidebar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import { useSidebarToggle } from '@/composables/useSidebarToggle.js';

const { isShown } = useSidebarToggle();
</script>

<template>
  <Flex v-if="isShown" data-component="Sidebar" direction="column" tag="nav">
    <slot />
  </Flex>
</template>
```

```vue
<!-- components/shells/AppBar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import { useSidebarToggle } from '@/composables/useSidebarToggle.js';

const { toggle } = useSidebarToggle();
</script>

<template>
  <Flex align="center" data-component="AppBar" tag="header">
    <Button @click="toggle">Toggle the sidebar</Button>
  </Flex>
</template>
```
</details>

<details><summary>Real example: the diskette web board</summary>

`App.vue` was 226 lines. Its `<script setup>` held the sidebar's phone breakpoint, the dialogs' open state and the focus handling for both. Before, trimmed:

```vue
<!-- App.vue -->
<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
// …
const phone = window.matchMedia('(max-width: 760px)')
const mobile = ref(phone.matches)
const sideShown = ref(!phone.matches)

const onPhone = (e) => {
  mobile.value = e.matches
  sideShown.value = !e.matches
}

const toggleSide = () => {
  if (mobile.value && code.value) return
  sideShown.value = !sideShown.value
}
// …
const overlay = ref(null)
let opener = null

const show = (name, prefill = '') => {
  if (!overlay.value) opener = document.activeElement
  closeSheet()
  if (name === 'palette') paletteQuery.value = prefill
  overlay.value = name
}

const hide = (restore = true) => {
  overlay.value = null
  if (!restore) return
  nextTick(() => {
    if (opener?.isConnected && opener !== document.body) opener.focus()
  })
}
// …
</script>
```

After, the whole file. The sidebar moved into `useSidebar`, the dialogs into one composable each, and the startup calls into `useBootstrap`:

```vue
<!-- App.vue -->
<script setup>
import DefaultLayout from '@/layouts/default.vue';
import CommandPalette from '@/components/command/CommandPalette.vue';
import SettingsModal from '@/components/settings/SettingsModal.vue';
import ShortcutsModal from '@/components/shortcuts/ShortcutsModal.vue';
import Toaster from '@/components/feedback/Toaster.vue';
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
</details>

### A component owns its state
**Priority:** Essential · **Enforced by:** review

The state a component renders is held by its own composable, named after the component: `useSettingsModal` for `SettingsModal.vue`. The component reads its state from that composable, and every other component opens, closes or toggles it by calling the same composable. No parent holds the state and passes it down, so a new caller needs one import and no new props or events along the way.

<details><summary>Bad</summary>

```vue
<!-- App.vue -->
<script setup>
import { ref } from 'vue';
import AppBar from '@/components/shells/AppBar.vue';
import SettingsModal from '@/components/settings/SettingsModal.vue';

const settingsOpen = ref(false);
</script>

<template>
  <AppBar @settings="settingsOpen = true" />
  <SettingsModal :open="settingsOpen" @close="settingsOpen = false" />
</template>
```
</details>

<details><summary>Good</summary>

```js
// composables/useSettingsModal.js
import { ref } from 'vue';

const isOpen = ref(false);

/**
 * Shares the open state of the settings dialog.
 *
 * @returns {{ isOpen: import('vue').Ref<boolean>, open: () => void, close: () => void }} Whether the dialog is open,
 * and the functions that open and close it.
 */
export const useSettingsModal = () => {
  const open = () => {
    isOpen.value = true;
  };
  const close = () => {
    isOpen.value = false;
  };

  return { isOpen, open, close };
};
```

```vue
<!-- components/settings/SettingsModal.vue -->
<script setup>
import Modal from '@/components/containers/Modal.vue';
import { useSettingsModal } from '@/composables/useSettingsModal.js';

const { isOpen, close } = useSettingsModal();
</script>

<template>
  <Modal v-if="isOpen" title="Settings" @close="close">
    <slot />
  </Modal>
</template>
```

```vue
<!-- components/shells/AppBar.vue -->
<script setup>
import Flex from '@/components/containers/Flex.vue';
import Button from '@/components/controls/Button.vue';
import { useSettingsModal } from '@/composables/useSettingsModal.js';

const { open } = useSettingsModal();
</script>

<template>
  <Flex align="center" data-component="AppBar" tag="header">
    <Button @click="open">Settings</Button>
  </Flex>
</template>
```
</details>

<details><summary>Real example: the diskette web board</summary>

`SettingsModal.vue` was opened by `App.vue`, which held the open state and passed a `close` event back down. The component also read `window.location.origin` at the top level of its script. Before, trimmed:

```vue
<!-- components/shell/SettingsModal.vue -->
<script setup>
import { computed, onMounted, ref } from 'vue'
import Icon from '../icons/Icon.vue'
import { useEscapeClose } from '../../composables/useEscapeClose.js'
// …
const emit = defineEmits(['close'])
const { meta } = useMeta()
const { theme, setTheme } = useTheme()

const dialog = ref(null)
const address = window.location.origin
const me = computed(() => meta.value?.me)

useEscapeClose(() => emit('close'))
useFocusTrap(dialog, () => true)
onMounted(() => dialog.value?.querySelector('[aria-pressed="true"]')?.focus())
</script>

<template>
  <div class="backdrop dk-settings" @mousedown.self="emit('close')">
    <div ref="dialog" aria-modal="true" class="dialog flush" role="dialog">
      <button aria-label="Close" class="btn ghost icon-only sm" type="button" @click="emit('close')">
// …
</template>
```

After, the component reads its state from `useSettingsModal`, the focus and Escape handling moved into the `Modal` control and the `v-autofocus` directive, and the origin moved into the composable:

```vue
<!-- components/settings/SettingsModal.vue -->
<script setup>
import { computed } from 'vue';
import Modal from '@/components/containers/Modal.vue';
// …
import { useSettingsModal } from '@/composables/useSettingsModal.js';

const { meta } = useMeta();
const { theme, setTheme } = useTheme();
const { isOpen, close, address } = useSettingsModal();
const me = computed(() => meta.value?.me);
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal
        v-if="isOpen"
        content-class="settings-modal-content"
        scrim-class="settings-modal-scrim"
        title="Settings"
        @close="close"
      >
// …
```

```js
// composables/useSettingsModal.js
import { computed } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

/**
 * Shares the open state of the settings dialog.
 *
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   address: import('vue').ComputedRef<string>,
 *   open: () => void,
 *   close: () => void,
 *   toggle: () => void,
 * }} Whether the dialog is open, where the board is served, and the actions that open, close and toggle it.
 */
export const useSettingsModal = () => {
  const { active, open: openOverlay, close: closeOverlay } = useOverlay();
  const isOpen = computed(() => active.value === 'settings');
  const open = () => openOverlay('settings');
  const close = () => closeOverlay();
  // Where the board is served, shown under This board.
  const address = computed(() => window.location.origin);

  // The same key closes it again; over another dialog it does nothing.
  const toggle = () => {
    if (isOpen.value) close();
    else if (!active.value) open();
  };

  return { isOpen, address, open, close, toggle };
};
```
</details>

## Design

### SOLID, applied
**Priority:** Strongly Recommended · **Enforced by:** review

The five SOLID principles map onto components and composables as follows.

| Letter | In a Vue project |
|---|---|
| S, single responsibility | A component renders one thing, and a composable handles one concern. |
| O, open for extension, closed for modification | A control is extended through props, variants and slots, never by copying it. |
| L, Liskov substitution | A variant of a control accepts every prop, event and slot the base control accepts. |
| I, interface segregation | A composable returns only what its callers use, and a component takes only the props it renders. |
| D, dependency inversion | Components depend on composables, composables depend on `api/`, and nothing else imports `api/`, which `no-restricted-imports` reports. |

<details><summary>Bad</summary>

```vue
<!-- components/controls/DangerButton.vue, a copy of Button.vue with one class changed -->
<script setup>
defineProps({
  /** Whether the button ignores clicks. */
  disabled: { type: Boolean, default: false },
});
</script>

<template>
  <button :disabled="disabled" class="danger-button">
    <slot />
  </button>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/settings/ResetSection.vue -->
<script setup>
import Button from '@/components/controls/Button.vue';
import { useSettings } from '@/composables/useSettings.js';

const { reset } = useSettings();
</script>

<template>
  <Button variant="danger" @click="reset">Reset all settings</Button>
</template>
```
</details>

### Placement is not abstraction
**Priority:** Strongly Recommended · **Enforced by:** review

Placement is not abstraction. Put code in the layer responsible for it, even with one caller. YAGNI limits features and options, never which file code goes in. A hint that only `SettingsModal.vue` shows still belongs to the control that has a hint, because the control is the layer that knows its own markup and ARIA.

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
    <!-- Written here because the modal is the only caller -->
    <p>Cards from the current sprint.</p>
  </Flex>
</template>
```
</details>

<details><summary>Good</summary>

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

`RadioOption.vue` draws the hint with `ControlHint`, as in [A control draws its own parts](components.md#a-control-draws-its-own-parts).
</details>

## Language

### US spelling
**Priority:** Essential · **Enforced by:** cspell

Code, comments, strings and docs use American English: `color`, `behavior`, `normalize`, `center`. One spelling across the code base keeps search and autocompletion predictable.

<details><summary>Bad</summary>

```vue
<!-- components/feedback/Badge.vue -->
<script setup>
// The badge's colour, matched to a token name in the stylesheet's catalogue.
defineProps({
  /** The badge colour. */
  colour: { type: String, default: 'grey' },
});
</script>

<template>
  <span :class="['badge', `badge-${colour}`]"><slot /></span>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/feedback/Badge.vue -->
<script setup>
// The badge's color, matched to a token name in the stylesheet's catalog.
defineProps({
  /** The badge color. */
  color: { type: String, default: 'gray' },
});
</script>

<template>
  <span :class="['badge', `badge-${color}`]"><slot /></span>
</template>
```
</details>
