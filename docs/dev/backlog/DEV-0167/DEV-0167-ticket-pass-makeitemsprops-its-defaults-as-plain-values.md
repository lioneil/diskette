---
title: Pass makeItemsProps its defaults as plain values
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 2
parent: DEV-0094
created: 2026-11-17T13:26:29+08:00
updated: 2026-11-21T12:16:20+08:00
sprint: SPRINT-0006
links: {blocks: [DEV-0166]}
rank: 159744
---

### Summary

`makeItemsProps` takes prop options as its argument, `{ itemTitle: { default: 'label' } }`, and every caller that changes `itemTitle` or `itemValue` changes only its default. The factory takes default values by prop name instead, as Vuetify's `propsFactory` does: `...makeItemsProps({ itemTitle: 'label', itemValue: 'key' })`. No behaviour a user can see changes.

### Impact

Each caller wraps its default in `{ default: ... }`: 11 such overrides in 7 components, all of them defaults. A plain value reads as the default and leaves nothing else to override. DEV-0166 gives `makeControlProps` and `makeLayoutProps` their argument, so settling the form here first leaves one form for both tickets.

### Approach

The callers on main at `d200aee`, under `web/src/components/`:

- `itemTitle` default: `ticket/TicketComments.vue` (`body`), `containers/DropMenu.vue`, `ticket/FieldChip.vue` and `board/SortControl.vue` (`label`).
- `itemValue` default: `feedback/ConfirmDialogItems.vue`, `ticket/TicketLinks.vue` and `planning/PlanningRows.vue` (`code`), `ticket/TicketComments.vue` (`id`), `containers/DropMenu.vue`, `ticket/FieldChip.vue` and `board/SortControl.vue` (`key`).
- `items` is the one prop with other overrides. Six callers narrow its JSDoc `PropType` to their item type so `vue-tsc` reads it (`ConfirmDialogItems`, `TicketComments`, `DropMenu`, `TicketLinks`, `FieldChip`, `PlanningRows`), and `FieldChip.vue` makes it optional with `required: false, default: null`, opening a popover when it has no items.

Open, decided at the start: how `items` keeps each caller's type, and how `FieldChip` makes it optional, under the value form. One option is `items` defaulting to `() => []`, as Vuetify's `makeItemsProps` does, with `FieldChip` reading an empty list as no items; the type is the other half of the question.

Vuetify 3.7.2's `propsFactory` (`util/propsFactory.mjs`) returns `defaults => ...` and writes `default: defaults[prop]` over each prop's definition; `VSelect` calls `...makeItemsProps({ itemChildren: false })`.

`makeColorProps` and `makeVariantProps` callers also change only `default` (`{ color: { default: 'primary' } }`, `{ variant: { default: 'outline' } }`). Moving them to the value form is outside this task unless the user adds them.

### Done when

- [ ] `makeItemsProps({ itemTitle: 'label', itemValue: 'key' })` returns `itemTitle` and `itemValue` with those defaults and their shared `type`, covered in `web/tests/makeItemsProps.test.js`.
- [ ] No caller passes `{ default: ... }` to `makeItemsProps`.
- [ ] `npm run build`'s type check passes with each caller's `items` typed as before.
- [ ] `FieldChip` still opens its popover when it has no items.
- [ ] `makeItemsProps`'s JSDoc and `structure.md`'s props section (changed in `codrasil/coding`, brought back with `install.sh`) describe the value form.
- [ ] `npm test`, `npm run lint` and `npm run lint:rules` pass.
