---
title: Give every component the full type and variant sets, and rename the props that differ
type: task
priority: Medium
reporter: lioneil
labels: [web, style-guide, components]
points: 8
parent: DEV-0094
created: 2026-11-08T20:32:30+08:00
updated: 2026-11-08T22:45:02+08:00
sprint: SPRINT-0004
rank: 17920
---

DEV-0118 gave the components one `type` and `variant` vocabulary from `makeTypeProps` and `makeVariantProps`: `type` is the color (`primary`, `info`, `success`, `warning`, `error`, none for neutral) and `variant` is the treatment (`solid`, `soft`, `outline`, `ghost`, `plain`). Most components still accept a narrowed list or add values of their own, so a value that works on one component fails on the next. This ticket makes the two props mean the same on every component: each one that takes `type` or `variant` accepts and draws every value, and a prop whose values differ significantly from the shared set takes another name.

### Scope

- Narrowed `type` lists, widened to the full set and drawn for each value: `Banner.vue` (`type`, `info | success | warning | error`, default `info`), `InfoNote.vue` (`type`, `info | warning`), `ProgressBar.vue` (`type`, `success | warning | error`), `FieldChip.vue` (`type`, `error` only).
- Narrowed `variant` lists, widened to the full set: `Badge.vue` (`soft | outline`), `InfoNote.vue` (`ghost` only), `Banner.vue`, `Sheet.vue` and `Toolbar.vue` (`soft | solid | outline | ghost`, no `plain`), `FieldChip.vue` (`outline | plain`), and the fields `ControlField.vue`, `TextArea.vue` and `SearchInput.vue` (`outline | plain`). Where a value has no sensible drawing on a component, the shapes say so and that component's prop gets another name.
- Values outside the shared set, moved to their own prop: `Button.vue` `variant` values `depressed`, `link` and `overlay`; `FieldChip.vue` `variant` value `dashed`. Their callers follow.
- Props named `type` that mean something else, kept or renamed in the shapes: `TextField.vue` `type` (the HTML input type), `ControlSelection.vue` `type` (`checkbox | radio`), `TypeGlyph.vue` `type` (the ticket type).
- Props named `color` that overlap with `type`: `Sheet.vue` `color` (`surface | surface-2 | bg | primary | secondary | transparent | sidebar`, where `primary` duplicates `type="primary"`), `Toolbar.vue` `color` (`surface | surface-2 | bg | sidebar`), `Chip.vue` `color` (the label palette `secondary | editor | bug | models | ux | infra`), `Divider.vue` `color` (`default | strong`), `StatusDot.vue` `color` (a free string). The shapes decide which become `type`, and which keep or take a name that is clearly a different concept, for example a surface or a palette.
- Components that paint a status color with no `type` prop (the 14% tint pieces from DEV-0118: `Chip`, `LiveStatus`, `ReadOnlyBadge`, the warning `Avatar`, and any found by a sweep of `components/` for `--*-tint` and the status color tokens): each takes `type` from `makeTypeProps`, or the shapes record why it should not.
- A guard that keeps the sets whole: a unit test or a `local/` lint rule that fails when a component declares `type` or `variant` with values other than the shared set.
- The `codrasil/coding` section "`type` and `variant` mean the same on every component" (`vue/components.md`) states the rule: every component that takes them accepts every value, and a value outside the set is a different prop.
- Shapes for every component change, and a before and after for every visible change, for the user's approval before code.

**Done when:** every component that declares `type` or `variant` accepts exactly the shared values and draws each of them, a prop named `type` or `variant` with other values is renamed or kept with its reason recorded in the shapes, the guard fails on a narrowed or extended list, the callers and the guide follow, and lint, tests and the build pass.
