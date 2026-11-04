# Add the type check and clear its errors

Ticket: DEV-0099, part of the epic DEV-0094. The guide pages are `docs/wiki/coding/javascript/linting.md` ("Type check", `jsconfig.json` and the `lint:types` script), `docs/wiki/coding/javascript/jsdoc.md` ("Types are written in `typescript` mode", "Name a repeated object shape with `@typedef`") and `docs/wiki/coding/vue/jsdoc.md` ("Document each prop on its key"). The work starts from `main` at `0291532`, which holds DEV-0098's typedefs and composable types. The ticket's line numbers were taken from DEV-0098's branch and match `main` for every file it lists.

## Summary

`npm run lint` gains `npm run lint:types` as its last step, so the type check runs on every lint, in the pre-push hook (`make hooks`) and in CI, which both call `npm run lint`. For that to pass, the 90 errors `vue-tsc` reports in `web/src/` are fixed, and the 176 errors it reports in `node_modules/sortablejs/Sortable.min.js` stop by setting `maxNodeModuleJsDepth` to 0 in `web/jsconfig.json`. Every fix keeps the precise JSDoc types DEV-0098 wrote true: a prop gets a `PropType` cast on its runtime declaration, a DOM lookup gets a cast to the element it finds, and a function whose type is narrower or wider than what its code does gets the right type. No `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck` is added. The command palette stops mixing tickets and commands in one list its template cannot narrow, `useSprints` and `useFieldMenus` use the typedefs that exist, and the suppressions of the fixed files leave `web/eslint-suppressions.json`. The board looks and behaves as before.

## The errors today

Counted with `npx vue-tsc --noEmit -p jsconfig.json` in `web/` at `0291532`:

- 90 errors in `src/`: 51 in 22 `.vue` files and 39 in 22 `.js` files.
- 176 more in `node_modules/sortablejs/Sortable.min.js`, which `jsconfig.json` reads because a `jsconfig.json` checks installed JavaScript two levels deep by default. With `--maxNodeModuleJsDepth 0` the run reports the same 90 `src/` errors and nothing from `node_modules`.

By cause:

- Props that lost their type with DEV-0098's `@typedef Props` blocks, or never had one, so `type: Object` is `Record<string, any>` and `type: Array` is `unknown[]` (39 errors in 20 components, from `FilterPopover.vue` to `TicketTitle.vue`).
- The command palette's `Ticket | Command` items (13: 10 in `CommandPaletteDialog.vue`, 3 in `useLinkPicker.js`).
- DOM lookups typed `Element` or `EventTarget` where the code needs `HTMLElement` or `Node`, and the two `$el` reads on `HTMLElement | { $el: HTMLElement }` (19 in 11 composables).
- Sprint parameters typed narrower than the code reads (6, in `useSprintGroup.js`, `useSprintMenu.js` and `useSprintActions.js`).
- Single errors with their own cause (13): `Banner.vue:7`, `SettingsModal.vue:54`, `useDoneWindow.js:24`, `useMarkdown.js:214`, `usePlanningRanks.js:46`, `usePlanningRowMenu.js:91` and `:97`, `usePlatform.js:1`, `useTicketRoute.js:33`, and `useTicketWrites.js:245`, `:259` and `:273` (two).

## Decisions

