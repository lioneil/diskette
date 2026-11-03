# Expressions

Comparisons, strings, conditions, missing values and the one rule about what a shipped file may print.

## Comparison

### `===` always, `== null` as the one loose check
**Priority:** Essential · **Enforced by:** `eqeqeq` (`['error', 'always', { null: 'ignore' }]`)

`==` converts its operands before it compares them, so `0 == ''` and `'1' == 1` are both true. Every comparison uses `===` and `!==`. The single exception is `== null`, which is true for `null` and `undefined` and for nothing else, and replaces the longer `value === null || value === undefined`.

<details><summary>Bad</summary>

```js
// src/utils/values.js
/**
 * Tells whether a value is missing or an empty string.
 *
 * @param {unknown} value - The value.
 * @returns {boolean} True when the value is blank.
 */
export const isBlank = (value) => value == undefined || value == '';
```
</details>

<details><summary>Good</summary>

```js
// src/utils/values.js
/**
 * Tells whether a value is missing or an empty string.
 *
 * @param {unknown} value - The value.
 * @returns {boolean} True when the value is blank.
 */
export const isBlank = (value) => value == null || value === '';
```
</details>

## Strings

### Template literals over concatenation
**Priority:** Recommended · **Enforced by:** `prefer-template`

A string built from parts is a template literal. The result reads as the text it produces, and a missing space or an operator that adds numbers instead of joining strings cannot happen.

<details><summary>Bad</summary>

```js
// src/utils/format.js
/**
 * Formats a ticket's heading.
 *
 * @param {string} code - The ticket code.
 * @param {string} title - The title.
 * @returns {string} The heading.
 */
export const heading = (code, title) => '#' + code + ': ' + title;
```
</details>

<details><summary>Good</summary>

```js
// src/utils/format.js
/**
 * Formats a ticket's heading.
 *
 * @param {string} code - The ticket code.
 * @param {string} title - The title.
 * @returns {string} The heading.
 */
export const heading = (code, title) => `#${code}: ${title}`;
```
</details>

## Conditions

### No nested ternaries
**Priority:** Strongly Recommended · **Enforced by:** `no-nested-ternary`

A ternary picks between two values. A choice between three or more is a lookup object when each branch is a value, and an early return when each branch needs logic (see [Early return](#early-return-and-a-one-line-if-without-braces)).

<details><summary>Bad</summary>

```js
// src/utils/status.js
/**
 * Labels a ticket's status.
 *
 * @param {{ status: string }} ticket - The ticket.
 * @returns {string} The label.
 */
export const statusLabel = (ticket) =>
  ticket.status === 'done' ? 'Done' : ticket.status === 'blocked' ? 'Blocked' : 'Open';
```
</details>

<details><summary>Good</summary>

```js
// src/utils/status.js
const LABELS = { done: 'Done', blocked: 'Blocked' };

/**
 * Labels a ticket's status.
 *
 * @param {{ status: string }} ticket - The ticket.
 * @returns {string} The label.
 */
export const statusLabel = (ticket) => LABELS[ticket.status] ?? 'Open';
```
</details>

### Early return, and a one-line `if` without braces
**Priority:** Strongly Recommended · **Enforced by:** `curly` (`['error', 'multi-line']`), `no-else-return`

A function handles its edge cases first and returns, so the main path is not indented inside a condition. An `else` after a `return` is removed. An `if` with one statement may be on one line without braces, and an `if` whose statement is on a second line takes braces.

<details><summary>Bad</summary>

```js
// src/utils/tickets.js
/**
 * Finds a ticket by code.
 *
 * @param {{ code: string }[]} tickets - The tickets.
 * @param {string} code - The code to find.
 * @returns {{ code: string } | null} The ticket, or null.
 */
export const findTicket = (tickets, code) => {
  if (!code)
    return null;

  const ticket = tickets.find((item) => item.code === code);

  if (ticket) {
    return ticket;
  } else {
    return null;
  }
};
```
</details>

<details><summary>Good</summary>

```js
// src/utils/tickets.js
/**
 * Finds a ticket by code.
 *
 * @param {{ code: string }[]} tickets - The tickets.
 * @param {string} code - The code to find.
 * @returns {{ code: string } | null} The ticket, or null.
 */
export const findTicket = (tickets, code) => {
  if (!code) return null;

  const ticket = tickets.find((item) => item.code === code);

  if (!ticket) return null;

  return ticket;
};
```
</details>

## Missing values

### Use `?.` and `??` for missing values
**Priority:** Strongly Recommended · **Enforced by:** the guide

`?.` reads a property of a value that may be missing, and `??` supplies a default for `null` and `undefined` only. `||` also replaces `0`, `''` and `false`, so `limit || 20` turns a deliberate limit of `0` into `20`. `&&` chains that guard each step are replaced by `?.`.

<details><summary>Bad</summary>

```js
// src/utils/settings.js
/**
 * Reads the page size from the settings.
 *
 * @param {{ board?: { pageSize?: number } }} settings - The settings.
 * @returns {number} The page size.
 */
export const pageSize = (settings) => (settings.board && settings.board.pageSize) || 20;
```
</details>

<details><summary>Good</summary>

```js
// src/utils/settings.js
/**
 * Reads the page size from the settings.
 *
 * @param {{ board?: { pageSize?: number } }} settings - The settings.
 * @returns {number} The page size, 20 when the settings have none.
 */
export const pageSize = (settings) => settings.board?.pageSize ?? 20;
```
</details>

## Shipped code

### No `console` except `warn` and `error`
**Priority:** Strongly Recommended · **Enforced by:** `no-console` (`['error', { allow: ['warn', 'error'] }]`)

`console.log`, `info` and `debug` are for a session at a desk and are removed before the code is committed. `console.warn` and `console.error` stay because they report a state the user or the next developer needs to know about, such as a request that failed in a place that cannot show an error.

<details><summary>Bad</summary>

```js
// src/utils/storage.js
/**
 * Reads a saved value.
 *
 * @param {string} key - The storage key.
 * @returns {string | null} The value, or null.
 */
export const readSaved = (key) => {
  const value = localStorage.getItem(key);

  console.log('read', key, value);

  return value;
};
```
</details>

<details><summary>Good</summary>

```js
// src/utils/storage.js
/**
 * Reads a saved value.
 *
 * @param {string} key - The storage key.
 * @returns {string | null} The value, or null.
 */
export const readSaved = (key) => {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn(`Cannot read ${key} from storage.`, error);

    return null;
  }
};
```
</details>
