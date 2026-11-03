# Composables

A composable is a component's behavior, in a file of its own. Components wire composables together (see [Principles](principles.md)); composables hold the state, the watchers, the event listeners and the calls to the [API Layer](api.md).

## Shape and naming

### One composable per file, one named export
**Priority:** Essential · **Enforced by:** `local/composable-shape`

`composables/useSidebar.js` exports `useSidebar` and nothing else. A constant a caller needs is returned from the composable, so every import from `composables/` has the same shape and a file name always tells you its export.

<details><summary>Bad</summary>

```js
// composables/useSort.js
import { ref } from 'vue';

export const SORTS = [
  { key: 'manual', label: 'Manual order' },
  { key: 'updated', label: 'Last updated' },
];

const sort = ref('manual');

/**
 * Shares the sort order of the board.
 *
 * @returns {{ sort: import('vue').Ref<string> }} The current sort key.
 */
export const useSort = () => ({ sort });
```
</details>

<details><summary>Good</summary>

```js
// composables/useSort.js
import { ref } from 'vue';

const SORTS = [
  { key: 'manual', label: 'Manual order' },
  { key: 'updated', label: 'Last updated' },
];

const sort = ref('manual');

/**
 * Shares the sort order of the board.
 *
 * @returns {{ sorts: { key: string, label: string }[], sort: import('vue').Ref<string> }} The sort choices and the key.
 */
export const useSort = () => ({ sorts: SORTS, sort });
```
</details>

### Name it after what it manages
**Priority:** Strongly Recommended · **Enforced by:** review

A composable is named after the state or the thing it manages: `useSettingsModal`, `useBoardView`, `useMediaQuery`. A component's own composable takes the component's name. Names after an action (`useOpenThings`) or a vague kind (`useHelpers`, `useCommon`) tell the reader nothing about what is inside.

<details><summary>Bad</summary>

```js
// composables/useModalHelpers.js
/** Opens the dialogs. */
export const useModalHelpers = () => {
  // opens the settings dialog, the shortcuts dialog and the palette
};
```
</details>

<details><summary>Good</summary>

```js
// composables/useSettingsModal.js
/** Shares the open state of the settings dialog, with open() and close(). */
export const useSettingsModal = () => {
  // the settings dialog's open state, open() and close()
};
```
</details>

## State

### Shared state is declared at module scope
**Priority:** Strongly Recommended · **Enforced by:** review

State every caller shares is declared outside the function, once per app. State each caller gets its own copy of is declared inside the function. `useToast` keeps one list of toasts for the whole app; `useTicket` loads a separate ticket for every component that calls it. One composable owns each piece of derived state. The diskette board's open ticket code comes only from `useTicketRoute`, and every other composable and component reads it from there instead of recomputing it from the route.

<details><summary>Bad</summary>

```js
// composables/useToast.js
import { ref } from 'vue';

/**
 * Shows short messages in the toaster.
 *
 * @returns {{
 *   toasts: import('vue').Ref<{ id: number, text: string }[]>,
 *   show: (text: string) => void,
 * }} The toasts on screen and a function that adds one.
 */
export const useToast = () => {
  // Every caller gets its own empty list, so the toaster never sees a toast another component shows.
  /** @type {import('vue').Ref<{ id: number, text: string }[]>} */
  const toasts = ref([]);
  const show = (text) => {
    toasts.value = [...toasts.value, { id: Date.now(), text }];
  };

  return { toasts, show };
};
```
</details>

<details><summary>Good</summary>

```js
// composables/useToast.js
import { ref } from 'vue';

/** @type {import('vue').Ref<{ id: number, text: string }[]>} */
const toasts = ref([]);

/**
 * Shows short messages in the toaster.
 *
 * @returns {{
 *   toasts: import('vue').Ref<{ id: number, text: string }[]>,
 *   show: (text: string) => void,
 * }} The toasts on screen and a function that adds one.
 */
export const useToast = () => {
  const show = (text) => {
    toasts.value = [...toasts.value, { id: Date.now(), text }];
  };

  return { toasts, show };
};
```

