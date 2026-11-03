# API Layer

`api/` is the only code that talks to the server. It has one client and one module per REST resource, and only composables import it.

```
src/api/
  client.js      fetch, error handling and JSON parsing
  tickets.js     listTickets, getTicket, and later createTicket, updateTicket, deleteTicket
  files.js       getFile
```

## The modules

### One module per REST resource
**Priority:** Strongly Recommended · **Enforced by:** `local/folder-structure` (file paths under `api/` start with a lowercase letter), review (one module per resource)

Each REST resource has one module named after it, holding all of that resource's calls: `api/tickets.js` has `listTickets` and `getTicket`, and later `createTicket`, `updateTicket` and `deleteTicket`. A resource's calls change together when its routes or its payload change, so they are kept in one file. A file per call multiplies files without adding meaning. The lint accepts `api/getTicket.js`, so a reviewer catches the files in the Bad tree below.

<details><summary>Bad</summary>

```
src/api/
  client.js
  listTickets.js
  getTicket.js
  createTicket.js
```
</details>

<details><summary>Good</summary>

```js
// api/tickets.js
import { json } from '@/api/client.js';

/**
 * Lists the tickets that match a search.
 *
 * @param {string} [q] - The search text, all tickets when omitted.
 * @param {boolean} [all] - Whether to include closed tickets.
 * @returns {Promise<object[]>} The matching tickets.
 */
export const listTickets = (q, all) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (all) params.set('all', '1');
  const qs = params.toString();
  return json(`/api/tickets${qs ? `?${qs}` : ''}`);
};

/**
 * Fetches one ticket.
 *
 * @param {string} code - The ticket code.
 * @returns {Promise<object>} The ticket.
 */
export const getTicket = (code) => json(`/api/tickets/${encodeURIComponent(code)}`);
```
</details>

### One client
**Priority:** Essential · **Enforced by:** review

`api/client.js` is the only file that calls `fetch`. It turns an error response into an `Error` with `status`, `code` and `hint`, and a network failure into an `Error` with a `hint`, so every caller handles errors one way and a change to the server's error format changes one file.

<details><summary>Bad</summary>

```js
// composables/useTicket.js
import { ref } from 'vue';

export const useTicket = (code) => {
  const ticket = ref(null);
  const load = async () => {
    const res = await fetch(`/api/tickets/${code}`);
    ticket.value = res.ok ? await res.json() : null;
  };

  load();
  return { ticket };
};
```
</details>

<details><summary>Good</summary>

```js
// api/client.js
// The server's API. Every call throws an Error with the API's message and hint.

/** Builds the Error for an error response from the API's message, hint and code. */
const fail = async (res) => {
  const body = await res.json().catch(() => ({}));
  const info = body.error ?? {};
  return Object.assign(new Error(info.message ?? `HTTP ${res.status}`), {
    hint: info.hint ?? '',
    code: info.code ?? '',
    status: res.status,
  });
};

/**
 * Calls the API and returns the response.
 *
 * @param {string} url - The API path.
 * @returns {Promise<Response>} The response, when its status is 2xx.
 */
export const request = async (url) => {
  let res;
  try {
    res = await fetch(url);
  } catch {
    throw Object.assign(new Error('Cannot reach the server.'), { hint: 'Run diskette serve in the project folder.' });
  }
  if (!res.ok) throw await fail(res);
  return res;
};

/**
 * Calls the API and parses the JSON answer.
 *
 * @template T
 * @param {string} url - The API path.
 * @returns {Promise<T>} The parsed body.
 */
export const json = async (url) => (await request(url)).json();
```
</details>

## Imports

### Only composables import `api/`
**Priority:** Essential · **Enforced by:** `no-restricted-imports`

An import from `@/api/` is allowed in `composables/` and in `api/` itself, and reported everywhere else. A component gets server data from a composable, which also holds the loading state and the error. See [Composables](composables.md).

<details><summary>Bad</summary>

```vue
<!-- components/command/CommandPalette.vue -->
<script setup>
import { listTickets } from '@/api/tickets.js';
</script>
```
</details>

<details><summary>Good</summary>

```vue
<!-- components/command/CommandPalette.vue -->
<script setup>
import SearchInput from '@/components/controls/SearchInput.vue';
import { useTicketSearch } from '@/composables/useTicketSearch.js';

const { query, results } = useTicketSearch();
</script>

<template>
  <SearchInput v-model="query" />
  <p v-for="ticket in results" :key="ticket.code">{{ ticket.title }}</p>
</template>
```
</details>
