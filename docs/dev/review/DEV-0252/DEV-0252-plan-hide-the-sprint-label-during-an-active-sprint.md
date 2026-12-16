# Hide the sprint label during an active sprint

**Goal:** a board card leaves out its sprint label while a sprint is active, since the board then lists only that sprint's tickets.

**Architecture:** `KanbanCard.vue` reads the board's sprint scope from `useBoardSprint`, which is the active sprint while sprints are on and null otherwise, and shows the label only when the scope is null. The scope follows the shared sprints, so a sprint that starts or completes hides or shows the labels with no reload.

**Tech stack:** Vue 3, Vitest with happy-dom.

## Global constraints

- No new component, class or prop; the label keeps its markup and its `kanban-card-sprint` class.
- With no active sprint, the label shows exactly as today; with sprints off, it stays hidden as today.

## Code grounding

- Modify: `web/src/components/board/KanbanCard.vue`: the `v-if` of the `Flex` with `class="kanban-card-sprint"` gains `&& !sprint`, with `const { sprint } = useBoardSprint();` in the script.
  - Reuse: `useBoardSprint` in `web/src/composables/useBoardSprint.js` (`sprint`, the computed scope that `isInScope` uses to filter the board). No new composable.
  - Tier and composition: unchanged.
  - Classes: none added.
  - Events and docs: none; the file comment that lists what the card shows gains "the sprint while no sprint is active".
  - Shared defaults: none.
  - Tests: none added. The frontend Testing effort adds a test only for tricky UI, and one more condition on a label is not. The two cases in `describe('KanbanCard sprint code')` of `web/tests/KanbanCard.test.js` (sprints on with no active sprint, sprints off) still pass unchanged.
  - Layers: web only. The server, API, CLI and MCP do not change: `GET /api/v1/sprints` already gives each sprint's `state`, which `useSprints` reads.

## Phase 1: Hide the label

### Task 1: The card reads the sprint scope

**Kind:** peripheral (one condition in a template)
**Breaking cases:** a sprint that completes while the board is open must bring the labels back with no reload (shared state changed elsewhere, targets a value read once at mount); a ticket in a planned sprint, with no active sprint, must keep its label (targets hiding on any sprint). Both are User Testing Guide steps.

**Files:**

- Modify: `web/src/components/board/KanbanCard.vue`

**Interfaces:**

- Consumes: `useBoardSprint(): { sprint: ComputedRef<Sprint | null>, isInScope: (ticket) => boolean }`, where `sprint` is the active sprint while sprints are on and null otherwise.

- [x] **Step 1: Implement** the `v-if` change and the file comment in `KanbanCard.vue`.
- [x] **Step 2: Run the card tests.** *23 passed (KanbanCard and KanbanColumn).*

  ```
  npm --prefix /storage/development/lioneil/diskette/web test -- KanbanCard KanbanColumn
  ```

- [x] **Step 3: Commit.** `feat(web): hide the sprint label on cards while a sprint is active`

### Testing

- [x] **Unit** · N/A: no new test (Testing effort). The existing cases in `web/tests/KanbanCard.test.js` for the label with sprints on and off pass.
- [x] **Feature** · N/A: no feature test for the web board (Playwright is not used); the User Testing Guide covers the browser.
- [x] **Verification** · Acceptance Criteria 1 to 4: tick when the unit cases pass and the Manual holds. *Card tests 23 passed; the guide's rehearsal drove the Manual's states in headless Chrome: planned sprint shows `SPRINT-0001`, started sprint shows no label live, completed sprint shows `SPRINT-0002` live (`docs/sdd/DEV-0252-utg-rehearsal.md`). Criterion 3 (sprints off) is the existing case in `KanbanCard.test.js`.*

##### Manual *(covers criteria 1 to 4)*

1. Build the branch: `make -C /storage/development/lioneil/diskette build`.
2. Make a scratch project in `/tmp/sprint-label` with `diskette init --key SL --name Sprints`, turn sprints on with `diskette sprint on`, and file two tickets, `diskette new "One"` and `diskette new "Two"`.
3. Plan two sprints and put both tickets in the first: `diskette sprint new "Week one"`, `diskette sprint add SPRINT-0001 SL-0001 SL-0002`, then `diskette sprint new "Week two"`.
4. Serve it with `diskette serve --port 7797` and open `http://localhost:7797` in a headless browser. Expect both cards to show `SPRINT-0001` (a planned sprint, none active).
5. Start the sprint from another terminal: `diskette sprint start SPRINT-0001`. Expect, within the board's live update, both cards without the label.
6. Complete it: `diskette sprint complete SPRINT-0001`. Expect both open tickets in `SPRINT-0002` and their cards showing `SPRINT-0002`.
7. Cleanup: stop the server and `rm -rf /tmp/sprint-label`.

## User Testing Guide

*Rehearsed 2026-12-16: driven once in headless Chrome on a copy of the scratch board, 2 steps corrected (step 3's expectation, step 6's number); step 5 was left for you.*
*Needs you: steps 2 to 6 in your browser, step 5 above all (hover, focus, menu, dark theme, 390 px).*

### Setup

1. The branch binary is built at `/storage/development/lioneil/diskette/diskette`, and the scratch project `/tmp/sprint-label` (key `SL`, sprints on) has the tickets `SL-0001` and `SL-0002` in the planned sprint `SPRINT-0001`, and a second planned sprint `SPRINT-0002` with no tickets (done). To build the binary again, run this in `/storage/development/lioneil/diskette`:

   ```bash
   make build
   ```

### Walkthrough *(covers criteria 1 to 4)*

1. Serve the scratch board. In `/tmp/sprint-label`, run:

   ```bash
   /storage/development/lioneil/diskette/diskette serve --port 7797
   ```

2. Open `http://localhost:7797` in your browser. Expect both cards to show `SPRINT-0001`, since the sprint is planned and none is active. Needs you.
3. Start the sprint. In another terminal, in `/tmp/sprint-label`, run:

   ```bash
   /storage/development/lioneil/diskette/diskette sprint start SPRINT-0001
   ```

   Expect both cards to drop the label, with no reload.
4. Open a card and expect the drawer still to show the sprint. Close it.
5. Check the card's other states with the label gone: hover a card, Tab to one and expect the focus ring, and press Shift+F10 on it to open its menu; then switch to the dark theme in Settings; then narrow the window to 390 px. Expect each card's priority and counts on one row, with no gap where the label was and no sideways scroll. Needs you.
6. Complete the sprint. In the same terminal, run:

   ```bash
   /storage/development/lioneil/diskette/diskette sprint complete SPRINT-0001
   ```

   The two open tickets move to the planned `SPRINT-0002`, and no sprint is active. Expect both cards back with the label `SPRINT-0002`, with no reload.

### Cleanup

1. Stop the server with Ctrl+C.
2. Remove the scratch project:

   ```bash
   rm -rf /tmp/sprint-label
   ```
