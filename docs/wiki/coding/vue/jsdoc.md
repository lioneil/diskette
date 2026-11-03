# JSDoc

A Vue component written in JavaScript documents its props, its events and its refs with the same JSDoc comments the [JavaScript guide](../javascript/jsdoc.md) uses for functions, and Volar reads them for hover text, completion and `vue-tsc`. This page covers what changes inside `<script setup>` and in composables. The block shape, the `[name]` form for an optional parameter and the rule for private helpers are in the JavaScript page, and the [Linting](linting.md) page has the config that enforces them. A project written in TypeScript uses [Vue with TypeScript](https://github.com/codrasil/coding/blob/e20093331ed1a1cced401f99c2d5ab00ce5a7bb8/typescript/vue.md) in place of the type rules here.

## Components

### Document each prop on its key
**Priority:** Strongly Recommended · **Enforced by:** `jsdoc/require-jsdoc` (a `contexts` selector for each `defineProps` key)

Each key of `defineProps` gets a one-sentence comment, and the type, the `required` flag and the default stay in the runtime declaration. `vue-tsc` copies the comment into the component's declaration, so the editor shows it when a parent passes the prop. The runtime declaration is the one source of the type, so there is no `@typedef` of the props to keep in step with it. A prop with a default is optional for the parent, and the runtime declaration already says so.

<details><summary>Bad</summary>

```vue
<!-- src/components/counter/Counter.vue -->
<script setup>
import Block from '@/components/containers/Block.vue';

defineProps({
  label: { type: String, required: true },
  step: { type: Number, default: 1 },
  disabled: { type: Boolean, default: false },
});
</script>

<template>
  <Block :aria-disabled="disabled">{{ label }} (step {{ step }})</Block>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- src/components/counter/Counter.vue -->
<script setup>
import Block from '@/components/containers/Block.vue';

defineProps({
  /** The text shown above the count. */
  label: { type: String, required: true },
  /** The amount added by each increment. */
  step: { type: Number, default: 1 },
  /** Whether the buttons ignore clicks. */
  disabled: { type: Boolean, default: false },
});
</script>

<template>
  <Block :aria-disabled="disabled">{{ label }} (step {{ step }})</Block>
</template>
```
</details>

### Type the emits with call signatures
**Priority:** Strongly Recommended · **Enforced by:** `jsdoc/require-jsdoc` (a `contexts` selector for the `defineEmits` declaration), `vue-tsc`

A `defineEmits` array lists the event names and nothing else, so a parent and the component can disagree about the payload without a warning. The `@type` below gives one call signature per event, with the payload types, and the block describes each event. With it, `emit('update', 'x')` fails `lint:types`, because `'x'` is not a number. Call `emit` from a template handler: a call inside `<script setup>` is a statement the component would run on its own, which `local/no-littering` reports.

<details><summary>Bad</summary>

```vue
<!-- src/components/counter/CounterButtons.vue -->
<script setup>
import Button from '@/components/controls/Button.vue';

const emit = defineEmits(['update', 'submit']);
</script>

<template>
  <Button @click="emit('update', 'x')">Update</Button>
  <Button @click="emit('submit')">Submit</Button>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- src/components/counter/CounterButtons.vue -->
<script setup>
import Button from '@/components/controls/Button.vue';

/**
 * Events the buttons send to the parent.
 *
 * - `update` is sent with the new count when the update button is clicked.
 * - `submit` is sent when the submit button is clicked.
 *
 * @type {{(e: 'update', value: number): void; (e: 'submit'): void}}
 */
const emit = defineEmits(['update', 'submit']);
</script>

<template>
  <Button @click="emit('update', 1)">Update</Button>
  <Button @click="emit('submit')">Submit</Button>
</template>
```
</details>

## Reactive values

### Leave a ref alone when its value shows the type
**Priority:** Recommended · **Enforced by:** review

`ref(0)` is a `Ref<number>` and `computed(() => count.value * 2)` is a `ComputedRef<number>`, and `vue-tsc` infers both. A `@type` with `import('vue').Ref<number>` repeats what the checker already knows and becomes wrong when the initial value changes. This is the [JavaScript rule](../javascript/jsdoc.md) for a variable whose value shows its type.

<details><summary>Bad</summary>

```vue
<!-- src/components/counter/CounterTotal.vue -->
<script setup>
import { computed, ref } from 'vue';

/** @type {import('vue').Ref<number>} */
const count = ref(0);

/** @type {import('vue').ComputedRef<number>} */
const doubled = computed(() => count.value * 2);
</script>

<template>
  <p>{{ doubled }}</p>
</template>
```
</details>

<details><summary>Good</summary>

```vue
<!-- src/components/counter/CounterTotal.vue -->
<script setup>
import { computed, ref } from 'vue';

const count = ref(0);

const doubled = computed(() => count.value * 2);
</script>

<template>
  <p>{{ doubled }}</p>
</template>
```
</details>

### Annotate `ref(null)` and `ref([])` with the type they will hold
**Priority:** Recommended · **Enforced by:** review

Without strict null checks, `ref(null)` is a `Ref<any>` and `ref([])` is a `Ref<any[]>`, so the checker accepts anything assigned to them and the editor completes nothing on `.value`. A `@type` on the declaration gives the ref its real type, using the `User` typedef from the [API layer](#a-composable-calls-the-api-function). Review holds this rule alone: with `strict: false` the checker infers `any` for `ref(null)` and reports nothing.

<details><summary>Bad</summary>

```js
// src/composables/useSelection.js
import { ref } from 'vue';

export const useSelection = () => {
  const selected = ref(null);
  const history = ref([]);

  return { selected, history };
};
```
</details>

<details><summary>Good</summary>

```js
// src/composables/useSelection.js
import { ref } from 'vue';

/**
 * Tracks the selected user and the users selected before.
 *
 * @returns {{
 *   selected: import('vue').Ref<import('@/api/users.js').User | null>,
 *   history: import('vue').Ref<import('@/api/users.js').User[]>,
 * }} The selected user, or null, and the earlier selections.
 */
export const useSelection = () => {
  /** @type {import('vue').Ref<import('@/api/users.js').User | null>} */
  const selected = ref(null);
  /** @type {import('vue').Ref<import('@/api/users.js').User[]>} */
  const history = ref([]);

  return { selected, history };
};
```
</details>

## Composables

### A composable's block names and describes each member it returns
**Priority:** Strongly Recommended · **Enforced by:** `jsdoc/require-param`, `jsdoc/require-returns`, `no-return-assign`

A composable is the public interface of its file, so it has the complete block from the JavaScript guide. The `@returns` names each returned member and says what it is, because a caller destructures the result and has no other place to learn what `doubled` means. The actions inside the composable are private helpers with a one-sentence description. An action has a block body: `() => count.value = initialValue` returns the assignment and is reported by `no-return-assign`, and `() => count.value++` returns the value from before the increment.

<details><summary>Bad</summary>

```js
// src/composables/useCounter.js
import { computed, ref } from 'vue';

/**
 * Provides reactive counter functionality.
 *
 * @param {number} initialValue - Initial counter value.
 */
export const useCounter = (initialValue = 0) => {
  const count = ref(initialValue);

  const doubled = computed(() => count.value * 2);

  /** Increments the counter by one. */
  const increment = () => count.value++;

  /** Resets the counter to its initial value. */
  const reset = () => (count.value = initialValue);

  return { count, doubled, increment, reset };
};
```
</details>

<details><summary>Good</summary>

```js
// src/composables/useCounter.js
import { computed, ref } from 'vue';

/**
 * Counter state and the actions that change it.
 *
 * @typedef {object} Counter
 * @property {import('vue').Ref<number>} count - The current count.
 * @property {import('vue').ComputedRef<number>} doubled - Twice the current count.
 * @property {() => void} increment - Adds one to the count.
 * @property {() => void} decrement - Subtracts one from the count.
 * @property {() => void} reset - Sets the count back to the initial value.
 */

/**
 * Provides reactive counter functionality.
 *
 * @param {number} [initialValue] - Initial counter value, 0 when omitted.
 * @returns {Counter} The count, its double and the actions that change it.
 */
export const useCounter = (initialValue = 0) => {
  const count = ref(initialValue);

  const doubled = computed(() => count.value * 2);

  /** Increments the counter by one. */
  const increment = () => {
    count.value += 1;
  };

  /** Decrements the counter by one. */
  const decrement = () => {
    count.value -= 1;
  };

  /** Resets the counter to its initial value. */
  const reset = () => {
    count.value = initialValue;
  };

  return { count, doubled, increment, decrement, reset };
};
```
</details>

## API calls

### A composable calls the API function
**Priority:** Recommended · **Enforced by:** `jsdoc/check-types`, `lint:types`, `no-restricted-imports` (only composables import `api/`), review

The fetch is an `api/` function that goes through `request` from `@/api/client.js`, and a composable calls it, as the [API layer](api.md) requires. The function's `@returns` is `Promise<T>` where `T` is what the code resolves with. `Promise<User | null>` is correct only because this function returns `null` on a 404, and the `User` typedef replaces a bare `Object`. The `async` keyword already says the function returns a promise, so there is no `@async` tag.

<details><summary>Bad</summary>

```js
// src/api/users.js
/**
 * Fetches a user by their ID.
 *
 * @async
 * @param {number} userId - The user's unique identifier.
 * @returns {Promise<Object|null>} The user data, or null if not found.
 * @throws {Error} If the request fails.
 */
export const fetchUser = async (userId) => {
  const response = await fetch(`/api/users/${userId}`);

  if (!response.ok) {
    throw new Error('Failed to fetch user.');
  }

  return response.json();
};
```
</details>

<details><summary>Good</summary>

```js
// src/api/users.js
import { request } from '@/api/client.js';

/**
 * A person with an account.
 *
 * @typedef {object} User
 * @property {number} id - The user id.
 * @property {string} name - The display name.
 */

/**
 * Fetches a user by id.
 *
 * @param {number} userId - The user id.
 * @returns {Promise<User | null>} The user, or null when there is none.
 * @throws {Error} When the request fails for a reason other than a missing user.
 */
export const fetchUser = async (userId) => {
  try {
    const response = await request(`/api/users/${userId}`);

    return await response.json();
  } catch (error) {
    if (error.status === 404) return null;

    throw error;
  }
};
```

```js
// src/composables/useUser.js
import { ref } from 'vue';
import { fetchUser } from '@/api/users.js';

/**
 * Loads one user.
 *
 * @returns {{
 *   user: import('vue').Ref<import('@/api/users.js').User | null>,
 *   load: (userId: number) => Promise<void>,
 * }} The loaded user, or null, and the function that loads one by id.
 */
export const useUser = () => {
  /** @type {import('vue').Ref<import('@/api/users.js').User | null>} */
  const user = ref(null);

  /** Replaces the user with the one the server has for the id. */
  const load = async (userId) => {
    user.value = await fetchUser(userId);
  };

  return { user, load };
};
```
</details>

## Tags

The tags in use are the ones in the [JavaScript tag table](../javascript/jsdoc.md#tags). Two tags from the usual JSDoc list stay out of Vue code for the reasons given there: `@async`, because the `async` keyword says it, and `@default`, because a prop's default is in `defineProps`, a parameter's is in the signature, and a `@property` shows its own as `[name=value]`.