- `web/jsconfig.json` gets `"maxNodeModuleJsDepth": 0`. `@types/sortablejs` was rejected: it adds an exact-pinned dev dependency for two call sites (`useLaneSortable.js:2` and `usePlanningSortable.js:2` each pass `new Sortable` a plain options object), and its event types could surface errors in those callbacks. The guide's `jsconfig.json` in `linting.md` has the same two-level default, so a project that imports an untyped package gets its minified source checked: the plan records that as a note to raise in `codrasil/coding` and never edits the installed guide.
- A precise prop type is a JSDoc cast on the runtime declaration, `type: /** @type {import('vue').PropType<T>} */ (Object)`, with the one-sentence comment above the key kept. The runtime declaration (`Object`, `Array`, `String`) does not change, and no `@typedef Props` returns. Shapes the API already names are imported in the cast as `import('@/api/tickets.js').Ticket`, the form `useTicketFields.js` and `useNewTicketModal.js` already use. A shape only one component takes stays inline in its cast.
- The props: `RadioGroup.vue:22` `Option[]` (the typedef in the same file); `DocSection.vue:14` and `DocumentDrawer.vue:25` `DocFile`; `PlanningMatch.vue:10` `{ code: string }`; `PlanningRows.vue:14` `Ticket[]` and `:18` `'main' | 'closed'`; `SprintGroup.vue:27`, `SprintDetails.vue:15` and `SprintProgress.vue:10` `Sprint`; `TicketMenu.vue:18` `Ticket`; `FilterPopover.vue:10` `{ value: string, label: string, prio?: string, handle?: string, nobody?: boolean }[]`; `TicketComments.vue:8` `Comment[]`; `BodyEditor.vue:34`, `TicketTitle.vue:11` and `TicketMeta.vue:25` `Detail`, which also satisfies the `Ticket` that `useTicketMeta` reads; `TicketLinks.vue:19` `Link[]` and `:21` the `useTicketWrites` store; `OutlineRail.vue:10` `HTMLElement`. Three more come from errors the ticket's list leaves out: `KanbanColumn.vue:16` `{ name: string, total: number, hidden: number, tickets: Ticket[] }`, `SkeletonLines.vue:4` `string[]` and `DropMenu.vue:25` `MenuItem[]` from `useDropMenu.js`. `Banner.vue:7` types its validator's parameter `string`.
- The command palette keeps its single `items` list for `useListNavigation`, and `useTicketSearch` also returns `ticketItems` (`Ticket[]`) and `commandItems` (the commands), which `items` picks between. `CommandPaletteDialog.vue` already has one template branch for commands (`<template v-if="commandMode">`, line 58) and one for tickets (`<template v-else>`, line 87), so each branch reads its own list and needs no narrowing. `useLinkPicker.js:48` passes `commandMode` false, so it reads `ticketItems`. A narrowing was rejected: a template `v-for` cannot narrow a `Ticket | Command` item without a type guard on every property read, and the union would stay in `useLinkPicker.js`. A test of `useTicketSearch` is written before the split and passes before and after it.
- `useTicketWrites.js` types `without` with `@template`, so `without(t, 'resolved')` is `Omit<Ticket, 'resolved'>`, which a `Ticket` accepts because `resolved` is optional, and casts the one `pick(saved, CARD_KEYS)` call at line 273 to `Ticket`, because `CARD_KEYS` lists every required field of a `Ticket`. The ticket's list names `without` for line 273, but the error there is on `pick`.
- `useTicketRoute.js:33` casts `route.params.code` to `string` in the body, since `/board/:code?` and `/planning/:code?` never repeat the parameter. `SettingsModal.vue` types its `themes` table so `key` is `'system' | 'light' | 'dark'`.
- DOM lookups are cast where they are read, `/** @type {HTMLElement | null} */ (document.querySelector(...))?.focus()`, and `$el` reads cast the value to `HTMLElement & { $el?: HTMLElement }`. A helper function for the lookup was rejected: eleven call sites each read a different selector, and a helper would add a function nobody asked for.
- Sprint parameters follow what the code reads: `useSprintGroup`, `useSprintMenu` and `useSprintActions` take a `Sprint`, and `sprintDays` takes `{ start?: string, end?: string }` because its first line already returns for a missing date.
- `useSprints.js` types its list `Sprint[]`, its active sprint `Sprint | null` and its error `ApiError | null`. `useFieldMenus.js` types each of its menus `MenuItem[]`.
- `ref(null)` and `ref([])` get an `@type` where the stored type is the one a `@returns` names and the code does not show it: `tickets` in `useBoard.js`, `meta` in `useMeta.js`, `ticket` in `useTicket.js`, and `found`, `foundFor` and `settled` in `useTicketSearch.js`. Each is kept only while the type check stays at 0 errors; an annotation that exposes a new error is fixed at its cause or left off and listed in the progress note. Other refs are not swept.
- Code that changes at runtime: the palette's list split, the `without` signature with its cast wrapper, the prop declarations' cast syntax, and the `jsconfig.json` and `package.json` lines. The existing suite, 69 files and 652 tests, is the guard, plus one new file for `useTicketSearch`.
- `eslint.config.js` does not change. Suppressions are pruned with `npx eslint --prune-suppressions`.

