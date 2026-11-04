# Document every composable and API function with complete JSDoc

Ticket: DEV-0098, part of the epic DEV-0094. The guide pages are `docs/wiki/coding/javascript/jsdoc.md` ("Every exported function has a complete block", "A block is a description, then tags", "Types are written in `typescript` mode", "Name a repeated object shape with `@typedef`") and `docs/wiki/coding/vue/jsdoc.md` ("Document each prop on its key", "A composable's block names and describes each member it returns"). The work starts from DEV-0112's branch, `feature/DEV-0112-page-and-composable-names` at `b2feaa0`, which is in review: it renames eight composables this ticket documents (`useCopy` to `useClipboard`, `useConfirm` to `useConfirmDialog` and six more), and it already holds DEV-0097's `const` arrows. DEV-0098 merges after DEV-0112.

## Summary

Every exported function in `web/src/api/`, `web/src/composables/` and `web/src/directives/` gets a complete JSDoc block: a description, a `@param` for each parameter and a `@returns` that names each member a composable returns. The server's JSON shapes become `@typedef`s in the `api/` file that returns them, so composables can name `Ticket` or `Sprint` where they now say `object`. The existing blocks lose their form reports (`tag-lines`, the hyphen, `Function`, `[name=value]` defaults), and the 17 components that still describe their props with `@typedef Props` move each sentence onto its `defineProps` key. Every JSDoc entry those files had in `web/eslint-suppressions.json` is pruned. The board looks and behaves as before.

## The reports today

Counted from `web/eslint-suppressions.json` at `b2feaa0`:

- `jsdoc/require-jsdoc`: 94 in 78 `.js` files (21 in `src/api/`, 71 in `src/composables/`, 2 in `src/directives/autofocus.js`), and 135 in 44 `.vue` files.
- `jsdoc/tag-lines`: 65 in 33 files, 64 of them in composables and 1 in `RadioGroup.vue`.
- `jsdoc/check-types`: 29 in 18 `.vue` files, all `Object` where the `typescript` mode wants `object`: 28 in the 17 `@typedef Props` components and 1 in `SprintChip.vue:15`.
- `jsdoc/reject-function-type`: 6 in `useContextMenu.js`, `useDrawerShortcuts.js` and `usePlanningRowMenu.js`.
- `jsdoc/no-defaults`: 4 in `useDropMenu.js`, `useKeySequence.js`, `useSearchInput.js` and `useSprintChip.js`.
- `jsdoc/require-hyphen-before-param-description`: 5 in `usePlanningRanks.js` and `useTicketMatch.js`.

The 17 `@typedef Props` components: `controls/Button.vue`, `controls/RadioGroup.vue`, `controls/RadioOption.vue`, `controls/SectionLabel.vue`, `document/DocSection.vue`, `document/DocumentDrawer.vue`, `planning/PlanningMatch.vue`, `planning/PlanningRow.vue`, `planning/PlanningRows.vue`, `planning/SprintGroup.vue`, `shells/DrawerPanel.vue`, `shells/Flex.vue`, `shells/PageHeader.vue`, `shells/SprintDetails.vue`, `shells/SprintProgress.vue`, `ticket/PriorityMark.vue`, `ticket/TicketMenu.vue`. Their `require-jsdoc` reports (53 of the 135) are their props keys.

## Decisions