```js
// composables/useTicket.js
import { ref, toValue, watch } from 'vue';
import { getTicket } from '@/api/tickets.js';

/**
 * Loads the ticket for a code, and reloads it when the code changes.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} code - The ticket code.
 * @returns {{ ticket: import('vue').Ref<object | null> }} The loaded ticket, or null.
 */
export const useTicket = (code) => {
  /** @type {import('vue').Ref<object | null>} */
  const ticket = ref(null);

  watch(
    () => toValue(code),
    async (value) => {
      ticket.value = value ? await getTicket(value) : null;
    },
    { immediate: true },
  );

  return { ticket };
};
```
</details>

### Watchers on shared state run once, in a detached scope
**Priority:** Strongly Recommended · **Enforced by:** review

A watcher on module-scope state is created once, inside a module-scope `effectScope(true)` that the first call creates. A watcher created per call runs once for every caller, and stops when the component that created it unmounts. The detached scope belongs to no component, so the watcher keeps running after the component that first called the composable is gone.

<details><summary>Bad</summary>

```js
// composables/useTheme.js
import { ref, watch } from 'vue';
import { THEME_KEY } from '@/preferences.js';

const theme = ref(localStorage.getItem(THEME_KEY) || 'system');

/**
 * Shares the color theme and saves it when it changes.
 *
 * @returns {{ theme: import('vue').Ref<string> }} The current theme.
 */
export const useTheme = () => {
  watch(theme, (value) => localStorage.setItem(THEME_KEY, value));

  return { theme };
};
```
</details>

<details><summary>Good</summary>

```js
// composables/useTheme.js
import { effectScope, ref, watch } from 'vue';
import { THEME_KEY } from '@/preferences.js';

const theme = ref(localStorage.getItem(THEME_KEY) || 'system');
/** @type {import('vue').EffectScope | undefined} */
let scope;

/**
 * Shares the color theme and saves it when it changes.
 *
 * @returns {{ theme: import('vue').Ref<string> }} The current theme.
 */
export const useTheme = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(() => {
      watch(theme, (value) => localStorage.setItem(THEME_KEY, value));
    });
  }

  return { theme };
};
```
</details>

### Inputs are refs or getters, read with `toValue`
**Priority:** Recommended · **Enforced by:** review

A composable's input may be a plain value, a ref or a getter, and the composable reads it with `toValue()` inside a `computed` or a watcher. A caller can then pass a prop as `() => props.ticket` and the composable follows it as it changes.

<details><summary>Bad</summary>

```js
// composables/useTicketTitle.js
import { computed } from 'vue';

// Works only when the caller passes a ref; a prop or a getter breaks it.
/**
 * Trims the title of a ticket.
 *
 * @param {import('vue').Ref<Record<string, string>>} ticket - The ticket.
 * @returns {{ title: import('vue').ComputedRef<string> }} The trimmed title.
 */
export const useTicketTitle = (ticket) => ({
  title: computed(() => ticket.value.title.trim()),
});
```
</details>

<details><summary>Good</summary>

```js
// composables/useTicketTitle.js
import { computed, toValue } from 'vue';

/**
 * Trims the title of a ticket.
 *
 * @param {import('vue').MaybeRefOrGetter<Record<string, string>>} ticket - The ticket, as a value, a ref or a getter.
 * @returns {{ title: import('vue').ComputedRef<string> }} The trimmed title.
 */
export const useTicketTitle = (ticket) => ({
  title: computed(() => toValue(ticket).title.trim()),
});
```

```vue
<!-- components/ticket/TicketHeader.vue -->
<script setup>
import { useTicketTitle } from '@/composables/useTicketTitle.js';

const props = defineProps({
  /** The ticket whose title is shown. */
  ticket: { type: Object, required: true },
});
const { title } = useTicketTitle(() => props.ticket);
</script>

<template>
  <h1>{{ title }}</h1>
</template>
```
</details>

