# Formatting and Linting

Four tools check a project against this guide: Prettier formats it, ESLint checks the code, the TypeScript compiler checks the types that JSDoc declares, and cspell checks spelling. Every config below is the working copy from a scratch project that passes `npm run lint`, given in full so a project can copy it. The JavaScript guide has no Vue, so the config here is the base that the Vue guide's [Formatting and Linting](../vue/linting.md) extends.

## Prettier

Prettier sets the layout: quotes, semicolons, line width, trailing commas and indentation. `eslint-config-prettier` switches off every ESLint rule that would argue with it, so the two tools never disagree. `tabWidth` is spelled out so the 2-space indent is written in the file.

`.prettierrc.json`:

```json
{
  "semi": true,
  "singleQuote": true,
  "printWidth": 120,
  "trailingComma": "all",
  "tabWidth": 2
}
```

`.prettierignore`:

```
dist
node_modules
package-lock.json
```

## ESLint

`eslint.config.js`:

```js
import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import jsdoc from 'eslint-plugin-jsdoc';
import globals from 'globals';

const extensionImports = {
  regex: '^\\.{1,2}/.*(?<!\\.(js|css|json))$',
  message: 'Write the file extension: .js, .css or .json.',
};

const exportedFunctions = [
  'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression',
  'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > FunctionExpression',
  'ExportNamedDeclaration > FunctionDeclaration',
];

export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
  },
  {
    files: ['*.config.js'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['src/**/*.js'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [extensionImports] }],
    },
  },
  {
    ...jsdoc.configs['flat/recommended'],
    files: ['src/**/*.js'],
  },
  {
    files: ['src/**/*.js'],
    settings: { jsdoc: { mode: 'typescript' } },
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          publicOnly: true,
          require: { ArrowFunctionExpression: true, FunctionExpression: true },
        },
      ],
      'jsdoc/check-tag-names': 'error',
      'jsdoc/check-types': 'error',
      'jsdoc/require-param': ['error', { contexts: exportedFunctions }],
      'jsdoc/require-returns': ['error', { contexts: exportedFunctions }],
      'jsdoc/require-hyphen-before-param-description': ['error', 'always'],
      'jsdoc/tag-lines': ['error', 'never', { startLines: 1 }],
      'no-restricted-syntax': [
        'error',
        { selector: 'ClassDeclaration', message: 'Write functions, not classes.' },
        { selector: 'ClassExpression', message: 'Write functions, not classes.' },
        { selector: 'ThisExpression', message: 'Avoid this; close over the values instead.' },
      ],
    },
  },
  {
    files: ['src/**/*.js'],
    rules: {
      'prefer-const': 'error',
      'no-var': 'error',
      'func-style': ['error', 'expression'],
      'prefer-arrow-callback': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-template': 'error',
      'no-else-return': 'error',
      'no-nested-ternary': 'error',
      'object-shorthand': 'error',
      'no-throw-literal': 'error',
      'prefer-promise-reject-errors': 'error',
      'sort-imports': ['error', { ignoreDeclarationSort: true }],
      camelcase: 'error',
      'line-comment-position': ['error', { position: 'above' }],
      'no-warning-comments': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  prettier,
  // eslint-config-prettier turns curly off, so it is set again after it.
  {
    files: ['src/**/*.js'],
    rules: { curly: ['error', 'multi-line'] },
  },
];
```

A few choices in the file are not obvious.

