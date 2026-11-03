# Comments

A comment gives the reason for a line that the line cannot give itself. The rules here govern how a comment is written. The `/** */` blocks that document a function are on the [JSDoc](jsdoc.md) page.

## Form

### Comments are full sentences on their own line above the code
**Priority:** Strongly Recommended · **Enforced by:** `line-comment-position` (`['error', { position: 'above' }]`)

A comment starts with a capital letter, ends with a period and is on the line above the code it explains. A comment at the end of a code line pushes the line past the width limit and reads as an afterthought.

<details><summary>Bad</summary>

```js
// src/utils/retry.js
const MAX_ATTEMPTS = 3; // retries before giving up

/**
 * Tells whether another attempt is allowed.
 *
 * @param {number} attempt - The attempts made so far.
 * @returns {boolean} True when another attempt is allowed.
 */
export const canRetry = (attempt) => attempt < MAX_ATTEMPTS;
```
</details>

<details><summary>Good</summary>

```js
// src/utils/retry.js
// The server rate limit resets after three failed requests, so more attempts only delay the error.
const MAX_ATTEMPTS = 3;

/**
 * Tells whether another attempt is allowed.
 *
 * @param {number} attempt - The attempts made so far.
 * @returns {boolean} True when another attempt is allowed.
 */
export const canRetry = (attempt) => attempt < MAX_ATTEMPTS;
```
</details>

### A comment gives the reason for the code
**Priority:** Strongly Recommended · **Enforced by:** the guide

The code already shows what it does. A comment records why it is written that way: the browser quirk, the server behavior, the value that looks wrong and is right. A comment that repeats the next line goes stale when the line changes.

<details><summary>Bad</summary>

```js
// src/utils/debounce.js
/**
 * Delays a call until typing pauses.
 *
 * @param {() => void} callback - The callback.
 * @returns {number} The timer id.
 */
export const afterTyping = (callback) => {
  // Set a timeout of 300 milliseconds.
  return window.setTimeout(callback, 300);
};
```
</details>

<details><summary>Good</summary>

```js
// src/utils/debounce.js
/**
 * Delays a call until typing pauses.
 *
 * @param {() => void} callback - The callback.
 * @returns {number} The timer id.
 */
export const afterTyping = (callback) => {
  // Pauses between words last about 300 milliseconds, so a shorter delay fires in the middle of a sentence.
  return window.setTimeout(callback, 300);
};
```
</details>

### No `TODO` or `FIXME` comments
**Priority:** Strongly Recommended · **Enforced by:** `no-warning-comments`

A `TODO` is a promise that nothing tracks, and it is still in the file years later. Work that remains is tracked in the issue tracker. The comment in the code states what the code does today and where it falls short.

<details><summary>Bad</summary>

```js
// src/utils/format.js
// TODO: support more than two decimals.
/**
 * Formats a price.
 *
 * @param {number} value - The price.
 * @returns {string} The price with two decimals.
 */
export const price = (value) => value.toFixed(2);
```
</details>

<details><summary>Good</summary>

```js
// src/utils/format.js
// Rounds to two decimals, which is all the invoice accepts.
/**
 * Formats a price.
 *
 * @param {number} value - The price.
 * @returns {string} The price with two decimals.
 */
export const price = (value) => value.toFixed(2);
```
</details>