- The API's response shapes are `@typedef`s that mirror the Go structs in `internal/api/api.go`, field for field, with the JSON names: `Ticket`, `Detail`, `Link`, `Comment` and `DocFile` in `src/api/tickets.js`; `Sprint` and `SprintEntry` in `src/api/sprints.js`; `Meta`, `Column`, `Member` and `Me` in `src/api/meta.js`; `Event` in `src/api/events.js`; and `ApiError`, the `Error` the client throws with `hint`, `code`, `status`, `hash`, `content` and `offline`, in `src/api/client.js`. A Go field with `omitempty` or a pointer type is an optional `[name]` property. Each typedef's description comes from the Go doc comment. Composables name them as `import('@/api/tickets.js').Ticket`. `Problem`, `Token` and `DocContent` are not read by the web board and get no typedef. A shape that only one composable builds stays an inline type in that composable's block.
- What each `api/` call resolves to is read from the route's handler in `internal/httpserver/`, so a `@returns` says `Promise<Ticket>`, `Promise<Detail>` or `Promise<null>` (a 204) as the server answers.
- A composable's `@returns` is an inline object type with one member per returned key and a description that says what each member is, the form `src/composables/usePlanningFilter.js:10-23` already uses. A `@typedef` for the return is used only when the same shape is returned or taken by more than one file. A composable that returns nothing has no `@returns`.
- New descriptions start with a verb and end with a period, as `docs/wiki/coding/javascript/jsdoc.md` asks. A `//` comment above an export today is the source of its new description: its sentences move into the block, reworded only to start with a verb. Existing JSDoc descriptions keep their wording; only their tags change.
- `Function` becomes the call signature the code calls it with, such as `() => void` or `(code: string) => void`. A `@param {T} [name=value]` becomes `@param {T} [name]` with the default said in the description ("`'ghost'` when omitted"), and the default stays in the signature.
- Private helpers inside a composable (not exported) are outside this ticket: the guide's one-sentence rule for them is not enforced, and the returned actions are already described in the composable's `@returns`.
- `ref(null)` and `ref([])` declarations stay unannotated. The guide's rule for them is review-only, and the type errors a real annotation can surface belong with DEV-0099, which adds the type check. A `@returns` still names the real type of such a member.
- The 17 `@typedef Props` components follow `docs/wiki/coding/vue/jsdoc.md`: each `@property` sentence becomes a `/** ... */` comment on its `defineProps` key, the typedef and the `/** @type {Props} */` above `defineProps` are deleted, and the component's own description stays as a block above the props. The runtime declaration does not change. `RadioGroup.vue`'s `Option` typedef is a shape the component takes, so it stays, with `object` for `Object` and the `tag-lines` blank line. `SprintChip.vue:15` holds the chip's element or component, not a sprint, so it is typed `import('vue').ShallowRef<HTMLElement | { $el: HTMLElement } | null>`.
- The other 27 `.vue` files with `require-jsdoc` reports (82 reports: props keys without comments, and the untyped `defineEmits` declarations) stay in the suppressions file. The epic's folder tickets DEV-0106 to DEV-0110 document props and emits while they migrate each folder.
- `eslint.config.js` does not change. Entries are pruned with `npx eslint --prune-suppressions`.
- Types stay true to what the code does, even where a precise type makes `npm run lint:types` report a new error at an untyped call site. The code does not change. Each new error, compared with the count at `b2feaa0` (222), is listed with its file, line and the type that exposed it on DEV-0099, which adds the type check and clears its errors. The user chose this on 2026-11-04, when Task 3's types took the count from 222 to 228, over loosening the types to hold 222. A type that is plainly wrong is still corrected.

## Acceptance Criteria

1. With suppressions ignored, ESLint reports 0 `jsdoc/require-jsdoc` messages in `src/**/*.js`, and 0 `jsdoc/tag-lines`, `jsdoc/check-types`, `jsdoc/reject-function-type`, `jsdoc/no-defaults`, `jsdoc/require-hyphen-before-param-description`, `jsdoc/require-param` and `jsdoc/require-returns` messages anywhere in `src/`.
2. `web/eslint-suppressions.json` holds no `jsdoc/*` entry for a `.js` file, none for the 17 converted components, and no `jsdoc/check-types` or `jsdoc/tag-lines` entry at all. The only `jsdoc/*` entries left are `jsdoc/require-jsdoc` in the 27 other `.vue` files.
3. `grep -rn '@typedef {Object} Props' web/src` finds nothing, and `src/api/` holds a `@typedef` for each shape named in Decisions, each property matching its Go struct field.
4. Every exported composable that returns a value has a `@returns` naming each returned member.
5. `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` in `web/` each exit 0, and every `npm run lint:types` error beyond the 222 at `b2feaa0` is listed on DEV-0099 with its file, line and the type that exposed it.
6. The board behaves as before.

## Verification Plan

### VP-1: The reports are gone (covers AC 1, 2, 5)

- **Preconditions:** the branch, with `npm ci` run in `web/`.
- **Expectations:** the named JSDoc rules report nothing in the files this ticket covers with suppressions ignored, their entries are pruned, and lint, tests, build and the type check are no worse.
- **Verified when:** the JSON report counted by rule and file kind shows the zeros of AC 1, the suppressions file holds only the `.vue` `require-jsdoc` entries of AC 2, the four commands exit 0, and the `lint:types` errors that are new against `b2feaa0` match the list on DEV-0099 one for one.

### VP-2: The blocks say what the code does (covers AC 3, 4)

- **Preconditions:** VP-1 holds.
- **Expectations:** the typedefs match the server, and each block's description and types match the function under it.
- **Verified when:** each `src/api/` typedef is read against its struct in `internal/api/api.go` with no missing, extra or mistyped field; a sample of 15 composables across the alphabet, including `useBoard.js`, `useTicket.js`, `useSprints.js`, `useDropMenu.js` and `useLiveUpdates.js`, shows a `@returns` that lists every key of the returned object with a type that matches it; and the 17 components carry one comment per `defineProps` key and no `@typedef Props`.

### VP-3: Nothing changed at runtime (covers AC 6)

- **Preconditions:** VP-1 holds.
- **Expectations:** only comments changed.
- **Verified when:** every added or removed line in `git diff b2feaa0 -- web/src` is a comment line, and in the browser the board, a ticket drawer, the Planning page and the sprint chip popover work with no new console error.