## Acceptance Criteria

1. `npm run lint:types` in `web/` exits 0 with 0 errors, and `web/jsconfig.json` sets `maxNodeModuleJsDepth` to 0 so no `node_modules` file is checked.
2. `web/package.json`'s `lint` script ends with `&& npm run lint:types`, and `npm run lint` exits 0.
3. `grep -rnE '@ts-(ignore|expect-error|nocheck)' web/src` finds nothing, and no typedef or `@returns` type from DEV-0098 is loosened to hold the count.
4. Each prop in Decisions has its `PropType` cast on its runtime declaration and keeps its comment, and no `@typedef Props` exists.
5. `useTicketSearch` returns `ticketItems` and `commandItems`, `CommandPaletteDialog.vue` reads `commandItems` in its command branch and `ticketItems` in its ticket branch, `useLinkPicker.js` reads `ticketItems`, and a test covers the three lists.
6. `without` and `pick` in `useTicketWrites.js` are typed, `useTicketRoute.js` casts `route.params.code`, `SettingsModal.vue` types its theme table, and the DOM, sprint and single-error fixes of Decisions are in place.
7. `useSprints.js` and `useFieldMenus.js` name `Sprint`, `ApiError` and `MenuItem` where they said `object`, `object[]` or `Error`.
8. The refs named in Decisions carry an `@type`, or the progress note says why one does not.
9. `web/eslint-suppressions.json` is smaller by removals only, and `npm run lint:js` exits 0.
10. `npm run lint:rules`, `npx vitest run` and `npm run build` in `web/` each exit 0, and the board behaves as before.

## Verification Plan

### VP-1: The type check passes and runs with lint (covers AC 1, 2, 3)

- **Preconditions:** the branch, with `web/node_modules` installed.
- **Expectations:** the type check reads only `src/`, reports nothing, and is the last step of `npm run lint`.
- **Verified when:** `npm run lint:types` exits 0 with no `error TS` line, `grep '"lint"' web/package.json` shows the script ending in `npm run lint:types`, `npm run lint` exits 0, and the `@ts-` grep prints nothing.

### VP-2: The types say what the code does (covers AC 4, 6, 7, 8)

- **Preconditions:** VP-1 holds.
- **Expectations:** every cast and signature names the real shape, and the runtime declarations are the same.
- **Verified when:** a read of the prop components shows a `PropType` cast and a comment on each prop of Decisions with the original `Object`, `Array` or `String` inside the cast; `useTicketWrites.js`, `useTicketRoute.js`, `SettingsModal.vue`, `useSprints.js`, `useFieldMenus.js` and the sprint composables show the types of Decisions; and every non-comment line of `git diff 0291532 -- web/src` is a prop declaration, a line that carries a cast, the palette split or the `without` signature.

### VP-3: The palette lists are split without a change in what they show (covers AC 5)

- **Preconditions:** VP-1 holds.
- **Expectations:** the palette lists recent tickets when empty, searched tickets for text and commands after `>`, and the link picker lists tickets, as before.
- **Verified when:** the new `useTicketSearch` test passes against the code before the split and after it, `useLinkPicker`'s test passes with its mock returning `ticketItems`, and in the browser the palette shows each of the three lists and the ticket drawer's link picker finds a ticket.

### VP-4: The suppressions shrank and nothing else broke (covers AC 9, 10)

- **Preconditions:** VP-1 holds.
- **Expectations:** the entries the fixes cleared are gone, no entry was added, and the suite, the rules and the build pass.
- **Verified when:** `git diff 0291532 -- web/eslint-suppressions.json` shows only removed lines, `npm run lint:rules`, `npx vitest run` (70 files) and `npm run build` exit 0, and in the browser the board, a ticket drawer, the Planning page, the command palette (ticket search and the link picker) and Settings theme switching show no console or page error.
