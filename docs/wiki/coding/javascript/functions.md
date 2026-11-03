# Functions

How a function is written and where it is declared. The rules for documenting a function are on the [JSDoc](jsdoc.md) page.

## Style

### Functions are `const` arrow functions
**Priority:** Recommended · **Enforced by:** `func-style: ['error', 'expression']`, `prefer-arrow-callback`

Functions are `const` arrow functions: composables, their helpers, callbacks and `api/` calls. Use the `function` keyword only when the function needs its own `this` or `arguments`, is a generator, or is called with `new`, and then write it as an expression assigned to a `const`. One form means a reader never wonders why two neighbors are written differently, and a `const` cannot be called above the line that defines it, which keeps definitions in reading order (see the last rule on this page).

<details><summary>Bad</summary>

```js
// src/api/tickets.js
import { json } from './client.js';

/**
 * Loads one ticket.
 *
 * @param {string} code - The ticket code.
 * @returns {Promise<object>} The ticket.
 */
export async function getTicket(code) {
  return json(`/api/tickets/${code}`);
}

/**
 * Lists the titles of tickets.
 *
 * @param {{ title: string }[]} tickets - The tickets.
 * @returns {string[]} The titles.
 */
export const titles = (tickets) =>
  tickets.map(function (ticket) {
    return ticket.title;
  });
```
</details>

<details><summary>Good</summary>

```js
// src/api/tickets.js
import { json } from './client.js';

/**
 * Loads one ticket.
 *
 * @param {string} code - The ticket code.
 * @returns {Promise<object>} The ticket.
 */
export const getTicket = async (code) => json(`/api/tickets/${code}`);

/**
 * Lists the titles of tickets.
 *
 * @param {{ title: string }[]} tickets - The tickets.
 * @returns {string[]} The titles.
 */
export const titles = (tickets) => tickets.map((ticket) => ticket.title);
```
</details>

### A `function` expression is for generators, `this`, `arguments` and `new`
**Priority:** Recommended · **Enforced by:** `func-style`

The four exceptions to the arrow rule are a generator (an arrow cannot be one), a function that needs its own `this`, a function that reads `arguments`, and a function called with `new`. Each is a `function` expression assigned to a `const`, so `func-style` accepts it and the name is still unavailable before its line. A function that needs its own `this` is rare here, because the standard has no classes and no `this` (see [Objects](objects.md)); the library case is covered there.

<details><summary>Bad</summary>

```js
// src/utils/codes.js
/**
 * Yields ticket codes in order.
 *
 * @param {string} prefix - The code prefix.
 * @yields {string} The next code.
 */
export function* codes(prefix) {
  let number = 1;

  while (true) {
    yield `${prefix}-${String(number).padStart(4, '0')}`;
    number += 1;
  }
}
```
</details>

<details><summary>Good</summary>

```js
// src/utils/codes.js
/**
 * Yields ticket codes in order.
 *
 * @param {string} prefix - The code prefix.
 * @yields {string} The next code.
 */
export const codes = function* (prefix) {
  let number = 1;

  while (true) {
    yield `${prefix}-${String(number).padStart(4, '0')}`;
    number += 1;
  }
};
```
</details>

### A function in an object literal is an arrow
**Priority:** Recommended · **Enforced by:** the guide

A function stored in an object literal is an arrow, like every other function: `{ open: () => { ... } }`. Method shorthand (`open() { ... }`) is for a library that calls the member with `this`, such as an editor extension; see [Objects](objects.md). `func-style` ignores methods, so the guide is the only check.

<details><summary>Bad</summary>

```js
// src/utils/counter.js
/**
 * Creates a counter.
 *
 * @returns {{ value: number, increment: () => number }} The counter.
 */
export const createCounter = () => {
  const state = { value: 0 };

  return {
    increment() {
      state.value += 1;

      return state.value;
    },
  };
};
```
</details>

<details><summary>Good</summary>

```js
// src/utils/counter.js
/**
 * Creates a counter.
 *
 * @returns {{ increment: () => number }} The counter.
 */
export const createCounter = () => {
  const state = { value: 0 };

  return {
    increment: () => {
      state.value += 1;

      return state.value;
    },
  };
};
```
</details>

## Order

### A function is defined above the first line that calls it while the module loads
**Priority:** Strongly Recommended · **Enforced by:** the guide

A `const` function does not exist until its line has run. A call at the top level of a module runs while the module loads, so the function it calls is defined above it. A call inside another function runs later, and the order of the definitions does not matter. A module is read top to bottom: constants, then private helpers, then the exports.

<details><summary>Bad</summary>

```js
// src/utils/slug.js
export const DEFAULT_SLUG = toSlug('Untitled board');

const toSlug = (text) => text.trim().toLowerCase().replaceAll(' ', '-');
```
</details>

<details><summary>Good</summary>

```js
// src/utils/slug.js
/** Lowercases the text and joins its words with hyphens. */
const toSlug = (text) => text.trim().toLowerCase().replaceAll(' ', '-');

export const DEFAULT_SLUG = toSlug('Untitled board');
```
</details>