- **`jsdoc.configs['flat/recommended']`** is applied to `src/**/*.js` only, so config files are not asked for comments.
- **`settings.jsdoc.mode: 'typescript'`** lets the plugin accept the type expressions the compiler reads. See [JSDoc](jsdoc.md#types-are-written-in-typescript-mode).
- **`exportedFunctions`** is a list of selectors for named exports. `jsdoc/require-param` and `jsdoc/require-returns` take it as `contexts`, so an exported function needs full tags and a private helper can keep a description-only block.
- **`jsdoc/tag-lines`** is `['error', 'never', { startLines: 1 }]`. `'never'` forbids blank lines between tags, and `startLines: 1` requires exactly one blank line between the description and the first tag.
- **`curly` after `prettier`.** `eslint-config-prettier` turns `curly` off, so `curly: ['error', 'multi-line']` is set again in a block that follows it. Moved above `prettier`, the rule is silently lost.
- **`extensionImports`** is one `no-restricted-imports` block, because each block for a rule replaces the earlier one. A project that adds a second block repeats the pattern in it.
- **`globals.node`** applies to `*.config.js` only. Source files get `globals.browser`.

### What the config turns on

| Rule | Where | What it checks | Page |
|---|---|---|---|
| `prefer-const`, `no-var` | `src/**/*.js` | `const` by default, no `var` | [Variables](variables.md) |
| `func-style`, `prefer-arrow-callback` | `src/**/*.js` | Functions are `const` arrows | [Functions](functions.md) |
| `eqeqeq` | `src/**/*.js` | `===`, with `== null` allowed | [Expressions](expressions.md) |
| `prefer-template` | `src/**/*.js` | Template literals over concatenation | [Expressions](expressions.md) |
| `curly`, `no-else-return` | `src/**/*.js` | Early return, braces on multi-line blocks | [Expressions](expressions.md) |
| `no-nested-ternary` | `src/**/*.js` | One ternary per expression | [Expressions](expressions.md) |
| `no-console` | `src/**/*.js` | Only `warn` and `error` | [Expressions](expressions.md#no-console-except-warn-and-error) |
| `object-shorthand` | `src/**/*.js` | `{ name }` over `{ name: name }` | [Objects](objects.md) |
| `no-restricted-syntax` | `src/**/*.js` | No `ClassDeclaration`, `ClassExpression` or `ThisExpression` | [Objects](objects.md) |
| `no-throw-literal`, `prefer-promise-reject-errors` | `src/**/*.js` | Only `Error` objects are thrown or rejected | [Errors](errors.md) |
| `no-empty`, `no-unused-vars` | all files, from `js.configs.recommended` | An empty `catch` holds a comment, an unused binding is dropped | [Errors](errors.md) |
| `no-restricted-imports` | `src/**/*.js` | Relative imports end in `.js`, `.css` or `.json` | [Modules](modules.md) |
| `sort-imports` | `src/**/*.js` | Named imports are sorted | [Modules](modules.md) |
| `camelcase` | `src/**/*.js` | camelCase names | [Naming](naming.md) |
| `line-comment-position`, `no-warning-comments` | `src/**/*.js` | Comments above the code, no `TODO` or `FIXME` | [Comments](comments.md) |
| `jsdoc/require-jsdoc` | exported functions in `src/**/*.js` | A block on every export | [JSDoc](jsdoc.md) |
| `jsdoc/require-param`, `jsdoc/require-returns` | exported functions in `src/**/*.js` | Tags for each parameter and the return value | [JSDoc](jsdoc.md) |
| `jsdoc/check-tag-names`, `jsdoc/check-types`, `jsdoc/require-hyphen-before-param-description` | `src/**/*.js` | Known tags, valid types, a hyphen before each description | [JSDoc](jsdoc.md) |
| `jsdoc/tag-lines` | `src/**/*.js` | One blank line after the description, none between tags | [JSDoc](jsdoc.md) |

## Type check

`jsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "checkJs": true,
    "strict": false,
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*.js"]
}
```

`checkJs` makes the compiler read the JSDoc types in `.js` files and report a call that breaks them. The `lint:types` script is `tsc --noEmit -p jsconfig.json`. The `-p jsconfig.json` is required: `tsc` run without a project prints its help and exits, because it looks for a `tsconfig.json` and finds none.

`strict` is `false`. Strict mode asks for a type on every parameter, including those of private helpers, and the guide leaves private helpers with a one-sentence description and no tags. The exported functions still have full types through their `@param` tags, and the compiler checks every call against them. A project that wants strict mode can switch it on and annotate its helpers. The TypeScript guide uses `strict: true`.

There is no `baseUrl`. TypeScript 6 rejects it with error TS5101, and `paths` alone is enough for an alias in a project that has one.

TypeScript is pinned to `6.0.3`. `typescript-eslint` 8.72.1, which the TypeScript guide installs, declares `typescript >=4.8.4 <6.1.0`, so a newer compiler fails its peer check. The JavaScript guide pins the same version, and a project that later adopts TypeScript keeps one compiler.

## Spelling

cspell checks the code and comments for US English. `flagWords` lists the British spellings the guide forbids, so `colour` is reported even where an English dictionary would accept it.

`cspell.json`:

```json
{
  "version": "0.2",
  "language": "en-US",
  "files": ["src/**/*.js", "*.config.js", "package.json"],
  "ignorePaths": ["node_modules", "dist", "package-lock.json", "cspell.json"],
  "flagWords": ["colour", "behaviour", "normalise", "neighbour", "centre", "favour", "honour", "organise", "grey"]
}
```

The `files` list names the paths to check, so generated files are never read. A project adds its own terms under `words`.

## Scripts and dependencies

`npm run lint` runs the four checks in order and stops at the first failure. `npm run format` rewrites the layout and then applies ESLint's automatic fixes.

The `scripts` and `devDependencies` of `package.json`:

```json
  "scripts": {
    "lint": "npm run lint:js && npm run lint:format && npm run lint:spelling && npm run lint:types",
    "lint:js": "eslint .",
    "lint:format": "prettier --check .",
    "lint:spelling": "cspell --no-progress",
    "lint:types": "tsc --noEmit -p jsconfig.json",
    "format": "prettier --write . && eslint --fix ."
  },
  "devDependencies": {
    "@eslint/js": "10.0.1",
    "cspell": "10.4.0",
    "eslint": "10.14.0",
    "eslint-config-prettier": "10.1.8",
    "eslint-plugin-jsdoc": "65.4.2",
    "globals": "17.13.0",
    "prettier": "3.9.10",
    "typescript": "6.0.3"
  }
```

The versions are exact, with no `^`, so every project installs the same toolchain. The file also needs `"type": "module"`, because `eslint.config.js` is an ES module.

## Adopting in a project

1. Create the project and install the tools:

   ```sh
   npm init -y
   npm pkg set type=module
   npm install --save-dev --save-exact @eslint/js@10.0.1 cspell@10.4.0 eslint@10.14.0 eslint-config-prettier@10.1.8 eslint-plugin-jsdoc@65.4.2 globals@17.13.0 prettier@3.9.10 typescript@6.0.3
   ```

2. Set the scripts, copying the `scripts` block above:

   ```sh
   npm pkg set scripts.lint="npm run lint:js && npm run lint:format && npm run lint:spelling && npm run lint:types"
   npm pkg set scripts.lint:js="eslint ."
   npm pkg set scripts.lint:format="prettier --check ."
   npm pkg set scripts.lint:spelling="cspell --no-progress"
   npm pkg set scripts.lint:types="tsc --noEmit -p jsconfig.json"
   npm pkg set scripts.format="prettier --write . && eslint --fix ."
   ```

3. Copy `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `jsconfig.json` and `cspell.json` into the project root, and adjust `include`, `files` and `ignorePaths` to the project's folders.
4. Create `src/` with a first file, so `jsconfig.json` has something to include. Without a match, `tsc` stops with error TS18003:

   ```sh
   mkdir src
   echo "export const version = '1.0.0';" > src/version.js
   ```

5. Run `npm run format` once, so the layout reports are gone before the others are read.
6. Fix the remaining ESLint reports. Most are a missing JSDoc block, a missing extension on an import, or a `function` declaration that becomes a `const` arrow.
7. Fix the type reports, then the spelling reports.
8. Run `npm run lint` and expect all four checks to pass.
