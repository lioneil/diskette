# Give the Planning page's rows and Plan a sprint button complete accessible names

**Expected.** DEV-0052's spec, AC17 (added 2026-11-13 for this bug): a row's button is named by what the row shows: the type as a word, the code, the title, the column, the priority, "assigned to <full name>" or "unassigned", and "<n> points" ("1 point") when the ticket has points. The Plan a sprint button is named "Plan a sprint": its `N` key cap is hidden from screen readers, and `aria-keyshortcuts="N"` names the key.

The board card and the app bar's search button have the same defect, and the user added them to this ticket on 2026-11-13. DEV-0004's spec, AC 10 (added 2026-11-13 for this bug): a board card's link is named by what the card shows, with the type as a word, "<n> points" ("1 point") for the points and "assigned to <full name>" for the assignee where the card shows them. The app bar's search button is named "Search diskette": its key cap is hidden from screen readers, and `aria-keyshortcuts` names Ctrl+P and ⌘P.

**Where.** `web/src/components/planning/PlanningRow.vue`, the row button's grid cells `planning-row-glyph`, `planning-row-assignee` and `planning-row-points`; `web/src/components/planning/PlanningMainWindow.vue`, the `planning-main-window-plan` button in the `PageHeader` and its `Kbd`; `web/src/components/board/KanbanCard.vue`, the card's type glyph, points `Badge` and `Avatar`; `web/src/components/command/CommandPaletteTrigger.vue`, the `command-palette-trigger` button's `Kbd`.

## Code grounding

- Modify: `web/src/components/planning/PlanningRow.vue`: the type, assignee and points cells add `VisuallyHidden` text, the `Avatar` and the `Badge` get `aria-hidden="true"`, and the script adds `useAvatar` and `useFormat`.
- Modify: `web/src/components/planning/PlanningMainWindow.vue`: the Plan a sprint `Button` in the `PageHeader` gets `aria-keyshortcuts="N"`, and its `Kbd` gets `aria-hidden="true"`.
- Test: `web/tests/PlanningRow.test.js` (new): the row button's name, read from its text with `aria-hidden` subtrees skipped.
- Test: `web/tests/PlanningMainWindow.test.js` (new), when `PlanningMainWindow` mounts with its composables mocked the way `web/tests/KanbanColumn.test.js` mocks the board's. When it does not, the button is checked in Chrome's accessibility tree before and after the fix, and the report records `Reproduced` and `Re-tested` with `No practical test: <reason>`.
- Modify: `web/src/components/board/KanbanCard.vue`: the type glyph and the points add `VisuallyHidden` text, the `Badge` and the `Avatar` get `aria-hidden="true"`, the assignee adds `VisuallyHidden` text, and the script adds `useAvatar` and `cap` from `useFormat`.
- Modify: `web/src/components/command/CommandPaletteTrigger.vue`: the `Kbd` gets `aria-hidden="true"`.
- Test: `web/tests/KanbanCard.test.js` (new): the card link's name, read from its text with `aria-hidden` subtrees skipped, the same way `web/tests/PlanningRow.test.js` reads the row's.
- Test: `web/tests/CommandPaletteTrigger.test.js` (new): the button's name is "Search diskette" and its `aria-keyshortcuts` is "Control+P Meta+P".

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

A board card is a `Sheet` with `tag="router-link"`, so its link's name is computed from its content the same way, and three of its parts show a picture or a short form:

```vue
<TypeGlyph :ticket-type="ticket.type" />
<!-- an icon with no text -->
{{ ticket.code }}
<Badge v-if="ticket.points" :title="`${ticket.points} points`">{{ ticket.points }}</Badge>
<!-- text "3" -->
<Avatar v-if="ticket.assignee" :handle="ticket.assignee" />
<!-- text "JD"; the full name is only in the Avatar's title -->
```

The card's comment and document counts already follow the pattern: `web/src/components/board/CountStat.vue` hides the number with `aria-hidden="true"` and names it with `VisuallyHidden`.

The app bar's search button already has `aria-keyshortcuts="Control+P Meta+P"`, and its `Kbd` text joins its name, so it reads "Search diskette Ctrl P":

```vue
<Kbd v-if="!isPhone">{{ isMac ? '⌘ P' : 'Ctrl P' }}</Kbd>
```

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

`KanbanCard.vue`, the shape the user approved on 2026-11-13, the changed parts:

```
Sheet (tag router-link, to /board/<code>).kanban-card
  Flex (direction column, gap small)
    Flex.kanban-card-top (align center, justify space-between, gap small)
      Flex (tag span, align center, gap small)
        TypeGlyph (ticket-type)
        VisuallyHidden                                   cap(ticket.type), such as "Bug"
        ticket.code
      Badge (v-if ticket.points, aria-hidden true, title pointsLabel)   ticket.points
      VisuallyHidden (v-if ticket.points)                pointsLabel, such as "3 points"
    ... title, labels, priority, sprint and counts unchanged ...
      Avatar (v-if ticket.assignee, handle, aria-hidden true)
      VisuallyHidden (v-if ticket.assignee)              `assigned to ${name}`
```

- `name` comes from `useAvatar(() => props.ticket.assignee)`; `pointsLabel` is `count(ticket.points, 'point')` with the `count` the card already takes from `useFormat()`, and `cap` comes from the same call.
- `VisuallyHidden` is absolutely positioned, so it takes no place in the `space-between` rows.
- An unassigned card shows no avatar, and its name says nothing about the assignee.

`CommandPaletteTrigger.vue`, the shape the user approved on 2026-11-13:

