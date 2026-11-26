---
title: Props factories take plain default values
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
parent: DEV-0094
created: 2026-11-17T13:26:29+08:00
updated: 2026-11-26T11:54:32+08:00
sprint: SPRINT-0006
links: {blocks: [DEV-0166]}
rank: 159744
resolved: 2026-11-26T11:54:32+08:00
---

### Summary

`makeItemsProps`, `makeColorProps` and `makeVariantProps` take prop options as their argument, and every caller changes only a default:

```js
...makeItemsProps({ itemTitle: { default: 'label' } }),
```

 The three factories take default values by prop name instead, as Vuetify's `propsFactory` does. No behaviour a user can see changes.

```js
...makeItemsProps({ itemTitle: 'label', itemValue: 'key' }),
...makeVariantProps({ variant: 'outline' }),
```

### Impact

Each caller wraps its default in a prop options object: 24 call sites on main at `e77a964`, all of them defaults. `items` is the one prop with more: nine callers narrow its type, and two of them also make it optional. A plain value reads as the default and leaves nothing else to override. DEV-0166 gives `makeControlProps`, `makeLayoutProps` and `makeTagProps` their argument, so settling the form here first leaves one form for every factory.

### Approach

Decided 2026-11-26 with the user:

- All three factories take the value form in this ticket (the user added `makeColorProps` and `makeVariantProps`), and the coding guide states one factory form.
- A composable, `web/src/composables/usePropDefaults.js`, replaces `useMerge.js`: `applyDefaults(props, defaults)` returns a fresh copy of the shared props with `default` replaced on each key `defaults` names, keeping `type` and `validator`, as Vuetify 3.7.2's `propsFactory` (`util/propsFactory.mjs`) writes `default: defaults[prop]` over each prop's definition. `useMerge.js` and its test are removed, since no other code calls them.
- `items` defaults to an empty list, as Vuetify's `makeItemsProps` does, and is no longer required. A caller that narrows its type passes a typed empty list, and `makeItemsProps`'s `@template` makes that return type the prop's `PropType`. `FieldChip` and `TicketTypeMenu` pass a typed `null`, so a chip with no items still opens its popover and a type glyph with no items is still drawn plain:

  ```js
  ...makeItemsProps({
    items: () => /** @type {Ticket[]} */ ([]),
    itemValue: 'code',
  }),
  ...makeItemsProps({
    items: () => /** @type {MenuItem[] | null} */ (null),
    itemTitle: 'label',
    itemValue: 'key',
  }),
  ```

- `makeColorProps` and `makeVariantProps` type their argument to the value union, so a misspelt variant such as `sold` fails `vue-tsc`.
- The guide changes in `codrasil/coding` through a pull request: the props section of `vue/structure.md`, the factory section of `vue/composables.md`, `vue/components.md`, the `local/props-shape` copy in `vue/linting.md` and `typescript/vue.md`. `install.sh` brings them back. CLAUDE.md's Code grounding check 1 and the `local/props-shape` rule's messages follow.

The callers, under `web/src/components/`:

- `makeItemsProps` (12): `display/DataTable.vue`, `feedback/ConfirmDialogItems.vue`, `epics/EpicsMenu.vue`, `ticket/TicketComments.vue`, `ticket/FieldChip.vue`, `board/FilterSortMenu.vue`, `board/SortControl.vue`, `planning/PlanningRows.vue`, `ticket/TicketLinks.vue`, `containers/DropMenu.vue`, `controls/SelectField.vue`, `ticket/TicketTypeMenu.vue`.
- `makeColorProps` (2): `feedback/ProgressBar.vue`, `feedback/Banner.vue`.
- `makeVariantProps` (10): `feedback/InfoNote.vue`, `feedback/Banner.vue`, `controls/SearchInput.vue`, `controls/TextArea.vue`, `controls/Button.vue`, `containers/Sheet.vue`, `ticket/FieldChip.vue`, `controls/ControlField.vue`, `ticket/TicketMeta.vue`, `containers/Toolbar.vue`.

A parent that leaves out `items` no longer gets Vue's missing-prop warning in development; every parent on main passes it.

### Done when

- [x] `makeItemsProps` given `label` and `key` for `itemTitle` and `itemValue` returns them as those props' defaults with their shared `type`, covered in `web/tests/makeItemsProps.test.js`.
- [x] `makeColorProps` given `info` for `color`, and `makeVariantProps` given `ghost` for `variant`, return that default with the shared `type` and `validator`, covered in `web/tests/makeColorProps.test.js`.
- [x] No caller passes a prop options object to a props factory, and `useMerge.js` is gone.
- [x] `npm run lint`'s type check passes with each caller's `items` typed as before.
- [x] `FieldChip` still opens its popover when it has no items, covered in `web/tests/FieldChip.test.js`.
- [x] The factories' JSDoc, CLAUDE.md check 1 and the guide (changed in `codrasil/coding`, brought back with `install.sh`) describe the value form.
- [x] `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` pass.
