---
title: Add the type check and clear its errors
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, types]
points: 5
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T13:58:18+08:00
links: {blocks: [DEV-0113]}
sprint: SPRINT-0002
resolved: 2026-11-04T13:41:09+08:00
rank: 102400
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Run `lint:types` as part of `npm run lint`.
- Fix the 90 `vue-tsc` errors in `src/` that `feature/DEV-0098-composable-api-jsdoc` leaves: the 46 there were before DEV-0098 (`b2feaa0`), less the 9 DEV-0098 cleared, plus the 53 its JSDoc types exposed, listed below. Add `@type` on `ref(null)` and `ref([])` where the stored type is hidden.
- Stop the type check reading `node_modules/sortablejs/Sortable.min.js`, which gives 176 more errors: `jsconfig.json` checks installed JavaScript two levels deep by default. Set `maxNodeModuleJsDepth` to 0 or install `@types/sortablejs`, and raise the choice in `codrasil/coding` if the guide's `jsconfig.json` needs it too.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

### Errors the JSDoc types exposed

DEV-0098 gave the API and the composables precise JSDoc types, and on 2026-11-04 the user chose to keep them true over loosening them to hold the error count. Each error below is a true type meeting an untyped call site. Lines are as of DEV-0098's branch.

Props that lost their type with the `@typedef Props` blocks (25). With only `type: Object` or `type: Array` in `defineProps`, the prop is `Record<string, any>` or `unknown[]`. The fix is a `PropType` cast on each runtime declaration:

- `src/components/controls/RadioGroup.vue:33, 36, 37, 39`: `options` is `unknown[]`; cast it to `PropType<Option[]>` with the `Option` typedef in the same file.
- `src/components/document/DocSection.vue:19` and `src/components/document/DocumentDrawer.vue:45, 47`: `doc` should be `{ kind: string, path: string }`.
- `src/components/planning/PlanningMatch.vue:17` (two errors): the group should be `{ code: string }`.
- `src/components/planning/PlanningRows.vue:34` (three errors) and `:35` (two errors): the rows should be `Ticket[]`, and `list` is `'main' | 'closed'`.
- `src/components/planning/SprintGroup.vue:35, 36, 37, 41, 43, 45, 63`: the group should be `Sprint` (or the `{ code, state, start?, end? }` shape `usePlanningGroups` builds).
- `src/components/shells/SprintDetails.vue:20, 21` and `src/components/shells/SprintProgress.vue:15`: the sprint should be `Sprint`.
- `src/components/ticket/TicketMenu.vue:25`: the ticket should be `{ code: string, path: string }` or `Ticket`.

Untyped props passed to newly typed composables (9). The fix is a `PropType` cast:

- `src/components/board/FilterPopover.vue:14`: the options go to `useFilterMenu` as `{ value, label, prio?, handle?, nobody? }[]`.
- `src/components/ticket/TicketComments.vue:12`: `Comment[]`.
- `src/components/ticket/BodyEditor.vue:97`, `src/components/ticket/TicketTitle.vue:17` and `src/components/ticket/TicketMeta.vue:65`: `Detail`.
- `src/components/ticket/TicketMeta.vue:36`: `Ticket`, for `useTicketMeta`.
- `src/components/ticket/TicketLinks.vue:27`: `Link[]`; `:46`: the `useTicketWrites` store.
- `src/components/document/OutlineRail.vue:12`: `HTMLElement`; the prop holds the body element.

The command palette's items are `Ticket | Command` (13). `useTicketSearch().items` holds both, and its consumers cannot narrow the union. The fix is a narrowing, or keeping the command list apart from the ticket search:

- `src/components/command/CommandPaletteDialog.vue:62, 71, 73, 79, 91, 100, 102, 108, 114, 115`.
- `src/composables/useLinkPicker.js:58` (two errors) and `:103`: it passes `commandMode` false, so its items are `Ticket[]` at runtime.

The rest (6):

- `src/composables/useTicketWrites.js:245, 259` and `:273` (two errors): `without()` copies a ticket through `Object.fromEntries`, typed `{ [k: string]: any }`, into the `Ticket[]` store. The fix is a typed `without`.
- `src/composables/useTicketRoute.js:33`: `route.params.code` is `string | string[]`, while `code` is `ComputedRef<string>`. The routes `/board/:code?` and `/planning/:code?` never repeat, so a cast in the body is safe.
- `src/components/settings/SettingsModal.vue:54`: `setTheme` takes `'system' | 'light' | 'dark'`, and the theme table passes a `string`. Type the table.

Cleared by DEV-0098 (9): the four `not assignable to type 'Props'` errors in `DocSection.vue`, `DocumentDrawer.vue`, `PlanningRows.vue` and `PlanningRow.vue`, the `DropMenu.vue` TS2345, the three `string | string[]` errors in `KanbanBoard.vue`, `PlanningMainWindow.vue` and `useDocumentTitle.js`, and the `useTicketRoute.js` TS2345.

### Types still loose

Found in DEV-0098's final review and outside its scope: `src/composables/useSprints.js` types the sprints as `object[]` and `object | null` and the error as `Error`, where `Sprint` and `ApiError` now exist, and `src/composables/useFieldMenus.js` returns `object[]` items that `useNewTicketModal` and `useTicketFields` call `MenuItem[]`.

**Done when:** `npm run lint:types` passes and is part of `npm run lint`.
