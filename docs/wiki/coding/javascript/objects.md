# Objects

How objects are written and the two things the standard leaves out of the language: classes and `this`.

## Literals

### Use object shorthand
**Priority:** Recommended · **Enforced by:** `object-shorthand`

A property whose value is a variable of the same name is written once: `{ code, title }`. The long form repeats the name and invites a typo in one of the two copies.

<details><summary>Bad</summary>

```js
// src/utils/tickets.js
/**
 * Builds a ticket.
 *
 * @param {string} code - The ticket code.
 * @param {string} title - The title.
 * @returns {{ code: string, title: string }} The ticket.
 */
export const createTicket = (code, title) => ({ code: code, title: title });
```
</details>

<details><summary>Good</summary>

```js
// src/utils/tickets.js
/**
 * Builds a ticket.
 *
 * @param {string} code - The ticket code.
 * @param {string} title - The title.
 * @returns {{ code: string, title: string }} The ticket.
 */
export const createTicket = (code, title) => ({ code, title });
```
</details>

## Classes and `this`

### No classes, no `this`
**Priority:** Essential · **Enforced by:** `no-restricted-syntax` (`ClassDeclaration`, `ClassExpression`, `ThisExpression`)

State is held in a closure, and behavior is a function that closes over it. A class brings `this`, whose value depends on how the method is called, and a method passed as a callback silently loses it. A closure has no such failure, and its private state is private without extra syntax. The lint reports a class or a `this` anywhere in `src/`.

<details><summary>Bad</summary>

```js
// src/utils/counter.js
export class Counter {
  value = 0;

  increment() {
    this.value += 1;

    return this.value;
  }
}
```
</details>

<details><summary>Good</summary>

```js
// src/utils/counter.js
/**
 * Creates a counter that starts at zero.
 *
 * @returns {{ increment: () => number }} The counter.
 */
export const createCounter = () => {
  let value = 0;

  return {
    increment: () => {
      value += 1;

      return value;
    },
  };
};
```
</details>

### A library that calls a member with `this` takes a disable comment
**Priority:** Strongly Recommended · **Enforced by:** `no-restricted-syntax`

Some libraries call a member of the object you give them with `this` set to an object the library creates. Tiptap's `addCommands` is one: `this.name` is the extension's name. The member is written as a method, the `this` line has a `// eslint-disable-next-line no-restricted-syntax` comment with a reason after `--`, and nothing else in the file uses `this`.

<details><summary>Bad</summary>

```js
// src/editor/Highlight.js
import { Mark } from '@tiptap/core';

export const Highlight = Mark.create({
  name: 'highlight',
  addCommands() {
    return {
      setHighlight: () => (props) => props.commands.setMark(this.name),
    };
  },
});
```
</details>

<details><summary>Good</summary>

```js
// src/editor/Highlight.js
import { Mark } from '@tiptap/core';

export const Highlight = Mark.create({
  name: 'highlight',
  addCommands() {
    return {
      // eslint-disable-next-line no-restricted-syntax -- Tiptap calls addCommands with the extension as this.
      setHighlight: () => (props) => props.commands.setMark(this.name),
    };
  },
});
```
</details>
