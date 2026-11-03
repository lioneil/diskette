# JSDoc

JSDoc comments document a module's public surface and feed the type checker. The editor shows the description on hover, completes arguments from the `@param` tags, and `tsc` reports a call that passes the wrong type. This page covers what gets a comment, how the comment is shaped, and the tags in use. [Linting](linting.md) has the config that enforces it.

## Coverage

### Every exported function has a complete block
**Priority:** Strongly Recommended · **Enforced by:** `jsdoc/require-jsdoc` (`publicOnly: true`), `jsdoc/require-param`, `jsdoc/require-returns`

A function that other modules import is documented with a description, a `@param` for each parameter, and a `@returns` unless the function returns nothing. The import is the contract, and the block is where a reader finds what it promises without opening the body. A function that is not exported is private to its module and has a lighter rule, given below.

<details><summary>Bad</summary>

```js
// src/utils/price.js
/** Adds tax to a price. */
export const withTax = (price, taxRate) => price + price * taxRate;
```
</details>

<details><summary>Good</summary>

```js
// src/utils/price.js
/**
 * Calculates the total price including tax.
 *
 * @param {number} price - The original price.
 * @param {number} taxRate - Tax rate as a decimal, such as 0.12.
 * @returns {number} The total price including tax.
 */
export const withTax = (price, taxRate) => price + price * taxRate;
```
</details>

### A private helper has a one-sentence description
**Priority:** Recommended · **Enforced by:** the guide

A helper that is not exported gets a `/** One sentence. */` block that says what it does. The tags are optional there, because the helper has one caller in the same file and the type checker already infers its types from the body. The config scopes `require-param` and `require-returns` to exported functions, so a description-only block on a helper passes, and the same block on an export fails.

<details><summary>Bad</summary>

```js
// src/utils/price.js
const double = (n) => n * 2;

/**
 * Calculates the price of two items.
 *
 * @param {number} price - The price of one item.
 * @returns {number} The price of two items.
 */
export const pairPrice = (price) => double(price);
```
</details>

<details><summary>Good</summary>

```js
// src/utils/price.js
/** Doubles a number. */
const double = (n) => n * 2;

/**
 * Calculates the price of two items.
 *
 * @param {number} price - The price of one item.
 * @returns {number} The price of two items.
 */
export const pairPrice = (price) => double(price);
```
</details>

## Form

### A block is a description, then tags, with a hyphen before each parameter description
**Priority:** Strongly Recommended · **Enforced by:** `jsdoc/require-hyphen-before-param-description` (`'always'`), `jsdoc/tag-lines` (`startLines: 1`), `jsdoc/check-tag-names`

The first line is a sentence that starts with a verb and ends with a period. One blank ` *` line separates the description from the first tag, and `jsdoc/tag-lines` reports a block without it. The tags follow, one per line with no blank lines between them, and `@param {type} name - Description.` always has the hyphen between the name and its description. An optional parameter is written `[name]`, and its default stays in the signature, because `jsdoc/no-defaults` rejects the `[name=value]` form on a `@param`. The `@default` tag is not used. A tag that JSDoc does not define, such as a misspelled `@return` variant or a made-up `@props`, is reported.

<details><summary>Bad</summary>

```js
// src/utils/price.js
/**
 * Calculates the total price including tax.
 *
 * @param {number} price The original price.
 * @param {number} taxRate Tax rate as a decimal, such as 0.12.
 * @returns {number} The total price including tax.
 */
export const withTax = (price, taxRate = 0.12) => price + price * taxRate;
```
</details>

<details><summary>Good</summary>

```js
// src/utils/price.js
/**
 * Calculates the total price including tax.
 *
 * @param {number} price - The original price.
 * @param {number} [taxRate] - Tax rate as a decimal, 0.12 when omitted.
 * @returns {number} The total price including tax.
 */
export const withTax = (price, taxRate = 0.12) => price + price * taxRate;
```
</details>

### Types are written in `typescript` mode
**Priority:** Recommended · **Enforced by:** `settings.jsdoc.mode: 'typescript'`, `jsdoc/check-types`

The `typescript` mode accepts every JSDoc 3 tag and also the type expressions that the type checker reads: unions, `Promise<T>`, `{ id: number }[]` and `import('./user.js').User`, which names a type exported by another module without a separate import statement. The `jsdoc` mode would reject those, and the `closure` mode is for another compiler. With the mode set, `check-types` prefers the lowercase `object` and `string[]` forms the checker uses.

<details><summary>Bad</summary>

```js
// src/utils/ids.js
/**
 * Lists the ids of the items.
 *
 * @param {Array<Object>} items - The items.
 * @returns {Array<number>} The ids.
 */
export const ids = (items) => items.map((item) => item.id);
```
</details>

<details><summary>Good</summary>

```js
// src/utils/ids.js
/**
 * Lists the ids of the items.
 *
 * @param {{ id: number }[]} items - The items.
 * @returns {number[]} The ids.
 */
export const ids = (items) => items.map((item) => item.id);
```

```js
// src/user.js
/**
 * A person with an account.
 *
 * @typedef {object} User
 * @property {number} id - The user id.
 * @property {string} name - The display name.
 */
export {};
```

