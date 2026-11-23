# Show shortcuts in the sidebar rows' tooltips

**Goal:** the sidebar's Board, Planning and Tickets rows show a tooltip naming the page and its G sequence.

**Architecture:** a `title` attribute on each of the three `NavRow`s in `Sidebar.vue`, which `NavRow` passes to the row element, in the "Label (key)" form the board's other tooltips use. No new component, prop or composable.

**Tech stack:** Vue 3, Vitest with happy-dom.

## Global constraints

- The work is made on DEV-0086's branch `feature/DEV-0086-tickets-page`, after the Tickets row and G then T are committed there.
- Commits are Conventional Commits subjects only, with no trailer, no AI attribution and no ticket code in a commit that changes source.
- No em dash or en dash in source or copy.

## Code grounding

- Modify: `web/src/components/sidebar/Sidebar.vue`: the three `NavRow`s in the "Views" `nav` take `title="Board (G then B)"`, `title="Planning (G then P)"` and `title="Tickets (G then T)"`.
  - Props: none added. `NavRow` declares no `title` prop, so the attribute falls through to its root, as its doc comment says ("Attributes such as `title` and listeners such as `click` go to the row") and as the Coming Soon rows pass `:title="l.hint"`.
  - Reuse: the "Label (key)" tooltip of `web/src/components/sidebar/SidebarToggle.vue` ("Toggle sidebar ([)") and `web/src/components/shortcuts/ShortcutsTrigger.vue` ("Keyboard shortcuts (?)"); the sequences as `useShortcutTable.js` names them ("G then B", "G then P", "G then T").
  - Tier and composition: unchanged.
  - Classes: none.
  - Tests: `web/tests/Sidebar.test.js`, peripheral.
  - Layers: web only; the server, API, CLI and MCP have no sidebar.
- Test: `web/tests/Sidebar.test.js`: each row's title names its shortcut.

## Phase 1: The tooltips

### Task 1: Titles on the sidebar rows

**Kind:** peripheral (three static attributes)
**Breaking cases:** the Coming Soon rows must keep their hints ("Comes with sprint planning"), with no shortcut added (a shared row change, targets a title added to every `NavRow`).

**Files:**

- Modify: `web/src/components/sidebar/Sidebar.vue`
- Test: `web/tests/Sidebar.test.js`

- [x] **Step 1: Write the test** `names each view's shortcut in its row's title`: the rows linking `/board`, `/planning` and `/tickets` have the titles "Board (G then B)", "Planning (G then P)" and "Tickets (G then T)", and the Reports row keeps "Comes with sprint planning".
- [x] **Step 2: Run it, watch it fail.** From `web/`:

  ```
  npx vitest run tests/Sidebar.test.js
  ```

  The new test fails on the Board row's title.
- [x] **Step 3: Implement** the three `title` attributes in `Sidebar.vue`.
- [x] **Step 4: Run it, watch it pass.** The same command, then `npm run lint`.
- [x] **Step 5: Commit.** `feat(web): name each sidebar view's shortcut in its tooltip`

### Testing

- [x] **Unit** · `web/tests/Sidebar.test.js`: `names each view's shortcut in its row's title`.
- [x] **Feature** · N/A: no server change.
- [x] **Verification** · the ticket's Keyboard shortcut item: the three titles read as written, and the Coming Soon hints are unchanged. Pass 2026-11-23 at 9c90453: in Chromium the rows read "Board (G then B)", "Planning (G then P)" and "Tickets (G then T)", and Reports keeps "Comes with sprint planning".

##### Manual

N/A: the User Testing Guide's walkthrough is the check.

## User Testing Guide

*Rehearsed 2026-11-23: driven once, 0 steps corrected and re-driven.*
*Needs you: nothing.*

### Setup

1. Done already: `/tmp/diskette` holds this branch, and `/tmp/sidebar-titles-try` holds a copy of this repository's tickets. To redo it, from `/storage/development/lioneil/diskette`:

   ```
   cd web
   npm run build
   cd ..
   go build -o /tmp/diskette ./cmd/diskette
   rm -rf /tmp/sidebar-titles-try
   mkdir /tmp/sidebar-titles-try
   cp -a .diskette docs /tmp/sidebar-titles-try/
   ```

2. In a terminal, serve the copy in the foreground; leave it running and stop it with Ctrl+C at the end:

   ```
   cd /tmp/sidebar-titles-try
   /tmp/diskette serve --port 7766
   ```

### Walkthrough

1. Open `http://127.0.0.1:7766/board` at 1440 px wide.
2. Hold the pointer over the sidebar's Board row. Expect the tooltip "Board (G then B)".
3. Hold it over the Planning row. Expect "Planning (G then P)".
4. Hold it over the Tickets row. Expect "Tickets (G then T)".
5. Hold it over the Reports row. Expect "Comes with sprint planning".

### Cleanup

1. Stop the server with Ctrl+C, then remove the copy:

   ```
   rm -rf /tmp/sidebar-titles-try
   ```
