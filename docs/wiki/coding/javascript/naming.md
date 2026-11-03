# Naming

Names are most of a module's documentation. These rules fix the case of each kind of name and the prefixes that tell a reader what a value is before they read its definition. A function that returns reactive state is named `useX`, such as `useSidebarToggle`; the Vue guide's [Composables](../vue/composables.md) page has the rules for those.

## Case

### Names are camelCase
**Priority:** Recommended · **Enforced by:** `camelcase`

Variables, functions, parameters and object keys written in JavaScript are camelCase. A key that arrives from outside in another case, such as a field of a third-party payload, is read as it comes and copied to a camelCase name at the boundary, so the rest of the code sees one style.

<details><summary>Bad</summary>

```js
// src/utils/tickets.js
/**
 * Builds the label of a ticket.
 *
 * @param {{ ticket_code: string }} ticket - The ticket.
 * @returns {string} The label.
 */
export const ticketLabel = (ticket) => {
  const label_text = `#${ticket.ticket_code}`;

  return label_text;
};
```
</details>

<details><summary>Good</summary>

```js
// src/utils/tickets.js
/**
 * Builds the label of a ticket.
 *
 * @param {{ ticket_code: string }} ticket - The ticket, as the server sends it.
 * @returns {string} The label.
 */
export const ticketLabel = (ticket) => {
  const { ticket_code: ticketCode } = ticket;

  return `#${ticketCode}`;
};
```
</details>

### Module constants are UPPER_SNAKE
**Priority:** Recommended · **Enforced by:** the guide

A value that is fixed for the whole run of the program and declared at the top level of a module is written in UPPER_SNAKE case: `MAX_UPLOAD_BYTES`, `PRIORITY_RANK`, `DEFAULT_FILTERS`. The capitals say that nothing reassigns or mutates the value. A `const` inside a function is camelCase, whatever it holds, because it is a fresh value on every call.

<details><summary>Bad</summary>

```js
// src/utils/upload.js
const maxUploadBytes = 5 * 1024 * 1024;

/**
 * Tells whether a file is small enough to upload.
 *
 * @param {{ size: number }} file - The file.
 * @returns {boolean} True when the file fits.
 */
export const canUpload = (file) => file.size <= maxUploadBytes;
```
</details>

<details><summary>Good</summary>

```js
// src/utils/upload.js
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/**
 * Tells whether a file is small enough to upload.
 *
 * @param {{ size: number }} file - The file.
 * @returns {boolean} True when the file fits.
 */
export const canUpload = (file) => file.size <= MAX_UPLOAD_BYTES;
```
</details>

## Meaning

### Booleans start with `is`, `has` or `can`
**Priority:** Recommended · **Enforced by:** the guide

A boolean variable, parameter, property or function result starts with `is`, `has` or `can`: `isOpen`, `hasChanges`, `canSave`. The prefix makes a condition read as a sentence, and a reader never has to check whether `open` is a state, a verb or a list of open things.

<details><summary>Bad</summary>

```js
// src/utils/draft.js
/**
 * Tells whether a draft may be saved.
 *
 * @param {{ text: string, saving: boolean }} draft - The draft.
 * @returns {boolean} True when the draft may be saved.
 */
export const save = (draft) => {
  const changed = draft.text.length > 0;

  return changed && !draft.saving;
};
```
</details>

<details><summary>Good</summary>

```js
// src/utils/draft.js
/**
 * Tells whether a draft may be saved.
 *
 * @param {{ text: string, isSaving: boolean }} draft - The draft.
 * @returns {boolean} True when the draft may be saved.
 */
export const canSave = (draft) => {
  const hasChanges = draft.text.length > 0;

  return hasChanges && !draft.isSaving;
};
```
</details>

### One or two letter names are for a few lines
**Priority:** Recommended · **Enforced by:** the guide

A name of one or two letters (`t`, `q`, `i`, `to`) is allowed when its whole scope fits in a few lines, such as an arrow callback or a short loop. A name that is used further away or returned from the function says what it is: `ticket`, `query`, `index`.

<details><summary>Bad</summary>

```js
// src/utils/search.js
/**
 * Finds the tickets whose title contains the text.
 *
 * @param {{ title: string }[]} t - The tickets.
 * @param {string} q - The text to look for.
 * @returns {{ title: string }[]} The matching tickets.
 */
export const findTickets = (t, q) => {
  const r = t.filter((x) => x.title.toLowerCase().includes(q.toLowerCase()));

  return r;
};
```
</details>

<details><summary>Good</summary>

```js
// src/utils/search.js
/**
 * Finds the tickets whose title contains the text.
 *
 * @param {{ title: string }[]} tickets - The tickets.
 * @param {string} query - The text to look for.
 * @returns {{ title: string }[]} The matching tickets.
 */
export const findTickets = (tickets, query) => {
  const needle = query.toLowerCase();

  return tickets.filter((t) => t.title.toLowerCase().includes(needle));
};
```
</details>
