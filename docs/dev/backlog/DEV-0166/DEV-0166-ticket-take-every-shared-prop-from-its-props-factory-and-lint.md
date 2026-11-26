---
title: Take every shared prop from its props factory, and lint components for hand-written ones
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 5
parent: DEV-0094
created: 2026-11-17T13:26:29+08:00
updated: 2026-11-26T11:10:43+08:00
sprint: SPRINT-0006
---

### Summary

37 props in 30 components declare by hand a prop that a factory in `web/src/props/` declares: `label`, `hint` and `disabled` from `makeControlProps`, and `tag` and `gap` from `makeLayoutProps`. This task moves each onto a factory, gives the factories the argument they lack, adds a lint rule that fails a component declaring such a prop by hand, and makes CLAUDE.md, the factory's JSDoc and `structure.md` state one scope. No behaviour a user can see changes.

### Impact

CLAUDE.md's Code grounding check 1 says a prop that a factory declares comes from that factory, and it was waived three times after it was written: DEV-0130 gave `SortControl` a hand-written `label`, DEV-0145 gave `SelectButton` a hand-written `disabled`, and DEV-0164 gave five Planning header components one each. Each plan cited an existing hand-written prop as precedent, and DEV-0164's whole-ticket review accepted it. Every hand-written prop left on main is the next precedent, and no lint rule catches a new one: `local/props-shape` checks only the factory files. The analysis is DEV-0164's `progress/props-factory-report.md` (local, not in git).

### Approach

Decide with the user at the start, and record the answers here:

- Q1. `disabled` outside the form controls (the menu triggers, `NavRow`, `TypeGlyph`), which would otherwise receive `label`, `hint`, `errorMessages` and `hideDetails` they never draw. Recommended: a factory of its own for `disabled`, which `makeControlProps` spreads and the triggers spread alone. Vuetify 3.7.2 keeps `disabled` in `makeValidationProps` (inputs) and in `makeGroupItemProps` (`VBtn`, `VChip`).
- Q2. A `label` that means an accessible name, a chip's text or a stat's caption (11 components). Recommended: CLAUDE.md lists the meaning each factory key has, and a prop with a different meaning takes a different name.
- Q3. `tag` and `gap` outside `Flex` and `Grid`. Recommended: `tag` gets a factory of its own, as Vuetify's `makeTagProps`, which 49 Vuetify components spread; this departs from `structure.md`'s one factory per component family, so `structure.md` changes in `codrasil/coding` to match. **Decided 2026-11-26, in DEV-0179:** the user chose `makeTagProps`. DEV-0179 adds `web/src/props/makeTagProps.js` (`tag`, default `div`, no argument), `makeLayoutProps` spreads it, and `Card` and `CardBody` spread it; this task moves the other `tag` props onto it and changes `structure.md`.

The factories' argument takes the form DEV-0167 settles for `makeItemsProps`; doing DEV-0167 first leaves one form to follow.

Then:

- Each factory takes its argument in the value form DEV-0167 settled: plain defaults by prop name, set with `usePropDefaults`.
- Each prop below moves onto its factory.
- A local ESLint rule, `local/props-from-factory`, in `web/eslint/rules/` with its spec file: a component whose `defineProps` writes a key that a factory in `src/props/` declares fails unless it spreads that factory.
- CLAUDE.md check 1 gains: "No exception. When the factory cannot express the prop, the plan gives the factory its argument; when that is impossible, the plan asks the user before the build. An existing file that breaks the rule is debt: cite the rule, never the file." The same line joins Lessons for agent briefs.
- The factory's JSDoc, CLAUDE.md and `structure.md` (changed in `codrasil/coding`, brought back with `install.sh`) state the scope Q1 to Q3 settle.

Two props joined on 2026-11-26 from DEV-0179's whole-ticket review, both waiting on the factories' argument form:

- `containers/CardHeader.vue` and `containers/CardFooter.vue` declare no layout props and pass `align`, `direction`, `gap` and `justify` to their root `Flex` as fallthrough attributes, which `vue-tsc` does not check (`<CardHeader align="strat">` passes, `<Flex align="strat">` fails). Each declares the options it passes on, with `gap` from `makeLayoutProps` and `CardHeader`'s `small` default through the factory's argument.
- `containers/Card.vue` restates `Sheet`'s `bgColor`, `border` and `rounded` declarations, the 11-value radius union included. A surface factory that `Sheet` and `Card` spread (Vuetify splits it into `makeBorderProps` and `makeRoundedProps`) takes `Card`'s `true` and `'default'` defaults in its argument.

The report's workflow proposals for agent-kit (the whole-ticket review testing each plan exception against the rule text, and exceptions put to the user as a question) belong to agent-kit and are outside this task.

The props on main at `d200aee`, by kind:

- Form controls, the factory's own family (7): `controls/SearchInput.vue` (`label`, `disabled`), `controls/SelectButton.vue` (`label`, `disabled`), `controls/ControlField.vue` (`disabled`), `controls/RadioGroup.vue` (`label`), `controls/RadioOption.vue` (`hint`).
- `tag` and `gap` outside `Flex` and `Grid` (12): `containers/Block.vue` (`tag`), `containers/List.vue` (`tag`, `gap`), `containers/ModalBody.vue` (`tag`), `containers/Sheet.vue` (`tag`), `containers/Toolbar.vue` (`tag`), `containers/DescriptionList.vue` (`gap`), `controls/ButtonGroup.vue` (`gap`), `display/SectionLabel.vue` (`tag`), `display/VisuallyHidden.vue` (`tag`), `shells/DrawerPanel.vue` (`tag`), `planning/PlanningGroupHeader.vue` (`tag`).
- `disabled` on a component that is not a form control (7): `sidebar/NavRow.vue`, `ticket/TypeGlyph.vue`, `board/SortControl.vue`, `board/FilterPopover.vue`, `planning/PlanningFilterMenu.vue`, `planning/PlanningEpicsButton.vue`, `planning/PlanningToolbar.vue`.
- `label` with another meaning (11): `board/CountStat.vue`, `board/FilterPopover.vue`, `board/SortControl.vue`, `controls/CloseButton.vue`, `controls/OverflowButton.vue`, `controls/ResizeHandle.vue`, `ticket/FieldChip.vue`, `ticket/LabelChip.vue`, `ticket/PriorityMark.vue`, `planning/PlanningGroupHeader.vue`, `shells/DrawerPanel.vue`.

Paths are under `web/src/components/`. `color`, `variant`, `items`, `itemTitle` and `itemValue` always come from their factories today.

### Done when

- [ ] Q1 to Q3 are decided and recorded in this ticket.
- [ ] `npm run lint` passes with `local/props-from-factory` on, and the rule's spec fails a component that writes `disabled` by hand and passes one that spreads the factory.
- [ ] No component under `web/src` writes by hand a prop that a factory declares.
- [ ] CLAUDE.md check 1 and Lessons for agent briefs include the no-exception line.
- [ ] The factory's JSDoc, CLAUDE.md and `structure.md` after `install.sh` state the same scope.
- [ ] The user checks the board at 1440 px and 390 px in both themes and sees no change.
- [ ] `npm test`, `npm run lint:rules` and `npm run build` pass.
