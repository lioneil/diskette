# Give the Planning page's rows and Plan a sprint button complete accessible names

**Expected.** DEV-0052's spec, AC17 (added 2026-11-13 for this bug): a row's button is named by what the row shows: the type as a word, the code, the title, the column, the priority, "assigned to <full name>" or "unassigned", and "<n> points" ("1 point") when the ticket has points. The Plan a sprint button is named "Plan a sprint": its `N` key cap is hidden from screen readers, and `aria-keyshortcuts="N"` names the key.

**Where.** `web/src/components/planning/PlanningRow.vue`, the row button's grid cells `planning-row-glyph`, `planning-row-assignee` and `planning-row-points`; `web/src/components/planning/PlanningMainWindow.vue`, the `planning-main-window-plan` button in the `PageHeader` and its `Kbd`.

## Code grounding

- Modify: `web/src/components/planning/PlanningRow.vue`: the type, assignee and points cells add `VisuallyHidden` text, the `Avatar` and the `Badge` get `aria-hidden="true"`, and the script adds `useAvatar` and `useFormat`.
- Modify: `web/src/components/planning/PlanningMainWindow.vue`: the Plan a sprint `Button` in the `PageHeader` gets `aria-keyshortcuts="N"`, and its `Kbd` gets `aria-hidden="true"`.
- Test: `web/tests/PlanningRow.test.js` (new): the row button's name, read from its text with `aria-hidden` subtrees skipped.
- Test: `web/tests/PlanningMainWindow.test.js` (new), when `PlanningMainWindow` mounts with its composables mocked the way `web/tests/KanbanColumn.test.js` mocks the board's. When it does not, the button is checked in Chrome's accessibility tree before and after the fix, and the report records `Reproduced` and `Re-tested` with `No practical test: <reason>`.

## Root cause

A row is one `Button` whose accessible name is computed from its content. Three of its cells show a picture or a short form, and the full words are nowhere in the button's text:

```vue
<TypeGlyph class="planning-row-glyph" :ticket-type="ticket.type" />
<!-- an icon with no text -->

<Flex tag="span" inline gap="none" class="planning-row-assignee">
  <Avatar v-if="ticket.assignee" :handle="ticket.assignee" />
  <!-- text "JD"; the full name is only in the Avatar's title -->
  <Avatar v-else nobody />
  <!-- an icon with no text -->
</Flex>

<Badge v-if="ticket.points" class="planning-row-points" :title="`${ticket.points} points`">{{ ticket.points }}</Badge>
<!-- text "3" -->
```

A `title` on a descendant never joins the button's name. The priority cell beside them already uses the pattern the fix follows: `<PriorityMark :level="ticket.priority" />` with `<VisuallyHidden>{{ ticket.priority }} priority</VisuallyHidden>`.

`Kbd` renders a plain `span` (`web/src/components/display/Kbd.vue`), so its text joins the name of the button it is in:

```vue
<Button v-if="canWrite" class="planning-main-window-plan" color="primary" variant="solid" @click="planSprint()">
  <IconPlus size="default" />
  Plan a sprint
  <Kbd v-if="!isPhone" inverse class="planning-main-window-key">N</Kbd>
</Button>
```

`web/src/components/document/DocSection.vue`, in its `doc-section-toggle` button, already does what the fix does: the `Kbd` has `aria-hidden="true"` and the button has `aria-keyshortcuts`.

## Fix

The shape the user approved on 2026-11-13. `PlanningRow.vue`, the changed cells of the row button's grid:

```
Grid.planning-row-grid
  Flex (tag span, inline, gap none).planning-row-glyph        the class moves here from TypeGlyph
    TypeGlyph (ticket-type)
    VisuallyHidden                                            cap(ticket.type), such as "Bug"
  ... code, title, status and priority unchanged ...
  Flex (tag span, inline, gap none).planning-row-assignee
    Avatar (handle, aria-hidden true)  or  Avatar (nobody, aria-hidden true)
    VisuallyHidden                                            `assigned to ${name}` or "unassigned"
  Flex (v-if ticket.points, tag span, inline, gap none).planning-row-points   the class moves here from Badge
    Badge (aria-hidden true, title pointsLabel)               ticket.points
    VisuallyHidden                                            pointsLabel
```

- `name` comes from `useAvatar(() => props.ticket.assignee)` in `web/src/composables/useAvatar.js`: the team member's full name, or the handle when the team has no such member.
- `cap` and `count` come from `useFormat()` in `web/src/composables/useFormat.js`. `pointsLabel` is `count(ticket.points, 'point')`, so a 1-point ticket reads "1 point" in the name and in the tooltip.
- No class is added. The `.planning-row-glyph` and `.planning-row-points` rules (`grid-area`, and `justify-self: end` for the points) apply to the wrappers as they are.

`PlanningMainWindow.vue`, the Plan a sprint button in the `PageHeader`:

```
Button.planning-main-window-plan (color primary, variant solid, aria-keyshortcuts "N")
  IconPlus
  "Plan a sprint"
  Kbd.planning-main-window-key (v-if !isPhone, inverse, aria-hidden true)   "N"
```

The empty state's Plan a sprint button has no `Kbd` and stays as it is.

## Verification

- [ ] Failing test first: `cd web && npx vitest run tests/PlanningRow.test.js` before the fix fails at the name assertion; the report records `Failure seen: <test>: <assertion line>`. The cases: a `bug` assigned to a team member named "Ana Maria Reyes" with 3 points names "Bug", "assigned to Ana Maria Reyes" and "3 points" and has no "AM"; an unassigned `feature` with 1 point names "Feature", "unassigned" and "1 point" and has no "1 points"; a `task` with no points, assigned to `ghost`, a handle the team does not have, names "assigned to ghost" and has no points text.
- [ ] Plan a sprint: `cd web && npx vitest run tests/PlanningMainWindow.test.js` shows the button's name is "Plan a sprint" and its `aria-keyshortcuts` is "N", failing before the fix; or, when the page cannot be mounted, `Reproduced` and `Re-tested` from Chrome's accessibility tree.
- [ ] Regression test passes: `cd web && npx vitest run tests/PlanningRow.test.js` passes after the fix.
- [ ] Happy path still works: `cd web && npm test`, `npm run lint` and `npm run build` pass.
- [ ] Repro, at the user's Review: build with `cd web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`, copy a project with SPRINT-0003 planned to a scratch folder, run `/tmp/diskette serve --port 7759` there and open http://localhost:7759/planning. In Chrome DevTools' accessibility tree, a SPRINT-0003 row's name reads its type, code, title, column, priority, "assigned to <full name>" and "<n> points", an unassigned row's reads "unassigned", and Plan a sprint's reads "Plan a sprint" with the shortcut N. At 1440 px and 390 px the rows and the button look as they did before. Stop the server with Ctrl+C.
