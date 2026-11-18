---
title: Migrate the web frontend to the Coding Style Guide
type: epic
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide]
created: 2026-11-03T21:24:38+08:00
updated: 2026-11-18T12:00:02+08:00
rank: 67584
---

### Goal

Bring `web/` in line with the Coding Style Guide installed in `docs/wiki/coding/` (the Vue guide on top of the JavaScript guide), and adopt the guide's lint setup so the rules stay enforced. Requested by the user on 2026-11-03 as a critical ticket, once the guide was installed.

### Where web/ stands

- `web/` passes its current lint today (`lint:js`, `lint:format`, `lint:css`, `lint:spelling`, and `lint:rules` with 83 specs).
- The guide's own `eslint.config.js`, its ten local rules and `jsconfig.json`, run against `web/src`, give 3171 ESLint reports across 19 rules and 56 `vue-tsc` errors.
- Across the 116 rules in both guides: 25 violated, 25 partly followed, 58 complied with, 8 review-only.
- Already in place: the `src/` tree, `useX` composables, one `api/` client, `pages/` and `layouts/`, `App.vue` with one `useBootstrap()`, icons as SFCs, tokens-only color, US spelling.
- The full rule-by-rule audit is in this ticket's analysis document.

### Largest gaps

- Class naming: 1892 `local/class-name-prefix` reports in 148 files. Of the 401 distinct class names, 259 are `dk-*` and 142 are vendored from `src/styles/imago-components.css`.
- Layout primitives: 289 raw layout elements in 47 files, and no `components/containers/` (`Block`, `Grid`, `List`, the table family).
- Function style: 481 `func-style` reports in 114 files (`function` declarations where the guide asks for `const` arrows).
- JSDoc: 229 `jsdoc/require-jsdoc` reports, plus `tag-lines`, `check-types` and missing `@returns` on 73 of 111 composables.
- Missing building blocks: no `props/` folder, no control atoms (`ControlLabel`, `ControlField`, `ControlErrorMessages`, `ControlGroup`), and `Modal` has no header, body and footer parts.
- Lint setup: `eslint-plugin-jsdoc`, `typescript`, `vue-tsc`, `jsconfig.json`, the `lint:types` script, the JavaScript rule block, and 4 of the 10 local rules (`class-name-prefix`, `import-direction`, `no-unstyled-class`, `props-shape`) are missing.

### Breakdown

The epic is 118 points across 22 child tickets, worked across sprints. The first child turns every guide rule on at error for every file, with the reports `web/` has today recorded in ESLint's suppressions file, `web/eslint-suppressions.json`, so new code follows the guide from the first merge. Each later child fixes its files and prunes their entries from the suppressions file, and the last one deletes the file.

1. DEV-0095: Install the guide's lint tooling and local rules, every rule at error with today's reports in the suppressions file (5)
2. DEV-0096: Fix the small JavaScript rule reports (3)
3. DEV-0097: Convert function declarations to const arrow functions (5)
4. DEV-0098: Document every composable and API function with complete JSDoc (8)
5. DEV-0099: Add the type check and clear its errors (5)
6. DEV-0100: Clean up composables with onScopeDispose and detached watcher scopes (3)
7. DEV-0101: Add the layout primitives in containers (5)
8. DEV-0102: Make the app bar and menus free of domain imports (3)
9. DEV-0103: Add shared props factories and rename props to Vuetify names (5)
10. DEV-0119: Rename the Modal props to Vuetify names, split from DEV-0103 (2)
11. DEV-0104: Build the control atoms and rebuild the form controls (8)
12. DEV-0105: Split Modal into a family with ARIA pass-through (5)
13. DEV-0117: Build the shared molecule components (8)
14. DEV-0106: Read components as material: the Sheet atom, icon sizes and the shared atoms, with Banner, Modal and Popover on Sheet (5)
15. DEV-0136: Migrate controls and the moved generic components to the class and layout rules (5)
16. DEV-0137: Migrate the shells and the default layout to the class and layout rules (5)
17. DEV-0107: Migrate the ticket drawer and field components to the class and layout rules (8)
18. DEV-0118: Migrate the ticket body, links, comments and notices to the class and layout rules (8)
19. DEV-0108: Migrate the document and command components (8)
20. DEV-0109: Migrate the planning, sidebar, settings and shortcuts components (8)
21. DEV-0110: Migrate the board components and animations (5)
22. DEV-0111: Align icons and illustrations with the guide (8)
23. DEV-0112: Name pages and composables as the guide asks (2)
24. DEV-0113: Close out the migration: the suppressions file deleted, every guide rule global at error (3)

### Decisions

Settled on 2026-11-03, before DEV-0095:

- The `dk-` prefix is retired. Classes take the component's name, as `local/class-name-prefix` ships in the guide, so the rule needs no app-prefix option.
- The 142 vendored Imago classes are reported in new code. Existing files stay in the suppressions file until the migration moves the rules into the controls that use them, and no `allow` list carries them.
- JSDoc for props follows the guide: a one-sentence comment on each `defineProps` key and call signatures on `defineEmits`. The 17 components with `@typedef Props` and `@typedef Emits` are converted in DEV-0098.
- Tests, settled on 2026-11-05 for the Sprint 3 migration tickets: unit tests only for the main business logic (composables, props factories and helpers with real logic), with no test per component. The linters, the type check and the before-and-after screenshots cover component markup, so the migration moves fast and feature work resumes sooner. Existing tests keep passing and change only where a migration changes what they query.

### Open questions

- `Flex`'s `as` prop: renamed to the guide's `tag` (Vuetify's name too).

### Done when

`web/` passes the guide's full lint setup (`lint:js` with every guide rule and local rule at error, `lint:types`, `lint:format`, `lint:css`, `lint:spelling`, `lint:rules`) with `--max-warnings 0`, every allowlist entry is justified in the config, the web tests pass, and the board looks and behaves as it did before the migration.
