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
- [x] **Step 2: Run the card tests.** *24 passed (KanbanCard and KanbanColumn).*

  ```
  npm --prefix /storage/development/lioneil/diskette/web test -- KanbanCard KanbanColumn
  ```

- [x] **Step 3: Commit.** `feat(web): hide the sprint label on cards while a sprint is active`

### Testing

- [x] **Unit** · N/A: no new test (Testing effort). The existing cases in `web/tests/KanbanCard.test.js` for the label with sprints on and off pass.
- [ ] **Feature** · N/A: no feature test for the web board (Playwright is not used); the User Testing Guide covers the browser.
- [ ] **Verification** · Acceptance Criteria 1 to 4: tick when the unit cases pass and the Manual holds.

##### Manual *(covers criteria 1 to 4)*

1. Build the branch: `make -C /storage/development/lioneil/diskette build`.
2. Make a scratch project in `/tmp/sprint-label` with `diskette init --key SL --name Sprints`, and file two tickets, `diskette new "One"` and `diskette new "Two"`.
3. Plan a sprint and put both tickets in it: `diskette sprint new "Week one"`, then `diskette edit SL-0001 --sprint SPRINT-0001` and the same for `SL-0002`.
4. Serve it with `diskette serve --port 7797` and open `http://localhost:7797` in a headless browser. Expect both cards to show `SPRINT-0001` (a planned sprint, none active).
5. Start the sprint from another terminal: `diskette sprint start SPRINT-0001`. Expect, within the board's live update, both cards without the label.
6. Complete it: `diskette sprint complete SPRINT-0001`. Expect the labels back on any card still listed.
7. Cleanup: stop the server and `rm -rf /tmp/sprint-label`.

## User Testing Guide

*Needs you: step 2 (your browser).*

### Setup

1. The branch binary is built at `/storage/development/lioneil/diskette/diskette`, and the scratch project `/tmp/sprint-label` (key `SL`) has the tickets `SL-0001` and `SL-0002` in the planned sprint `SPRINT-0001` (done). To build the binary again, run this in `/storage/development/lioneil/diskette`:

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

   Expect the board to scope to `SPRINT-0001` and both cards to drop the label, with no reload.
4. Open a card and expect the drawer still to show the sprint.
5. Complete the sprint. In the same terminal, run:

   ```bash
   /storage/development/lioneil/diskette/diskette sprint complete SPRINT-0001
   ```

   Expect the labels back on the cards that stay on the board.

### Cleanup

1. Stop the server with Ctrl+C.
2. Remove the scratch project:

   ```bash
   rm -rf /tmp/sprint-label
   ```
