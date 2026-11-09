---
title: Give every component the full type and variant sets, and rename the props that differ
type: task
priority: Medium
reporter: lioneil
labels: [web, style-guide, components]
points: 8
parent: DEV-0094
created: 2026-11-08T20:32:30+08:00
updated: 2026-11-10T01:31:21+08:00
sprint: SPRINT-0004
rank: 86528
resolved: 2026-11-10T01:31:21+08:00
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

### Outcome

Each component was shaped with a mockup that kept today's look, compared against today in both themes, approved, built, and checked by the user in a review build before its commit.

- **Converted to the shared sets**, each passing only its own `default` through the factories: Button (`ghost`), Sheet (`solid`), Banner (`info`, `soft`), Toolbar (`solid`), Badge (`soft`), InfoNote (`ghost`), FieldChip (`outline`), ControlField with TextArea and SearchInput (`outline`) and Chip (`soft`). ProgressBar takes only `type`, with `primary` as its default so an untyped bar stays the accent.
- **Cut from Sheet:** Banner, Toolbar, InfoNote and Chip pass `type` and `variant` to Sheet and write rules only for what they draw differently. ControlField passes its `type` to Sheet with `variant="plain"`, because a field's fill, focus and disabled looks are its own.
- **Values outside the set:** Button's `plain` (no button classes) became the `unstyled` boolean, and `depressed` became a boolean prop that the Settings theme toggle passes; `link` and `overlay` had no callers and went. FieldChip's `dashed` became a boolean prop, and the Labels chip moved from `plain` to `ghost`, which is the look it had.
- **Renamed:** TextField `type` to `inputType`, ControlSelection `type` to `kind` (with `useSelection`'s option), TypeGlyph `type` to `ticketType`.
- **`color` props:** Sheet keeps `color` for the neutral fill of a `default` solid sheet (`surface`, `surface-2`, `bg`, `sidebar`, `primary-soft`); `secondary-soft` and `transparent` lost their last users and went. `primary-soft` stays because it is opaque, where the shared primary tint is translucent, and the avatar disc and the palette's mode glyph need an opaque fill. Toolbar keeps `color` for the same neutral fill. Chip's label palette became `type` and `variant`, and `useLabels` gives each label a type in the old hash order, so every label keeps its color family. Divider keeps `color` (`default | strong`) because it picks a border token. StatusDot keeps `color` because it holds a column's own color as any CSS color.
- **Status colors with no `type` prop:** LiveStatus, ReadOnlyBadge and the agent Avatar read `--type-label` and `--type` from the type their Sheet sets, and Toaster sets `data-type` from each toast's kind on its row. Their colors stay decided by their state, so none takes a prop.
- **Status tokens kept on purpose**, each a fixed meaning with no caller choice: the required asterisk in ControlLabel, ControlErrorMessages, the danger item in DropMenu, the copied check in CopyButton, the late marks in SprintChip and SprintProgress, the error art in PlanningMainWindow, ControlField's invalid border, PriorityMark's priority scale and TypeGlyph's ticket type colors.
- **Deliberate trade-offs, approved with the mockups:** FieldChip's `outline` hover and open states stay neutral for every type, as the error chip's were; ControlField's `outline` keeps the `--bg` well and SearchInput's the surface; the default type keeps the accent focus on fields. A primary solid Button hovers with the shared brightness filter, a little subtler than the old `--accent-hover` in the dark theme; the user chose to keep it.
- **Visible changes the user approved:** colored `soft` Badges and every label Chip take the shared tint and the 70% label mix, and the `editor` label chip fills with the primary tint; the board-load error Banner's Retry is an error ghost Button; the Banner caret is 1px higher; and, asked for during the ticket, the command palette's "Type > to run a command" hint is an info Banner above the palette's footer.
- **Guard:** `web/tests/typeAndVariantSet.test.js` loads every component by glob and fails when a declared `type` or `variant` accepts other values than the shared set, and when a one-look component declares a `variant`. Breaking Badge's `variant` list and adding `danger` to InfoNote's `type` each failed it.
- **Guide:** `codrasil/coding` PR #10 adds piece 5 (a component cut from another passes both props through) and piece 6 (a component with one look takes only `type`), installed here.
- **Final review:** one Opus review of the whole branch found that Sheet's new `default` rule outweighed consumer classes, which greyed human avatar initials and hid loading skeletons; the rule now uses `:where()`. It also restored the theme toggle's look, the error border on a disabled invalid field, the one-look check and copies of the factories' nested options.
- Filed during the ticket: DEV-0150, the priority column of `diskette list`.