```
Button (unstyled, aria-haspopup dialog, aria-keyshortcuts "Control+P Meta+P").command-palette-trigger
  Sheet ...
    Flex.command-palette-trigger-content
      Flex.command-palette-trigger-label
        IconSearch
        Block                                            "Search diskette"
      Kbd (v-if !isPhone, aria-hidden true)              "⌘ P" or "Ctrl P"
```

## Verification

- [x] Failing test first: `cd web && npx vitest run tests/PlanningRow.test.js` before the fix fails at the name assertion; the report records `Failure seen: <test>: <assertion line>`. The cases: a `bug` assigned to a team member named "Ana Maria Reyes" with 3 points names "Bug", "assigned to Ana Maria Reyes" and "3 points" and has no "AM"; an unassigned `feature` with 1 point names "Feature", "unassigned" and "1 point" and has no "1 points"; a `task` with no points, assigned to `ghost`, a handle the team does not have, names "assigned to ghost" and has no points text.
- [x] Plan a sprint: `cd web && npx vitest run tests/PlanningMainWindow.test.js` shows the button's name is "Plan a sprint" and its `aria-keyshortcuts` is "N", failing before the fix; or, when the page cannot be mounted, `Reproduced` and `Re-tested` from Chrome's accessibility tree.
- [x] Board card, failing test first: `cd web && npx vitest run tests/KanbanCard.test.js` before the fix fails at the name assertion. The cases: a `bug` assigned to "Ana Maria Reyes" with 3 points names "Bug", "3 points" and "assigned to Ana Maria Reyes" and has no "AM"; an unassigned `epic` with 1 point names "Epic" and "1 point", has no "1 points" and nothing about an assignee; a `task` with no points assigned to `ghost` names "assigned to ghost" and has no points text.
- [x] Search button, failing test first: `cd web && npx vitest run tests/CommandPaletteTrigger.test.js` before the fix fails because the name is "Search diskette Ctrl P"; after it, the name is "Search diskette" and `aria-keyshortcuts` is "Control+P Meta+P".
- [x] Regression tests pass: `cd web && npx vitest run tests/PlanningRow.test.js tests/PlanningMainWindow.test.js tests/KanbanCard.test.js tests/CommandPaletteTrigger.test.js` passes after the fix.
- [x] Happy path still works: `cd web && npm test`, `npm run lint` and `npm run build` pass.
- [x] Repro, at the user's Review, in Chrome, on a scratch copy of this repo's tickets (the user verified it on 2026-11-13):

  *Rehearsed 2026-11-13: driven once, 1 step corrected (step 3's printed URL, taken from the run's output); steps 1 to 3 and 9 ran as written, and the tickets, sprint, team name and column steps 4 to 7 name were checked against the served API.*
  *Needs you: steps 4 to 8 (Chrome's Accessibility pane and the device toolbar).*

  1. Build the board and the binary: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette-a11y-bin ./cmd/diskette`.
  2. Make the scratch project: `rm -rf /tmp/diskette-a11y && mkdir /tmp/diskette-a11y && cp -r /storage/development/lioneil/diskette/.diskette /storage/development/lioneil/diskette/docs /tmp/diskette-a11y/ && rm -f /tmp/diskette-a11y/.diskette/lock /tmp/diskette-a11y/.diskette/state.sqlite*`.
  3. Serve it in the foreground: `cd /tmp/diskette-a11y && /tmp/diskette-a11y-bin serve --port 7759`. It prints `serving Diskette at http://localhost:7759`.
  4. Open http://localhost:7759/planning in Chrome, open DevTools, pick Elements and its Accessibility pane, and select DEV-0114's row in SPRINT-0004. Its Name reads "Feature DEV-0114 Show an epic's tickets and progress in its ticket drawer Backlog Medium priority assigned to John Lioneil Dionisio 5 points".
  5. Select DEV-0076's row in SPRINT-0004. Its Name reads "Bug DEV-0076 Keep the picked column isolated when returning to the board from the Planning page Backlog Low priority unassigned 1 point". Hover its points badge: the tooltip reads "1 point".
  6. Select the Plan a sprint button. Its Name reads "Plan a sprint", and its Keyboard shortcuts row reads "N".
  7. Open http://localhost:7759/board and select DEV-0114's card. Its Name starts "Feature DEV-0114 5 points Show an epic's tickets and progress in its ticket drawer" and ends "assigned to John Lioneil Dionisio". Select the app bar's search button: its Name reads "Search diskette".
  8. With DevTools' device toolbar at 1440 px and at 390 px, the Planning rows, the board cards and both buttons look as they did before.
  9. Stop the server with Ctrl+C, then `rm -rf /tmp/diskette-a11y /tmp/diskette-a11y-bin`.

Evidence, 2026-11-13:

- Failure seen: PlanningRow.test.js, names an unassigned ticket and a single point: expected 'T-1 A title Todo high priority 1' to contain 'Feature'.
- Failure seen: PlanningMainWindow.test.js, is named Plan a sprint and names its key: expected 'Plan a sprint N' to be 'Plan a sprint'.
- Failure seen: KanbanCard.test.js, names the type, the points and the assignee in full: expect(name).toContain('Bug'), received "T-1 3 A title high AM".
- Failure seen: CommandPaletteTrigger.test.js, is named Search diskette and names its shortcuts: expected 'Search diskette Ctrl P' to be 'Search diskette'.
- After the review's fixes the names are asserted whole with `toBe`; with the points `Badge`'s `aria-hidden` removed, PlanningRow.test.js and KanbanCard.test.js fail on "... 3 3 points".
- Fresh run at d2e96b6: `npm test` 129 files, 1110 tests passed; `npm run lint` exit 0; `npm run build` exit 0 (124 KB gzipped); `go build ./cmd/diskette` exit 0.
