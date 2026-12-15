---
title: Take every shared prop from its props factory, and lint components for hand-written ones
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 8
parent: DEV-0094
created: 2026-11-17T13:26:29+08:00
updated: 2026-11-26T19:07:20+08:00
sprint: SPRINT-0006
links: {blocks: [DEV-0188]}
resolved: 2026-11-26T19:07:20+08:00
rank: 160768
---

### Summary

43 props in 36 components declare by hand a prop that a factory in `web/src/props/` declares: `label`, `hint` and `disabled` from `makeControlProps`, and `tag` and `gap` from `makeLayoutProps`. This task splits the factories into one per shared concept, gives every factory the plain-defaults argument, moves each prop onto its factory or renames it to the name its meaning takes, adds a lint rule that fails a component declaring a factory's prop by hand, and makes CLAUDE.md, the factories' JSDoc and `structure.md` state one scope. No behaviour a user can see changes.

### Impact

CLAUDE.md's Code grounding check 1 says a prop that a factory declares comes from that factory, and it was waived three times after it was written: DEV-0130 gave `SortControl` a hand-written `label`, DEV-0145 gave `SelectButton` a hand-written `disabled`, and DEV-0164 gave five Planning header components one each. Each plan cited an existing hand-written prop as precedent, and DEV-0164's whole-ticket review accepted it. Every hand-written prop left on main is the next precedent, and no lint rule catches a new one: `local/props-shape` checks only the factory files. The analysis is DEV-0164's `progress/props-factory-report.md` (local, not in git).

### Approach

**Decided 2026-11-26, the design approval:** a factory holds one shared concept, as Vuetify's `makeTagProps` does, and any component that draws the concept spreads it, whatever its family. A family factory is made of concept factories and its own keys. A component never receives a prop it does not draw.

- Q1, `disabled` outside the form controls: `makeDisabledProps` (`disabled`), which `makeControlProps` spreads and every other component that draws `disabled` spreads alone: the menu triggers, `ControlField`, `SearchInput`, `NavRow`, `TypeGlyph`, `EpicsButton` and `PlanningToolbar`. `makeHintProps` (`hint`) does the same for `RadioOption` and `ControlDetails`.
- Q2, a `label` with another meaning: a name says one meaning, after Vuetify. `label` is a form control's visible name, from `makeControlProps` only. an accessible name with no visible text of its own is the `aria-label` attribute, which a component that also shows it or hands it to an inner element declares as `ariaLabel` (Vuetify's `VPagination`); `<part>AriaLabel` (Vuetify's `nextAriaLabel`) names one part. `text` (Vuetify's `VBtn` and `VChip`) is visible text the component draws.
- Q3, `tag` and `gap` outside `Flex` and `Grid`: `makeTagProps` (`tag`), decided in DEV-0179, and `makeGapProps` (`gap`); `makeLayoutProps` is made of the two.
- `RadioGroup`'s `label` is its legend, a form control's name, so it spreads `makeControlProps` and draws its hint and errors under the group, as Vuetify's `VRadioGroup` does.
- Every factory takes plain defaults by prop name, the form DEV-0167 settled, set with `usePropDefaults`; a family factory passes its argument to its parts.
- A local ESLint rule, `local/props-from-factory`, in `web/eslint/rules/` with its spec file, reads the keys each factory in `src/props/` declares and fails a component whose `defineProps` writes one by hand, whether or not it also spreads the factory.
- CLAUDE.md check 1 gains: "No exception. When the factory cannot express the prop, the plan gives the factory its argument; when that is impossible, the plan asks the user before the build. An existing file that breaks the rule is debt: cite the rule, never the file." The same line joins Lessons for agent briefs.
- The factories' JSDoc, CLAUDE.md and `structure.md` (changed in `codrasil/coding`, brought back with `install.sh`) state the concept scope and each key's meaning.

The surface props (`Card`, `Toolbar` and `DrawerPanel` restating `Sheet`'s `bgColor`, `border` and `rounded`, and `CardHeader` and `CardFooter` passing `Flex` options as fallthrough attributes) joined from DEV-0179's review and moved to their own ticket on 2026-11-26, when this one passed 8 points.

The report's workflow proposals for agent-kit (the whole-ticket review testing each plan exception against the rule text, and exceptions put to the user as a question) belong to agent-kit and are outside this task.

The props on main at `020f2fa`, by what each becomes:

- `tag` (9): `containers/Block.vue`, `containers/List.vue`, `containers/ModalBody.vue`, `containers/Sheet.vue`, `containers/Toolbar.vue`, `display/SectionLabel.vue`, `display/VisuallyHidden.vue`, `shells/DrawerPanel.vue`, `planning/PlanningGroupHeader.vue`.
- `gap` (3): `containers/List.vue`, `containers/DescriptionList.vue`, `controls/ButtonGroup.vue`.
- `disabled` (10): `board/FilterPopover.vue`, `board/FilterSortMenu.vue`, `board/SortControl.vue`, `controls/ControlField.vue`, `controls/SearchInput.vue`, `controls/SelectButton.vue`, `epics/EpicsButton.vue`, `planning/PlanningToolbar.vue`, `sidebar/NavRow.vue`, `ticket/TypeGlyph.vue`.
- `hint` (2): `controls/ControlDetails.vue`, `controls/RadioOption.vue`.
- `label` from `makeControlProps` (1): `controls/RadioGroup.vue`.
- `label` to the `aria-label` attribute, with no prop (5): `controls/CloseButton.vue`, `controls/OverflowButton.vue`, `controls/ResizeHandle.vue`, `controls/SearchInput.vue`, `controls/SelectButton.vue`.
- `label` to `ariaLabel`, which a caller also writes as `aria-label` (7): `board/CountStat.vue`, `containers/DropMenu.vue`, `controls/SearchHeaderButton.vue`, `controls/SearchHeaderField.vue`, `shells/SearchHeader.vue`, `ticket/FieldChip.vue`, `ticket/TicketTypeMenu.vue`.
- `label` to `<part>AriaLabel` (2): `planning/PlanningGroupHeader.vue` (`toggleAriaLabel`), `shells/DrawerPanel.vue` (`handleAriaLabel`).
- `label` to `text` (4): `board/FilterPopover.vue`, `board/SortControl.vue`, `ticket/LabelChip.vue`, `ticket/PriorityMark.vue`.

Paths are under `web/src/components/`. `color`, `variant`, `items`, `itemTitle` and `itemValue` always come from their factories today.

### Done when

- [x] Q1 to Q3 are decided and recorded in this ticket.
- [x] `npm run lint` passes with `local/props-from-factory` on, and the rule's spec fails a component that writes `disabled` by hand and passes one that spreads the factory.
- [x] No component under `web/src` writes by hand a prop that a factory declares.
- [x] CLAUDE.md check 1 and Lessons for agent briefs include the no-exception line.
- [x] The factories' JSDoc, CLAUDE.md and `structure.md` after `install.sh` state the same scope.
- [x] The user checks the board at 1440 px and 390 px in both themes and sees no change.
- [x] `npm test`, `npm run lint:rules` and `npm run build` pass.
