# Async

Asynchronous code reads like the synchronous code it replaces.

## Promises

### `async`/`await` over `.then` chains
**Priority:** Strongly Recommended · **Enforced by:** the guide

A function that waits for a promise is `async` and uses `await`. The steps read top to bottom, a `try`/`catch` handles the failures of all of them, and a variable from an early step is still in scope in a late one, which a `.then` chain loses. A short `.catch(() => fallback)` that supplies a default for one call, as in [Errors](errors.md), is fine.

<details><summary>Bad</summary>

```js
// src/api/tickets.js
import { json } from './client.js';

/**
 * Loads a ticket with its comments.
 *
 * @param {string} code - The ticket code.
 * @returns {Promise<object>} The ticket, with a comments list.
 */
export const getTicketWithComments = (code) =>
  json(`/api/tickets/${code}`).then((ticket) =>
    json(`/api/tickets/${code}/comments`).then((comments) => ({ ...ticket, comments })),
  );
```
</details>

<details><summary>Good</summary>

```js
// src/api/tickets.js
import { json } from './client.js';

/**
 * Loads a ticket with its comments.
 *
 * @param {string} code - The ticket code.
 * @returns {Promise<object>} The ticket, with a comments list.
 */
export const getTicketWithComments = async (code) => {
  const ticket = await json(`/api/tickets/${code}`);
  const comments = await json(`/api/tickets/${code}/comments`);

  return { ...ticket, comments };
};
```
</details>
