---
title: Surface props come from shared factories
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
parent: DEV-0094
created: 2026-11-26T13:05:39+08:00
updated: 2026-11-26T13:08:09+08:00
rank: 175104
---

### Summary

`Card`, `Toolbar` and `DrawerPanel` wrap `Sheet` and restate its `bgColor`, `border` or `rounded` declarations by hand, and `CardHeader` and `CardFooter` pass `align`, `direction`, `gap` and `justify` to their root `Flex` as fallthrough attributes, which `vue-tsc` does not check (`<CardHeader align="strat">` passes, `<Flex align="strat">` fails). This task adds the surface factories, `makeBorderProps`, `makeRoundedProps` and `makeBgColorProps`, moves those props onto them, and makes `CardHeader` and `CardFooter` declare the options they pass on. No behaviour a user can see changes.

### Impact

`Card.vue` restates `Sheet`'s 11-value radius union, and `Toolbar.vue` restates its `bgColor` union with one value missing, so the copies already differ. A wrapper that restates its root's props can differ from them, and `vue-tsc` does not check an option passed as an attribute. DEV-0166's `local/props-from-factory` rule fails any key a factory declares, so once these factories exist the rule guards these props too.

### Approach

Follow the scope DEV-0166 settles: one factory per shared concept, as Vuetify's `makeBorderProps` and `makeRoundedProps`, each taking plain defaults by prop name.

- `makeBorderProps` (`border`): `Sheet`, `Card` (`border: true`) and `DrawerPanel` (`border: 's'`, whose type widens from `'s' | 't'` to the full union).
- `makeRoundedProps` (`rounded`): `Sheet` and `Card` (`rounded: 'default'`).
- `makeBgColorProps` (`bgColor`, Sheet's neutral surfaces): `Sheet`, `Card` and `Toolbar`, whose union gains `primary-soft`.
- `feedback/StatusDot.vue`'s `bgColor` is a raw CSS color, another meaning, so it becomes `dotColor`, in the `<part>Color` style of Vuetify's `trackColor`.
- `CardHeader` and `CardFooter` declare the `Flex` options they pass on, with `gap` from its factory and `CardHeader`'s `small` default through the factory's argument.
- `borderColor` and `elevation` stay in `Sheet`, the one component that declares them.

Paths are under `web/src/components/`. Split from DEV-0166 on 2026-11-26, when its scope passed 8 points.

### Done when

- [ ] No component under `web/src` writes `bgColor`, `border` or `rounded` by hand, and `npm run lint` passes with `local/props-from-factory`.
- [ ] `CardHeader` and `CardFooter` declare every option they pass to `Flex`, and `vue-tsc` fails `<CardHeader align="strat">`.
- [ ] The user checks the board at 1440 px and 390 px in both themes and sees no change.
- [ ] `npm test`, `npm run lint:rules` and `npm run build` pass.
