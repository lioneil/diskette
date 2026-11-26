<div align="center">

# JavaScript Coding Style Guide

How Codrasil writes JavaScript: plain modules, arrow functions, JSDoc on every exported function, and a linter and type checker that verify all of it.

[![JavaScript](https://img.shields.io/badge/JavaScript-ESNext-f7df1e?logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![JSDoc](https://img.shields.io/badge/JSDoc-typed-4b6c8a)](https://jsdoc.app/)
[![ESLint](https://img.shields.io/badge/ESLint-flat_config-4b32c3?logo=eslint&logoColor=white)](https://eslint.org/)
[![Prettier](https://img.shields.io/badge/Prettier-semicolons-f7b93e?logo=prettier&logoColor=black)](https://prettier.io/)
[![Spelling](https://img.shields.io/badge/spelling-en--US-0a7ea4)](https://cspell.org/)
[![Type check](https://img.shields.io/badge/types-checkJs-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/tsconfig/#checkJs)

[Naming](naming.md) · [Variables](variables.md) · [Functions](functions.md) · [Objects](objects.md) · [Expressions](expressions.md) · [Modules](modules.md) · [Async](async.md) · [Errors](errors.md) · [Comments](comments.md) · [JSDoc](jsdoc.md) · [Formatting and Linting](linting.md)

</div>

---

## The Idea

Codrasil writes plain JavaScript and describes its types in JSDoc. The TypeScript compiler reads those comments through `checkJs`, so a call with the wrong argument fails `npm run lint` while the source stays free of a build step for types. A repository that already uses TypeScript follows the [TypeScript guide](https://github.com/codrasil/coding/blob/c77234a10e87fd13da3e543dbce07ee29a7d8c87/typescript/README.md) instead, which keeps everything here and changes only what types require.

<table>
<tr>
<th>Untyped</th>
<th>Documented and checked</th>
</tr>
<tr>
<td valign="top">

```js
// src/utils/price.js
export function withTax(price, rate) {
  return price + price * rate;
}
```

</td>
<td valign="top">

```js
// src/utils/price.js
/**
 * Calculates the total price including tax.
 *
 * @param {number} price - The original price.
 * @param {number} rate - Tax rate as a decimal, such as 0.12.
 * @returns {number} The total price including tax.
 */
export const withTax = (price, rate) => price + price * rate;
```

</td>
</tr>
</table>

`func-style` reports the `function` declaration on the left, and `jsdoc/require-jsdoc` reports the missing block. On the right, `withTax('100', 0.12)` fails `lint:types`. The full rule is on the [JSDoc](jsdoc.md) page.

## Principles

1. **One way to write each thing.** Arrow functions, `const`, template literals, named exports. A reader never wonders why two neighbors differ.
2. **Document the public surface.** Every exported function has a JSDoc block, and the type checker holds callers to it.
3. **Read top to bottom.** A function is defined above the line that calls it while the module loads, and a comment gives the reason for the code under it.
4. **Plain values.** No classes and no `this`, so a function's behavior comes from its arguments and the values it closes over.
5. **US spelling, and semicolons.** `color`, `behavior`, `center`, in code, comments and docs alike.

## Pages

| Page | What it covers |
|---|---|
| [Naming](naming.md) | camelCase, UPPER_SNAKE constants, boolean prefixes, short names |
| [Variables](variables.md) | `const` by default, `let` only when reassigned, no `var` |
| [Functions](functions.md) | Arrow functions, when `function` is allowed, definition order |
| [Objects](objects.md) | Shorthand, no classes, no `this`, and the one disable comment for libraries |
| [Expressions](expressions.md) | `===`, template literals, early return, optional chaining, and `console` |
| [Modules](modules.md) | Named exports, extensions on imports, sorted imports |
| [Async](async.md) | `async` and `await` over `.then` chains |
| [Errors](errors.md) | Throwing `Error` objects, extra fields, `catch` without a binding |
| [Comments](comments.md) | Full sentences above the code, reasons, no `TODO` |
| [JSDoc](jsdoc.md) | What gets a block, its form, typedefs, annotated variables and the tag table |
| [Formatting and Linting](linting.md) | Prettier, ESLint, `checkJs`, cspell, with every config in full |

## Enforced by the linter

`npm run lint` runs ESLint, Prettier, cspell and the type check in that order. ESLint reports the rules marked with a tool name on each page, and the type check reports a call that breaks a JSDoc type. [Formatting and Linting](linting.md#what-the-config-turns-on) lists every rule the config turns on and the page that explains it. Rules marked "the guide" on a page are left to review.

## Priority levels

Every rule has one of four levels, borrowed from the official [Vue style guide](https://vuejs.org/style-guide/), and the line under it names what enforces it.

| Level | Meaning |
|---|---|
| Essential | Prevents errors |
| Strongly Recommended | Keeps code readable across projects |
| Recommended | One choice among several good ones, picked for consistency |
| Use with Caution | Works, and invites bugs when used carelessly |

## Adopting the guide

1. Install the packages and copy the configs from [Formatting and Linting](linting.md).
2. Run `npm run format` once, so the formatting reports are gone before the others are read.
3. Fix the remaining ESLint reports: extensions on imports first, then function style, then missing JSDoc.
4. Fix the type reports and the spelling reports.
5. Run `npm run lint` and expect all four checks to pass.

[Adopting in a project](linting.md#adopting-in-a-project) walks a new project through every step. In a Vue project, continue with the [Vue guide](../vue/README.md).