### Clean up with `onScopeDispose`
**Priority:** Essential · **Enforced by:** review

A listener, timer or subscription that a composable adds is removed in `onScopeDispose`, so it ends with the component or scope that called the composable. A listener that is never removed keeps running, and keeps the component's state in memory, after the component is gone.

<details><summary>Bad</summary>

```js
// composables/useMediaQuery.js
import { ref } from 'vue';

/**
 * Tracks whether a media query matches.
 *
 * @param {string} query - The media query.
 * @returns {{ matches: import('vue').Ref<boolean> }} Whether the query matches now.
 */
export const useMediaQuery = (query) => {
  const list = window.matchMedia(query);
  const matches = ref(list.matches);

  list.addEventListener('change', (event) => {
    matches.value = event.matches;
  });

  return { matches };
};
```
</details>

<details><summary>Good</summary>

```js
// composables/useMediaQuery.js
import { onScopeDispose, ref } from 'vue';

/**
 * Tracks whether a media query matches.
 *
 * @param {string} query - The media query.
 * @returns {{ matches: import('vue').Ref<boolean> }} Whether the query matches now.
 */
export const useMediaQuery = (query) => {
  const list = window.matchMedia(query);
  const matches = ref(list.matches);
  const update = (event) => {
    matches.value = event.matches;
  };

  list.addEventListener('change', update);
  onScopeDispose(() => list.removeEventListener('change', update));

  return { matches };
};
```
</details>

## Shared props

### A composable that reads shared props takes props
**Priority:** Recommended · **Enforced by:** review

A composable that reads the props a family shares takes `props` as an argument and stays in `composables/`. The declarations come from the family's factory in `props/` (see [`props/` holds shared prop declarations](structure.md#props-holds-shared-prop-declarations)), and the behavior that reads them is a composable, because `props/` holds no reactive state. Each part of a control has its own composable that reads only its own prop:

- `useControlHint(props)` reads `hint` and returns `hintId` (from `useId()`) and `hasHint`.
- `useErrorMessages(props)` reads `errorMessages` and returns `errorId` (from `useId()`), `messages` (the non-empty messages as an array) and `isInvalid`.
- `useDescribedBy({ hintId, hasHint, errorId, isInvalid })` returns `describedBy` and `showsHint`. It is the one place that holds the rule that errors replace the hint.

