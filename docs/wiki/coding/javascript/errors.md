# Errors

How code raises an error, what the error holds, and how a `catch` block is written. The API client in [Functions](functions.md) and [Modules](modules.md) is the usual place these rules apply.

## Throwing

### Throw `Error` objects
**Priority:** Essential · **Enforced by:** `no-throw-literal`, `prefer-promise-reject-errors`

Only an `Error` has a stack trace, and a handler that reads `error.message` gets `undefined` from a thrown string. `throw` and `Promise.reject` receive an `Error` every time.

<details><summary>Bad</summary>

```js
// src/utils/guard.js
/**
 * Returns the value or throws when it is missing.
 *
 * @param {string | null} value - The value.
 * @returns {string} The value.
 */
export const required = (value) => {
  if (!value) throw 'The value is required.';

  return value;
};

/**
 * Rejects with a reason.
 *
 * @returns {Promise<never>} A rejected promise.
 */
export const refuse = () => Promise.reject('Refused.');
```
</details>

<details><summary>Good</summary>

```js
// src/utils/guard.js
/**
 * Returns the value or throws when it is missing.
 *
 * @param {string | null} value - The value.
 * @returns {string} The value.
 */
export const required = (value) => {
  if (!value) throw new Error('The value is required.');

  return value;
};

/**
 * Rejects with a reason.
 *
 * @returns {Promise<never>} A rejected promise.
 */
export const refuse = () => Promise.reject(new Error('Refused.'));
```
</details>

### Extra fields are added with `Object.assign`
**Priority:** Strongly Recommended · **Enforced by:** the guide, and the type check (`checkJs`)

An error that has a `hint`, a `code` or a `status` is built as `Object.assign(new Error(message), { hint, code, status })`. The type checker accepts it and the caller reads the fields with their types. Assigning `err.hint = ...` to an `Error` reports a type error under `checkJs`, because `Error` has no `hint` property.

<details><summary>Bad</summary>

```js
// src/api/client.js
/** Builds the error for a failed response, with the API's message, hint and status. */
const fail = async (res) => {
  const body = await res.json().catch(() => ({}));
  const info = body.error ?? {};
  const err = new Error(info.message ?? `HTTP ${res.status}`);

  err.hint = info.hint ?? '';
  err.status = res.status;

  return err;
};

/**
 * Sends a request and throws the API's error when it fails.
 *
 * @param {string} url - The URL.
 * @returns {Promise<Response>} The response.
 */
export const request = async (url) => {
  const res = await fetch(url);

  if (!res.ok) throw await fail(res);

  return res;
};
```
</details>

<details><summary>Good</summary>

```js
// src/api/client.js
/** Builds the error for a failed response, with the API's message, hint and status. */
const fail = async (res) => {
  const body = await res.json().catch(() => ({}));
  const info = body.error ?? {};

  return Object.assign(new Error(info.message ?? `HTTP ${res.status}`), {
    hint: info.hint ?? '',
    status: res.status,
  });
};

/**
 * Sends a request and throws the API's error when it fails.
 *
 * @param {string} url - The URL.
 * @returns {Promise<Response>} The response.
 */
export const request = async (url) => {
  const res = await fetch(url);

  if (!res.ok) throw await fail(res);

  return res;
};
```
</details>

## Catching

### A `catch` that does not use the error has no binding
**Priority:** Strongly Recommended · **Enforced by:** `no-unused-vars` (`caughtErrors`)

`catch {` is written when the block never reads the error. An unused `error` suggests that the failure was looked at and dropped by accident.

<details><summary>Bad</summary>

```js
// src/utils/json.js
/**
 * Parses JSON text.
 *
 * @param {string} text - The text.
 * @returns {unknown} The parsed value, or null when the text is not JSON.
 */
export const parseJson = (text) => {
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
};
```
</details>

<details><summary>Good</summary>

```js
// src/utils/json.js
/**
 * Parses JSON text.
 *
 * @param {string} text - The text.
 * @returns {unknown} The parsed value, or null when the text is not JSON.
 */
export const parseJson = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};
```
</details>

### An empty `catch` holds a comment
**Priority:** Strongly Recommended · **Enforced by:** `no-empty`

A `catch` block that does nothing says why. The comment tells the next reader that the failure is expected and that nobody forgot to handle it.

<details><summary>Bad</summary>

```js
// src/utils/storage.js
/**
 * Saves a value when storage is available.
 *
 * @param {string} key - The storage key.
 * @param {string} value - The value.
 */
export const save = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};
```
</details>

<details><summary>Good</summary>

```js
// src/utils/storage.js
/**
 * Saves a value when storage is available.
 *
 * @param {string} key - The storage key.
 * @param {string} value - The value.
 */
export const save = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is full or blocked in private windows, and the value is only a convenience.
  }
};
```
</details>
