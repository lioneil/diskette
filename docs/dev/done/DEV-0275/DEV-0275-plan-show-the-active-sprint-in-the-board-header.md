# Show the active sprint in the Board header

**Goal:** the Board header shows the active sprint's code in a chip that opens the sprint's details.

**Architecture:** `SprintChip` already opens the details, as a popover or a phone's bottom sheet. Its new `showCode` prop draws a pill with the timer icon and the sprint's code, and `BoardToolbar` draws it between the title and the count while a sprint scopes the board.

## Code grounding

- Modify: `web/src/components/shells/SprintChip.vue`: the `showCode` prop, and the button's look when it is set.
  - Props: `showCode` is its own key. The code comes from the `active` sprint the component already has.
  - Reuse: `useSprintChip` for the state, focus, Escape and placement. `Button` with `variant="solid"`, `rounded="pill"` and `size="x-small"` draws the chip, with that variant's hover, text size and padding. `Badge` is a `span` and cannot be pressed.
  - Classes: `sprint-chip-code`, new in `web/src`.
  - Shared defaults: `web/src/layouts/default.vue` passes no `showCode` and keeps the icon.
- Modify: `web/src/composables/useSprintChip.js`: focus moves to the app bar's button when a focused chip leaves the page, as after Open Planning, and crossing 760 px closes the details.
- Modify: `web/src/components/board/BoardToolbar.vue`: the chip after `PageHeaderTitle`.
  - Tier and composition: a `Flex` with `gap="none"` holds the chip and its space from the title, because `SprintChip` has two roots and takes no class.
  - Classes: `board-toolbar-sprint`, new in `web/src`.
  - Reuse: `sprint` of `useBoardSprint`, which is null while the settings load, while sprints are off and while none is active.
- Modify: `web/src/components/shells/SprintDetails.vue`: a long name wraps in place of the ellipsis, now that the header leaves the name out.
- Modify: `docs/wiki/guide/sprints.md`: the sentence on what the Board shows during a sprint.
- Modify: `docs/assets/img/screenshots/`: the README's Board screenshots, retaken after the user approves the header.
- Tests: none added. The popover and the sheet are covered by `web/tests/SprintChip.test.js`, and the rest is markup.
- Layers: only the web board changes. `diskette sprint show current` and the MCP tool `sprint_current` already name the sprint.

## Phase 1: The chip

### Task 1: The chip in the header

**Kind:** peripheral
**Breaking cases:** a filter that changes the count does not close or move the details (walkthrough step 5); a board with sprints off shows no chip (Manual step 3)

- [x] **Step 1:** Add `showCode` to `SprintChip.vue`.
- [x] **Step 2:** Draw the chip in `BoardToolbar.vue`.
- [x] **Step 3:** Update the Sprints page.

### Testing

- [x] **Unit** · N/A: no test added, as Code grounding says.
- [x] **Feature** · N/A: the walkthrough covers it.
- [x] **Verification** · Acceptance Criteria 1 to 7.

##### Manual

1. Open the Board at 1440 px, 1100 px and 390 px, in the four themes, and compare the header with mockup A1.
2. Press the chip with the mouse, Enter and Space. Expect the details each time, and Escape to return focus to the chip.
3. In a scratch project with sprints off, and in one with no active sprint, expect the title and the count only.

## User Testing Guide

*Rehearsed 2026-12-25: driven once, 0 steps corrected. Step 8 was added after a review fix and driven by itself.*

*Needs you: nothing.*

### Setup

1. A copy of this repository's tickets is served on the branch's build at http://localhost:7790. Changes there do not reach the repository.

### Walkthrough

1. Open http://localhost:7790. Expect "Board", a chip with the timer icon and SPRINT-0011, and the ticket count.
2. Hover over the chip. Expect the sprint's name, points and days left.
3. Select the chip. Expect the sprint details under it, with the sprint's whole name.
4. Press Escape. Expect the details to close and the focus ring on the chip.
5. Choose a value in the Type menu. Expect the count to read "N of M tickets" and the chip to stay as it is.
6. Select Clear.
7. Select the timer button in the app bar. Expect the same details there, and press Escape.
8. Select the chip, then Open Planning. Expect the Planning page, with focus on the timer button.

### Cleanup

1. Nothing to undo.
