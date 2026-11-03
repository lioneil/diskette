# Variables

Every binding is declared with the narrowest keyword that works, so a reader who sees `const` knows the name points to the same value for the rest of its scope.

## Declarations

### `const` by default, `let` only when reassigned, no `var`
**Priority:** Strongly Recommended · **Enforced by:** `prefer-const`, `no-var`

A variable is declared with `const`. It becomes `let` only when the code assigns to it again, such as a counter or an accumulator. `var` is not used: it is scoped to the function instead of the block and is hoisted, so it can be read before the line that declares it. A `const` object can still change its properties, so `const` tells the reader that the name stays.

<details><summary>Bad</summary>

```js
// src/utils/tickets.js
/**
 * Counts the finished tickets.
 *
 * @param {{ done: boolean }[]} tickets - The tickets.
 * @returns {number} The number of finished tickets.
 */
export const countDone = (tickets) => {
  var total = 0;
  let label = 'done';

  for (const ticket of tickets) {
    if (ticket.done) total += 1;
  }

  return label ? total : 0;
};
```
</details>

<details><summary>Good</summary>

```js
// src/utils/tickets.js
/**
 * Counts the finished tickets.
 *
 * @param {{ done: boolean }[]} tickets - The tickets.
 * @returns {number} The number of finished tickets.
 */
export const countDone = (tickets) => {
  let total = 0;

  for (const ticket of tickets) {
    if (ticket.done) total += 1;
  }

  return total;
};
```
</details>