```js
// src/utils/labels.js
/**
 * Builds the label of a user.
 *
 * @param {import('../user.js').User} user - The user.
 * @returns {string} The label.
 */
export const userLabel = (user) => `#${user.id} ${user.name}`;
```
</details>

## Types

### Name a repeated object shape with `@typedef`
**Priority:** Recommended · **Enforced by:** `jsdoc/check-types`, `lint:types`

An object that more than one function takes or returns is declared once with `@typedef` and a `@property` for each member, then used by name. The typedef is checked like a TypeScript type, so a call that passes the wrong shape fails `lint:types`. A `@property` may use the `[name=value]` form for an optional member, which shows the default next to the name.

<details><summary>Bad</summary>

```js
// src/utils/users.js
/**
 * Builds the label of a user.
 *
 * @param {Object} user - The user.
 * @returns {string} The label.
 */
export const userLabel = (user) => `${user.name} <${user.email}>`;

/**
 * Tells whether a user can sign in.
 *
 * @param {Object} user - The user.
 * @returns {boolean} True when the user is active.
 */
export const canSignIn = (user) => user.isActive;
```
</details>

<details><summary>Good</summary>

```js
// src/utils/users.js
/**
 * A person with an account.
 *
 * @typedef {object} User
 * @property {number} id - The user id.
 * @property {string} name - The display name.
 * @property {string} email - The email address.
 * @property {boolean} [isActive=true] - Whether the account is active.
 */

/**
 * Builds the label of a user.
 *
 * @param {User} user - The user.
 * @returns {string} The label.
 */
export const userLabel = (user) => `${user.name} <${user.email}>`;

/**
 * Tells whether a user can sign in.
 *
 * @param {User} user - The user.
 * @returns {boolean} True when the user is active.
 */
export const canSignIn = (user) => user.isActive !== false;
```
</details>

### An async function is documented by what it resolves to
**Priority:** Recommended · **Enforced by:** `lint:types`, the guide

The `async` keyword already says the function returns a promise, so there is no `@async` tag. The `@returns` type is `Promise<T>`, where `T` is what the code resolves with, and a function that can resolve to `null` says `Promise<User | null>`. Declare what the function throws with `@throws`. The fetch is an `api/` call, so a caller uses it and never calls `fetch` itself.

<details><summary>Bad</summary>

```js
// src/api/users.js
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
 * @async
 * @param {number} userId - The user id.
 * @returns {Promise<User | null>} The user, or null when there is none.
 * @throws {Error} When the request fails.
 */
export const fetchUser = async (userId) => {
  const response = await fetch(`/api/users/${userId}`);

  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Failed to fetch user.');

  return response.json();
};
```
</details>

<details><summary>Good</summary>

```js
// src/api/users.js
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
 * @throws {Error} When the request fails.
 */
export const fetchUser = async (userId) => {
  const response = await fetch(`/api/users/${userId}`);

  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Failed to fetch user.');

  return response.json();
};
```
</details>

### Annotate a variable when its initial value hides the type
**Priority:** Recommended · **Enforced by:** the guide

A variable whose initial value shows its type needs no annotation: `0` is a number and `'idle'` is a string, and an annotation would only repeat what the checker already knows. When the value is empty or `null`, the checker cannot tell what will be stored later, so the declaration says so with `@type`. The rule is the same for a plain `let`, a `new Map()` and a Vue `ref(null)` or `ref([])`; the [Vue JSDoc](../vue/jsdoc.md) page applies it to reactive values. Without strict null checks, a `null` or empty initial value widens to `any`, so the checker accepts anything assigned later and only the guide holds the rule.

<details><summary>Bad</summary>

```js
// src/utils/queue.js
const waiting = [];

/**
 * Adds a name to the waiting list.
 *
 * @param {string} name - The name to add.
 * @returns {number} The new length of the list.
 */
export const enqueue = (name) => waiting.push(name);

/** The most recent name, for display. */
let latest = null;

/**
 * Remembers the latest name.
 *
 * @param {string} name - The name to remember.
 */
export const remember = (name) => {
  latest = name;
};

/**
 * Reads the latest name.
 *
 * @returns {string | null} The latest name.
 */
export const readLatest = () => latest;
```
</details>

<details><summary>Good</summary>

```js
// src/utils/queue.js
/** @type {string[]} */
const waiting = [];

/**
 * Adds a name to the waiting list.
 *
 * @param {string} name - The name to add.
 * @returns {number} The new length of the list.
 */
export const enqueue = (name) => waiting.push(name);

/** @type {string | null} */
let latest = null;

/**
 * Remembers the latest name.
 *
 * @param {string} name - The name to remember.
 */
export const remember = (name) => {
  latest = name;
};

/**
 * Reads the latest name.
 *
 * @returns {string | null} The latest name.
 */
export const readLatest = () => latest;
```
</details>

## Tags

The tags in use, with the ones this guide leaves out:

| Tag | Purpose |
|---|---|
| `@param` | Documents a parameter, written `@param {type} name - Description.` |
| `@returns` | Documents the return value, omitted when nothing is returned |
| `@yields` | Documents the type a generator yields |
| `@template` | Names a generic type parameter |
| `@typedef` | Names a reusable type |
| `@property` | Documents a member of a `@typedef` object |
| `@type` | Gives a variable a type when its initial value hides it |
| `@throws` | Documents what the function throws |
| `@example` | Shows a usage |
| `@deprecated` | Marks code that will be removed, with the replacement |
| `@see` | Points to related documentation |

Two tags from the usual JSDoc list are left out. `@async` is unneeded because the `async` keyword already says it. `@default` is replaced by the `[name=value]` form in `@property`, and by the signature's own default for a `@param`.
