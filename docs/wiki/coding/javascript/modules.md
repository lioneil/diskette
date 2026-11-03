# Modules

How a file exports its code and how it imports other files.

## Exports

### Named exports, with default exports for four kinds of file
**Priority:** Strongly Recommended · **Enforced by:** the guide

A module exports its members by name. A named export has one spelling in every file that imports it, and a rename shows up in a search. A default export is for the file kinds whose tools require it: configuration files (`vite.config.js`), the router, directives and lint rules.

<details><summary>Bad</summary>

```js
// src/utils/slug.js
/**
 * Turns text into a slug.
 *
 * @param {string} text - The text.
 * @returns {string} The slug.
 */
export default (text) => text.trim().toLowerCase().replaceAll(' ', '-');
```
</details>

<details><summary>Good</summary>

```js
// src/utils/slug.js
/**
 * Turns text into a slug.
 *
 * @param {string} text - The text.
 * @returns {string} The slug.
 */
export const toSlug = (text) => text.trim().toLowerCase().replaceAll(' ', '-');
```
</details>

## Imports

### Imports carry the extension
**Priority:** Strongly Recommended · **Enforced by:** `no-restricted-imports` (a `regex` pattern for relative paths)

A relative import ends in `.js`, `.css` or `.json`. The path then names the file that is on disk, which a reader can open and a tool can resolve without guessing. A Vue project applies the same rule to `@/` imports and `.vue` files; see [Linting](../vue/linting.md). Every `no-restricted-imports` block includes the pattern, because each block for a rule replaces the earlier one.

<details><summary>Bad</summary>

```js
// src/api/tickets.js
import { json } from './client';

/**
 * Loads the tickets.
 *
 * @returns {Promise<object[]>} The tickets.
 */
export const listTickets = () => json('/api/tickets');
```
</details>

<details><summary>Good</summary>

```js
// src/api/tickets.js
import { json } from './client.js';

/**
 * Loads the tickets.
 *
 * @returns {Promise<object[]>} The tickets.
 */
export const listTickets = () => json('/api/tickets');
```
</details>

### Named imports are sorted
**Priority:** Strongly Recommended · **Enforced by:** `sort-imports` (`{ ignoreDeclarationSort: true }`)

The names inside one pair of braces are in alphabetical order, with uppercase before lowercase. The order of the `import` lines is left to the author; only the members of each line are checked.

<details><summary>Bad</summary>

```js
// src/api/tickets.js
import { send, json } from './client.js';

/**
 * Loads a ticket and saves it again.
 *
 * @param {string} code - The ticket code.
 * @returns {Promise<object>} The saved ticket.
 */
export const touchTicket = async (code) => send('PUT', `/api/tickets/${code}`, await json(`/api/tickets/${code}`));
```
</details>

<details><summary>Good</summary>

```js
// src/api/tickets.js
import { json, send } from './client.js';

/**
 * Loads a ticket and saves it again.
 *
 * @param {string} code - The ticket code.
 * @returns {Promise<object>} The saved ticket.
 */
export const touchTicket = async (code) => send('PUT', `/api/tickets/${code}`, await json(`/api/tickets/${code}`));
```
</details>