`useSelection({ model, type, value, trueValue, falseValue })` is the composable of `ControlSelection`. It reads refs or getters with `toValue` and not `props`, because the base passes it the model next to its props. The controls that call these are in [A control draws its own parts](components.md#a-control-draws-its-own-parts) and [Checkbox, radio and switch share one selection base](components.md#checkbox-radio-and-switch-share-one-selection-base).

<details><summary>Bad</summary>

```js
// composables/props/makeControlProps.js, the factory and the behavior in one file
import { computed, useId } from 'vue';

/**
 * The props every form control declares, followed by the component's own.
 *
 * @template {Record<string, unknown>} [T={}]
 * @param {T} [own] - The component's own props, merged after the shared ones.
 * @returns {{ hint: { type: StringConstructor, default: string } } & T} The options object for `defineProps`.
 */
export const makeControlProps = (own) => ({
  /** Help text under the control. */
  hint: { type: String, default: '' },
  .../** @type {T} */ (own),
});

/**
 * Names the hint line of a control.
 *
 * @param {{ hint: string }} props - The control's props.
 * @returns {{ hintId: string, describedBy: import('vue').ComputedRef<string | undefined> }} The id and the `aria-describedby` value.
 */
export const useControlProps = (props) => {
  const hintId = useId();

  return { hintId, describedBy: computed(() => (props.hint ? hintId : undefined)) };
};
```
</details>

<details><summary>Good</summary>

```js
// composables/useControlHint.js
import { computed, useId } from 'vue';

/**
 * Names the hint line of a control and says whether the control has a hint.
 *
 * @param {{ hint: string }} props - The control's props.
 * @returns {{ hintId: string, hasHint: import('vue').ComputedRef<boolean> }} The id of the hint line and whether it has text.
 */
export const useControlHint = (props) => {
  const hintId = useId();
  const hasHint = computed(() => props.hint !== '');

  return { hintId, hasHint };
};
```

```js
// composables/useErrorMessages.js
import { computed, useId } from 'vue';

/**
 * Names the error list of a control and collects its messages.
 *
 * @param {{ errorMessages: string | string[] }} props - The control's props.
 * @returns {{
 *   errorId: string,
 *   messages: import('vue').ComputedRef<string[]>,
 *   isInvalid: import('vue').ComputedRef<boolean>,
 * }} The id of the error list, its non-empty messages, and whether any message is set.
 */
export const useErrorMessages = (props) => {
  const errorId = useId();
  const messages = computed(() => [props.errorMessages].flat().filter((message) => message !== ''));
  const isInvalid = computed(() => messages.value.length > 0);

  return { errorId, messages, isInvalid };
};
```

```js
// composables/useDescribedBy.js
import { computed, toValue } from 'vue';

/**
 * Chooses what describes a control: its errors replace its hint while it has any.
 *
 * @param {{
 *   hintId: string,
 *   hasHint: import('vue').MaybeRefOrGetter<boolean>,
 *   errorId?: string,
 *   isInvalid?: import('vue').MaybeRefOrGetter<boolean>,
 * }} ids - The ids of the hint and of the error list, and whether each has content.
 * @returns {{
 *   describedBy: import('vue').ComputedRef<string | undefined>,
 *   showsHint: import('vue').ComputedRef<boolean>,
 * }} The value for `aria-describedby` and whether the hint shows.
 */
export const useDescribedBy = ({ hintId, hasHint, errorId, isInvalid }) => {
  const showsHint = computed(() => toValue(hasHint) && !toValue(isInvalid));
  const describedBy = computed(() => {
    if (toValue(isInvalid)) return errorId;

    return showsHint.value ? hintId : undefined;
  });

  return { describedBy, showsHint };
};
```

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

/** The shared control props come from makeControlProps: label, hint, errorMessages and disabled. */
const props = defineProps(
  makeControlProps({
    /** The kind of native input. */
    type: { type: String, default: 'text' },
  }),
);
const inputId = useId();
const { hintId, hasHint } = useControlHint(props);
const { errorId, messages, isInvalid } = useErrorMessages(props);
const { describedBy, showsHint } = useDescribedBy({ hintId, hasHint, errorId, isInvalid });
</script>

<template>
  <div :class="['text-field', { invalid: isInvalid }]">
    <ControlLabel :for="inputId">{{ props.label }}</ControlLabel>
    <ControlField :invalid="isInvalid" :disabled="props.disabled">
      <input
        :id="inputId"
        class="text-field-input"
        :type="props.type"
        :disabled="props.disabled"
        :aria-invalid="isInvalid"
        :aria-describedby="describedBy"
      />
    </ControlField>
    <ControlHint v-if="showsHint" :id="hintId">{{ props.hint }}</ControlHint>
    <ControlErrorMessages v-if="isInvalid" :id="errorId" :messages="messages" />
  </div>
</template>
```
</details>

## Events

### A composable never receives `emit`
**Priority:** Strongly Recommended · **Enforced by:** review

A composable that needs to signal its component takes a callback argument, and the component decides what the callback emits: `useDropMenu(props, panel, (key) => emit('pick', key))`. The component owns its events, so the composable stays usable from a component with different events, from another composable, and from a test.

<details><summary>Bad</summary>

```js
// composables/useTicketPanel.js
/**
 * Handles the keyboard of the ticket panel.
 *
 * @param {object} props - The panel's props.
 * @param {(event: 'close') => void} emit - The panel's emit function.
 * @returns {{ onKeydown: (event: KeyboardEvent) => void }} The key handler.
 */
export const useTicketPanel = (props, emit) => {
  const onKeydown = (event) => {
    if (event.key === 'Escape') emit('close');
  };

  return { onKeydown };
};
```

```vue
<!-- components/ticket/TicketPanel.vue -->
<script setup>
import Block from '@/components/containers/Block.vue';
import { useTicketPanel } from '@/composables/useTicketPanel.js';

const props = defineProps({
  /** The code of the ticket. */
  code: { type: String, required: true },
});
/** @type {{ (e: 'close'): void }} */
const emit = defineEmits(['close']);
const { onKeydown } = useTicketPanel(props, emit);
</script>

<template>
  <Block tag="section" @keydown="onKeydown">{{ code }}</Block>
</template>
```
</details>

<details><summary>Good</summary>

```js
// composables/useTicketPanel.js
/**
 * Handles the keyboard of the ticket panel.
 *
 * @param {object} props - The panel's props.
 * @param {() => void} onClose - Called when the panel should close.
 * @returns {{ onKeydown: (event: KeyboardEvent) => void }} The key handler.
 */
export const useTicketPanel = (props, onClose) => {
  const onKeydown = (event) => {
    if (event.key === 'Escape') onClose();
  };

  return { onKeydown };
};
```

```vue
<!-- components/ticket/TicketPanel.vue -->
<script setup>
import Block from '@/components/containers/Block.vue';
import { useTicketPanel } from '@/composables/useTicketPanel.js';

const props = defineProps({
  /** The code of the ticket. */
  code: { type: String, required: true },
});
/** @type {{ (e: 'close'): void }} */
const emit = defineEmits(['close']);
const { onKeydown } = useTicketPanel(props, () => emit('close'));
</script>

<template>
  <Block tag="section" @keydown="onKeydown">{{ code }}</Block>
</template>
```
</details>

## Logic and data

### Pure logic is a private function in the composable's file
**Priority:** Strongly Recommended · **Enforced by:** `local/folder-structure` (it reports a `lib/` folder), review (where the function is declared)

A pure function that one composable uses is declared above the composable, in the same file, and is not exported. It keeps the logic free of Vue and easy to read, and needs no folder of its own. Logic that several composables use becomes a composable of its own.

<details><summary>Bad</summary>

```js
// lib/dates.js
const DAY = 24 * 60 * 60 * 1000;

export const daysBetween = (from, to) => Math.floor((to - from) / DAY);
```

```js
// composables/useFormat.js
import { daysBetween } from '@/lib/dates.js';

/**
 * Formats dates for display.
 *
 * @returns {{ age: (date: string) => string }} A function that words the age of a date.
 */
export const useFormat = () => ({
  age: (date) => `${daysBetween(new Date(date).getTime(), Date.now())}d ago`,
});
```
</details>

<details><summary>Good</summary>

```js
// composables/useFormat.js
const DAY = 24 * 60 * 60 * 1000;

// Whole days between two timestamps, rounded down.
const daysBetween = (from, to) => Math.floor((to - from) / DAY);

/**
 * Formats dates for display.
 *
 * @returns {{ age: (date: string) => string }} A function that words the age of a date.
 */
export const useFormat = () => ({
  age: (date) => `${daysBetween(new Date(date).getTime(), Date.now())}d ago`,
});
```
</details>

<details><summary>Real example: the diskette web board</summary>

The board's filter, sort and grouping logic was a `lib/boardView.js` file of exported pure functions, and `useBoardView` imported them. Before, trimmed:

```js
// lib/boardView.js
// Pure filter, sort and grouping for the board. No Vue, no DOM; never mutates its inputs.
export const PRIORITY_RANK = { Highest: 0, High: 1, Medium: 2, Low: 3, Lowest: 4 }
export const SORT_FIELDS = ['manual', 'priority', 'code', 'updated']
export const NONE = '\u0000none'
// …
export const filterTickets = (tickets, text, filters) => {
  const q = (text || '').trim().toLowerCase()
  const f = filters || DEFAULT_FILTERS
  return tickets.filter((t) => matchesText(t, q) && matchesFilters(t, f))
}
// …
export const groupByColumn = (tickets, columns) =>
  columns
    .filter((c) => !c.hidden)
    .map((c) => ({ name: c.name, tickets: tickets.filter((t) => t.column === c.name) }))
```

After, the same functions are declared above the composable in `composables/useBoardView.js`. Only `useBoardView` is exported:

```js
// composables/useBoardView.js
import { computed, reactive, ref, watch } from 'vue';
import { useBoard } from './useBoard.js';

// Filter, sort and grouping for the board. Never mutates its inputs.

const PRIORITY_RANK = { Highest: 0, High: 1, Medium: 2, Low: 3, Lowest: 4 };
const SORT_FIELDS = ['manual', 'priority', 'code', 'updated'];
// …
const filterTickets = (tickets, text, filters) => {
  const q = (text || '').trim().toLowerCase();
  const f = filters || DEFAULT_FILTERS;
  return tickets.filter((t) => matchesText(t, q) && matchesFilters(t, f));
};
// …
const viewColumns = computed(() =>
  groupByColumn(sortTickets(filterTickets(tickets.value, text.value, filters), sort), columns.value),
);
// …
/**
 * Filters, sorts and groups the board's tickets.
 *
 * @returns {{
 *   text: import('vue').Ref<string>,
 *   filters: object,
 *   sort: import('vue').Ref<string>,
 *   viewColumns: import('vue').ComputedRef<object[]>,
 *   collapsed: object,
 *   toggleColumn: (name: string) => void,
 *   isolated: import('vue').Ref<string>,
 *   isolateColumn: (name: string) => void,
 *   NONE: string,
 *   PRIORITY_RANK: Record<string, number>,
 * }} The search text, the filters, the sort field, the grouped columns, the collapse and isolate state with the actions
 * that change it, the empty-isolation marker and the priority order.
 */
export const useBoardView = () => {
  return { text, filters, sort, viewColumns, collapsed, toggleColumn, isolated, isolateColumn, NONE, PRIORITY_RANK };
};
```
</details>

### Composables call `api/`; components never do
**Priority:** Essential · **Enforced by:** `no-restricted-imports`

Only files in `composables/` and `api/` import from `@/api/`. A component gets server data through a composable, which also holds the loading state, the error and any caching, so two components that show the same data load it with the same code.

<details><summary>Bad</summary>

```vue
<!-- components/ticket/TicketView.vue -->
<script setup>
import { ref } from 'vue';
import { getTicket } from '@/api/tickets.js';

const props = defineProps({
  /** The code of the ticket. */
  code: { type: String, required: true },
});
const ticket = ref(null);

getTicket(props.code).then((value) => {
  ticket.value = value;
});
</script>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/ticket/TicketView.vue -->
<script setup>
import { useTicket } from '@/composables/useTicket.js';

const props = defineProps({
  /** The code of the ticket. */
  code: { type: String, required: true },
});
const { ticket } = useTicket(() => props.code);
</script>

<template>
  <h1>{{ ticket?.title }}</h1>
</template>
```
</details>

### When to add Pinia
**Priority:** Use with Caution · **Enforced by:** review

A composable with module-scope state is the store. A project adds Pinia only when it needs devtools time travel, state hydrated from server-side rendering, or several stores that depend heavily on each other. Until then, Pinia adds a dependency and a second way to hold state for no gain.

<details><summary>Bad</summary>

```js
// stores/sidebar.js
import { defineStore } from 'pinia';

export const useSidebarStore = defineStore('sidebar', {
  state: () => ({ isShown: true }),
  actions: {
    toggle() {
      this.isShown = !this.isShown;
    },
  },
});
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
</details>
