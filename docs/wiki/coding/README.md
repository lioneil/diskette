<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/codrasil.combomark.dark.svg">
  <img src="assets/codrasil.combomark.svg" alt="Codrasil" width="320">
</picture>

# Coding Standards

How Codrasil writes code, one guide per stack, each checked by a linter.

[JavaScript](javascript/README.md) · [TypeScript](https://github.com/codrasil/coding/blob/91563063a41f745081df4a12d877d9af977540a6/typescript/README.md) · [Vue](vue/README.md) · [C++](https://github.com/codrasil/coding/blob/91563063a41f745081df4a12d877d9af977540a6/cpp/README.md) · [Godot](https://github.com/codrasil/coding/blob/91563063a41f745081df4a12d877d9af977540a6/godot/README.md) · [Go](https://github.com/codrasil/coding/blob/91563063a41f745081df4a12d877d9af977540a6/go/README.md)

</div>

---

## The guides

| Guide | What it covers | Builds on |
|---|---|---|
| [JavaScript](javascript/README.md) | Plain modules, `const` arrow functions, JSDoc on every exported function, and a type check through `checkJs` | |
| [TypeScript](https://github.com/codrasil/coding/blob/91563063a41f745081df4a12d877d9af977540a6/typescript/README.md) | What changes in a repo that already uses TypeScript: types in code, no `any`, `enum` or `!`, and `strict` | JavaScript |
| [Vue](vue/README.md) | Vue 3 and Vite apps: components that only wire, behavior in composables, folders by role, and local lint rules that check all of it | JavaScript |
| [C++](https://github.com/codrasil/coding/blob/91563063a41f745081df4a12d877d9af977540a6/cpp/README.md) | C++20 on the C++ Core Guidelines: standard library naming, RAII, exceptions inside and results at the edge, and clang-format and clang-tidy configs | |
| [Godot](https://github.com/codrasil/coding/blob/91563063a41f745081df4a12d877d9af977540a6/godot/README.md) | GDScript on Godot's style guide: static typing, composition, call down and signal up, the GDExtension bridge, and gdtoolkit configs | C++ for the bridge page |
| [Go](https://github.com/codrasil/coding/blob/91563063a41f745081df4a12d877d9af977540a6/go/README.md) | Go on Effective Go and the Code Review Comments: a domain core apart from its HTTP and command line faces, errors with a kind, pure Go SQLite, and golangci-lint config | |

New code is plain JavaScript checked through JSDoc and a type checker. A repo that already uses TypeScript follows the TypeScript guide on top of the JavaScript one, and a Vue app in TypeScript follows all three.

## How a guide is laid out

Each guide is a folder named after its stack, with a `README.md` and one page per topic under a single lowercase word: `javascript/functions.md`, `vue/styling.md`. Every rule on a page states its priority and what enforces it, explains why, and shows a Bad and a Good example. A guide's `linting.md` gives its configs in full, ready to copy, and walks a new project through adopting them.

A new stack, such as `laravel/`, starts with its own `README.md` and is added to the table above and to the stack map in `install.sh`.

## Using the guides in a project

The repository is private, so a project takes the guides from a local clone. `install.sh` copies the guides for the project's stacks, plus the guides they build on, into the project's `docs/wiki/coding/`, and records the commit and the stacks in `docs/wiki/coding/.coding`.

```
git -C ~/Code/codrasil/coding pull
~/Code/codrasil/coding/install.sh ~/Code/acme/web vue typescript
```

Run it again with only the project path to update the copy to the clone's current commit with the same stacks. In a git project, commit the first install before updating it, because the installer refuses to replace uncommitted files in that folder. The folder is replaced on every run, so edits belong in this repository. A link to a guide the project did not install points at that page on GitHub.

The installer copies documentation only. Each project writes its own configs and lint rules from its guide's `linting.md`, adds `docs/wiki/coding` to its `.prettierignore` and to cspell's `ignorePaths`, and points its agents at `docs/wiki/coding/README.md`.
