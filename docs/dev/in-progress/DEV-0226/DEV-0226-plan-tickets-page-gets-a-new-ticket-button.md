# Tickets page gets a New ticket button

**Goal:** A writer on the Tickets page presses a New ticket button in the page header, an icon button under 760 px, to open the New ticket modal in the first shown lane.

**Architecture:** `TicketsHeader.vue` adds one `Button` to `SearchHeader`'s `append` slot after `TicketsToolbar`, shown while the board can write and the page is `ready`, and calls `open('')` from `useNewTicketModal`. The `c` key and the focus return already work on this page; two tests pin them. No server, API, CLI or MCP change.

**Tech stack:** Vue 3 `<script setup>`, Vitest with happy-dom (`npm --prefix web test`), ESLint with the local rules, Stylelint, Prettier, cspell and vue-tsc (`npm --prefix web run lint`).

**Spec:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0226/DEV-0226-spec-tickets-page-gets-a-new-ticket-button.md`. **Mockup:** none; the design was approved in the session on 2026-12-10.

**Branch:** `feature/DEV-0226-tickets-new-button`, already checked out.

## Resolved questions

Each result was read from the code on 2026-12-10.

1. **The `c` key opens the modal on the Tickets page today.** `useShortcuts` in `web/src/composables/useShortcuts.js` is mounted once for the app by `useBootstrap`, and its `onKey` looks `c` up with `findRow('board', e)`; the `c` row in `web/src/composables/useShortcutTable.js` has no page condition, and `actions.newTicket` has no `view` check (unlike `planSprint` and `newEpic`, which test `view.value !== 'planning'`). Nothing to make; Task 2 pins it.
2. **`open('')` picks the first shown lane.** `open` in `web/src/composables/useNewTicketModal.js` keeps the name when a shown column has it and otherwise takes `shown[0]?.name`, where `shown` is `columns.value.filter((c) => !c.hidden)`; an empty name matches no column. `c` reaches the same lane through `newTicketLane` in `useShortcuts.js`: a Tickets row has no `data-code` (no `data-code` in `web/src/components/tickets/`), so the focused-card lookup finds nothing and it falls back to the first shown lane.
3. **Focus returns to the button through the overlay.** `open` in `web/src/composables/useOverlay.js` records `document.activeElement` when no dialog is open, and `close` focuses it on the next tick while it is connected and not the body. `useNewTicketModal` opens and closes through it, `NewTicketModal.vue` (mounted by `App.vue`) calls `close` for Cancel, Escape and a created ticket, so the button needs no focus code. A click focuses a button in Chrome and Firefox; Safari does not, so there the opener is the body and focus is not restored, as for every other New ticket opener. A created ticket then opens the drawer, and `useTicketsDrawerFocus` returns focus to the row on its close.
4. **How the header keeps one line at 390 px.** `TicketsToolbar.vue` already swaps its menus for the one Filter and sort button at `useMediaQuery('(max-width: 760px)')`, and `PlanningHeader.vue` and `ShortcutsTrigger.vue` read the same query. The button reads it too and takes the `Button` `icon` prop, dropping its text; the accessible name stays through `aria-label`. The header row is `wrap` but nothing wraps while the four controls fit: the title, the magnifier (34 px), the Filter and sort button (about 150 px) and the icon button (28 px, 40 px under 640 px). The 61 px header height in `TicketsMainWindow.vue` stays. Task 1 checks it in a real browser.
5. **Width of the one-line header from 1060 px.** The toolbar's `@container main (width < 1060px)` rule in `TicketsToolbar.vue` and the three header-height rules in `TicketsMainWindow.vue` assume the toolbar alone shares the first line. The button adds about 118 px at 1060 px. Task 1 measures the first line at 1060, 1100 and 1200 px: when the filter menus scroll sideways or the line wraps while the main area is 1060 px or wider, the implementer raises the threshold in both files to the same width, which keeps the 55 px, 95 px, 57 px and 61 px values true.

## Global constraints

- Commits are Conventional Commits subjects only, with no trailer and no attribution of any kind, and name no ticket code, phase, task, criterion or docs path in source, tests or commit messages.
- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing code; `docs/wiki/coding/` is an installed copy and is never edited. Every implementation and review brief includes `docs/wiki/work/review-checklist.md` verbatim.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`; this work adds none.
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup. The button adds no class: its size comes from the `size` prop and its icon form from the `icon` prop.
- A prop a factory in `web/src/props/` declares comes from that factory; `Button` already does this and the header passes `color` and `variant` to it.
- No em dash or en dash in code, comments, strings or commit messages. US spelling.
- Visible changes approved: a primary solid New ticket button with a plus icon at the right end of the Tickets header, an icon button with the same name at 760 px and narrower, the tooltip "New ticket (c)". Any other visible difference is a regression to fix.
- User-visible strings, exactly: "New ticket" (label and accessible name), "New ticket (c)" (tooltip). The header's other strings are unchanged.
- Before hand-off, check the button in a real browser: hover, focus, the open modal, the dark theme and 390 px. happy-dom lays nothing out. The focus move is checked with the key pressed while the drawer is open, where focus goes when the modal closes, and Tab out of the header.
- Any server runs in the foreground and is stopped before the agent finishes.
- The plan's code is untested until its task's test runs. A wrong snippet is fixed by the task's implementer against the real file.

## Code grounding

- Create: `web/src/components/tickets/TicketsNewTicketButton.vue`: the New ticket button, mirroring `web/src/components/epics/EpicsButton.vue` as a header button in its own file.
  - Shape: `TicketsNewTicketButton > Button(color primary, variant solid, size, icon, aria-label, title, aria-keyshortcuts) > IconPlus + text`. Tier: molecule. No props, emits or slots; no class.
  - Props: `Button` spreads `makeColorProps()` and `makeVariantProps()` itself; the component passes `color="primary"`, `variant="solid"`, `size` (`small`, and `default` at 760 px and narrower) and `icon` as plain values by prop name. No prop of its own, so no factory applies.
  - Reuse: `EpicsButton.vue` is the model for a header button in its own component; the empty state's button in `TicketsMainWindow.vue` for the button's look; `SearchHeaderButton.vue` for the tooltip and `aria-keyshortcuts`.
  - Classes: none; `tickets-new-ticket-button` was searched in `web/src` and has no match.
  - Events and docs: no emits and no props; a JSDoc comment on the component.
  - Composable state: none; it reads `useMeta().canWrite`, `useTickets().state`, `useNewTicketModal().open` and `useMediaQuery('(max-width: 760px)')`, created in setup like `TicketsToolbar.vue`.
  - Tests: covered through `web/tests/TicketsMainWindow.test.js`, which finds the button by `button[aria-label="New ticket"]` inside `.page-header`.
- Modify: `web/src/components/tickets/TicketsHeader.vue`: the `append` slot renders `<TicketsNewTicketButton />` after `<TicketsToolbar />`; the imports and refs only the button used are gone.
  - Props: none of its own, so no factory applies.
  - Tier and composition: page container, unchanged. Its JSDoc names the button.
  - Tests: extends `web/tests/TicketsMainWindow.test.js`; core.
  - Layers: web only. The server's create route is called by `create` in `web/src/composables/useTicketWrites.js`, which the modal already uses; the CLI is `diskette new` in `internal/cli`; MCP is `ticket_create` in `internal/mcpserver/server.go`.
- Modify: `web/src/components/tickets/TicketsToolbar.vue` and `web/src/components/tickets/TicketsMainWindow.vue`: the `@container main (width < 1060px)` threshold became 1100 px, because the first line broke at 1060 to 1091 px.
  - Shared defaults: the two thresholds stay equal; every `--tickets-main-window-header` value was rechecked (55, 95, 57 and 61 px).
- Test: `web/tests/TicketsMainWindow.test.js`: the header button's visibility, phone form, name, tooltip, call and focus return.
- No test for the `c` key: it already worked and its tests met none of the Testing effort rule's cases.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-4, AC-5 | VP-1, VP-2 | Task 1, `web/tests/TicketsMainWindow.test.js` |
| US-2 | AC-1, AC-2, AC-7 | VP-1, VP-4 | Task 1, `web/tests/TicketsMainWindow.test.js` |
| US-3 | AC-5, AC-6 | VP-3 | Task 1, `web/tests/TicketsMainWindow.test.js` |
| US-4 | AC-3 | VP-2 | Task 1, `web/tests/TicketsMainWindow.test.js` |
| US-5 | AC-8 | VP-4 | Task 2, `web/tests/useShortcutsGo.test.js` |
| US-6 | exists | none | the User Testing Guide names `diskette new` |

## Phase 1: The header button

The button, its phone form and the two pin tests. It ships alone: the modal, the shortcut and the focus return already exist.

### Task 1: The header button

**Kind:** core (it gates on write access and page state, and has two forms)
**Breaking cases:** a viewer without write access still gets the button (targets a missing `canWrite` guard); the page in the `empty` state shows the header button next to the empty state's (targets a guard that tests only `canWrite`); the phone form keeps its text or loses its accessible name (targets an `icon` form with no `aria-label`); the button calls `open` with a lane name instead of `''` (targets a wrong first-lane call).

**Files:**

- Modify: `web/src/components/tickets/TicketsHeader.vue`
- Test: `web/tests/TicketsMainWindow.test.js`

**Interfaces:**

- Consumes: `useMeta().canWrite: ComputedRef<boolean>`, `useTickets().state: ComputedRef<'loading' | 'error' | 'empty' | 'ready'>`, `useNewTicketModal().open: (name: string, preset?: object) => void`, `useMediaQuery(query): Ref<boolean>`.
- Produces: no new export. The header renders `button[aria-label="New ticket"]`, `title="New ticket (c)"`, `aria-keyshortcuts="C"`, with the `button-icon` class at 760 px and narrower.

- [x] **Step 1: Write the failing tests** in `web/tests/TicketsMainWindow.test.js`. Extend `mount` with a `phone` option that makes `window.matchMedia` answer `matches: phone` for `(max-width: 760px)`, and reset `newTicket` in `afterEach` with `newTicket.mockReset()`. A helper `headerButton = () => root.querySelector('.page-header button[aria-label="New ticket"]')`. The tests, in a `describe('the New ticket button in the header')`:
  - `shows New ticket in the header for a writer, after the filter toolbar`: `ready` with one ticket; the button exists, its trimmed text is `New ticket`, `root.querySelector('.tickets-toolbar').compareDocumentPosition(button)` has `Node.DOCUMENT_POSITION_FOLLOWING`, `title` is `New ticket (c)`, `aria-keyshortcuts` is `C`; clicking it calls `newTicket` once with `''`.
  - `leaves the header button out for a reader`: `canWrite: false`, `ready`; `headerButton()` is `null`.
  - `leaves the header button out while loading, on an error and when empty`: for each of `loading`, `error`, `empty` (unmount between, as the existing loop does) the header has no `button[aria-label="New ticket"]`; for `empty` as a writer the page holds exactly one button whose trimmed text is `New ticket`, inside `.empty-state`.
  - `shows an icon with the same name at phone width`: `phone: true`, `ready`; the button's trimmed text is `''`, its `aria-label` is `New ticket` and its class list has `button-icon`; at `phone: false` the class list has no `button-icon`.
  - `returns focus to the button when the modal closes`: `newTicket.mockImplementation(() => overlay.open('new-ticket'))` with `overlay = (await import('@/composables/useOverlay.js')).useOverlay()` imported after `mount`; `button.focus()`, `button.click()`, expect `overlay.active.value` to be `'new-ticket'`, move focus to `document.body`, call `overlay.close()`, `await nextTick()`, expect `document.activeElement` to be the button.
- [x] **Step 2: Run it, watch it fail:**

  ```
  npm --prefix web test -- tests/TicketsMainWindow.test.js
  ```

  The four new tests that look for the button fail on `null` (the header has none); the focus test fails at `button.focus()` on `null`. The existing tests still pass.
- [x] **Step 3: Implement** in `TicketsHeader.vue`. Import `Button`, `IconPlus`, `useMediaQuery`, `useMeta` and `useNewTicketModal`; read `const { canWrite } = useMeta();`, `const { open } = useNewTicketModal();` and `const isPhone = useMediaQuery('(max-width: 760px)');`. In the `append` slot, after `<TicketsToolbar />`:

  The review later moved the button into `TicketsNewTicketButton.vue`, which the header renders.

  ```vue
  <Button
    v-if="canWrite && state === 'ready'"
    color="primary"
    variant="solid"
    :size="isPhone ? 'default' : 'small'"
    :icon="isPhone"
    aria-label="New ticket"
    title="New ticket (c)"
    aria-keyshortcuts="C"
    @click="open('')"
  >
    <IconPlus size="default" />
    <template v-if="!isPhone">New ticket</template>
  </Button>
  ```

  Update the component's JSDoc: the header now also ends with a New ticket button that shows to a writer while the page is ready and is an icon button at 760 px and narrower. Mirror the empty state's button and `SearchHeaderButton.vue`. Add no class. Then compare the button with its neighbors in a real browser (Step 4b).
- [x] **Step 4: Run it, watch it pass:**

  ```
  npm --prefix web test -- tests/TicketsMainWindow.test.js
  ```

  Then break each guard in turn, run the file, watch the matching test fail, and restore the line: drop `canWrite &&` (the reader test), drop `state === 'ready'` (the loading, error and empty test), drop `:icon="isPhone"` or the `v-if` on the text (the phone test), and change `open('')` to `open('todo')` (the click test); for the focus test, focus another element instead of the button before the click, so the button is not the opener, watch the test fail, and restore the line.
- [x] **Step 4b: Check it in a real browser.** Build the web app and the binary, serve the demo project, and check at 1440 px, 1200 px, 1100 px, 1060 px, 900 px, 760 px and 390 px, in the light and dark themes: the button's height against the Filter and sort button, Clear and Show archived, hover, the focus ring, the open modal, Tab order (the button last), Enter and Space, Escape back to the button, and the key `c`. If the first line breaks at or above 1060 px, raise the container threshold in `TicketsToolbar.vue` and `TicketsMainWindow.vue` together (Resolved question 5). If the button's height differs from its neighbors, change the `size` prop, never CSS.
- [x] **Step 5: Commit:** `feat(web): add a New ticket button to the Tickets header`.

### Task 2: The shortcut on the Tickets page (removed)

Struck under the Testing effort rule: the `c` key already worked, and its tests met none of the rule's cases. The commit `test(web): pin the c key on the Tickets page` was followed by `test(web): drop the c key tests on the Tickets page`.

**Kind:** peripheral (a test of behavior that already exists; the key's code does not change)
**Breaking cases:** a later change that returns `false` from `newTicket` on the Tickets page makes the key do nothing there (targets a key scoped to the board); a hidden first column makes the key open a lane the board does not show (targets a lane that skips the hidden filter).

**Files:**

- Test: `web/tests/useShortcutsGo.test.js`

**Interfaces:**

- Consumes: `mount({ path })` of that file, which mounts `useShortcuts` on a route path and returns the overlay and `meta`; `press('c')`.
- Produces: no code.

- [x] **Step 1: Write the tests** in a `describe('C on the Tickets page')` beside the existing `single keys on the board while a popover is open` block (same `afterEach` that unmounts and clears the body): `opens New ticket with C on the Tickets page`: `const overlay = await mount({ path: '/tickets' })`, `press('c')`, expect `overlay.active.value` to be `'new-ticket'`. `opens it in the first shown lane`: after `mount({ path: '/tickets' })` set `overlay.meta.value = { ...overlay.meta.value, columns: [{ name: 'idea', hidden: true }, { name: 'todo' }] }`, `press('c')`, then `(await import('@/composables/useNewTicketModal.js')).useNewTicketModal().column.value` is `'todo'`.
- [x] **Step 2: Run it, show it can fail.** The tests pass at once, since the behavior exists. Show each can fail: in `web/src/composables/useShortcuts.js` add `if (view.value === 'tickets') return false;` as the first line of `actions.newTicket`, run:

  ```
  npm --prefix web test -- tests/useShortcutsGo.test.js
  ```

  watch both fail, and restore the file. Then change `newTicketLane`'s fallback to `columns.value[0]?.name`, watch the lane test fail, and restore.
- [x] **Step 3: Implement.** Nothing: the key already runs on the page.
- [x] **Step 4: Run it, watch it pass:**

  ```
  npm --prefix web test -- tests/useShortcutsGo.test.js
  ```

- [x] **Step 5: Commit:** `test(web): pin the c key on the Tickets page`.

### Testing

- [x] **Unit** · N/A: the work adds no composable or helper; its logic is the template's guard, covered by the Feature tests.
- [x] **Feature** · `web/tests/TicketsMainWindow.test.js` (writer, reader, loading, error and empty states, phone form, name, tooltip, call, focus return) and `web/tests/useShortcutsGo.test.js` (`c` on the Tickets page and its lane). Run `npm --prefix web test`, `npm --prefix web run lint` and `npm --prefix web run build` (a failed build means a broken import) with no warning.
- [ ] **Verification** · Spec VP-1 to VP-4, tick only after Verified when holds (use the `verification` skill).

##### Manual *(covers VP-1, VP-2, VP-3 and VP-4)*

1. Run `make build` in the repo root, seed `.dev/demo` with `scripts/dev-seed.sh` only if the folder is missing, run `/storage/development/lioneil/diskette/diskette serve --port 7720` in the foreground in `/storage/development/lioneil/diskette/.dev/demo`, and open `http://127.0.0.1:7720/tickets` at 1440 px.
2. Expect a primary New ticket button with a plus icon after Show archived, at the right end of the header row. Hover it: expect the tooltip "New ticket (c)".
3. Press Tab from Show archived: expect focus on the button. Press Enter: expect the New ticket modal with the Lane field on the first shown lane. Press Escape: expect the modal closed and focus on the button. Press Space: expect the modal again; press Cancel: expect focus on the button.
4. Click the page body, press `c`: expect the same modal and lane.
5. Type a title, press Create: expect the new ticket in the drawer and in the table.
6. Resize to 390 px: expect the title, the search button, Filter and sort and an icon button on one line, no sideways scroll, and the icon button opening the modal; check its accessible name in the accessibility tree.
7. Open the page with no ticket (a project made with `diskette init`): expect no header button and one New ticket button in the empty state.
8. Cleanup: stop the server with Ctrl+C.

## User Testing Guide

*Rehearsed 2026-12-10: driven once, 7 steps corrected and re-driven.*
*Needs you: step 2 of The button and the modal and step 2 of A phone width (the browser's own tooltip, checked here only as the button's `title`).*

The guide covers the New ticket button in the Tickets page header: its place, the modal it opens, the keyboard path and focus return, the phone width and the empty board, on a demo project that is already set up.

### Setup

1. Build the binary from the branch head. Run in `/storage/development/lioneil/diskette`:

   ```
   make build
   ```

2. Seed the demo project only if `/storage/development/lioneil/diskette/.dev/demo` is missing. Run in `/storage/development/lioneil/diskette`:

   ```
   scripts/dev-seed.sh /storage/development/lioneil/diskette/.dev/demo /storage/development/lioneil/diskette/diskette
   ```

3. Serve the demo project in the foreground. Run in `/storage/development/lioneil/diskette/.dev/demo`:

   ```
   /storage/development/lioneil/diskette/diskette serve --port 7720
   ```

4. Open `http://127.0.0.1:7720/tickets` in a window wider than 760 px, such as a maximized one. Port 7700 belongs to another board, so do not use it.

The demo project has the key `SEL`, three sprints and eleven tickets. Run the Walkthrough in order: each step starts from what the step before it left.

### Walkthrough *(covers VP-1, VP-2, VP-3 and VP-4)*

#### The button and the modal

1. Look at the right end of the page header. Expect: a blue New ticket button with a plus icon after the Show archived switch.
2. Point at the button without clicking, and wait a second (needs you: the tooltip is the browser's own). Expect: the tooltip "New ticket (c)".
3. Click the button. Expect: the New ticket modal opens, titled "New ticket", with the Lane field on "Backlog".
4. Click Cancel. Expect: the modal closes and the focus is on the New ticket button; no ring shows after a mouse click.
5. Click the button. Expect: the modal opens.
6. Type "Header button check" in the Title field and click Create. Expect: the drawer opens on the new ticket, and the table lists "Header button check".
7. Press Escape. Expect: the drawer closes and the focus ring is on the new ticket's row.

#### The keyboard

1. Reload the page.
2. Press Tab 19 times, until the focus ring is on the Show archived switch. Expect: the ring is on the switch.
3. Press Tab once more. Expect: the New ticket button has the focus ring.
4. Press Enter. Expect: the modal opens.
5. Press Escape. Expect: the modal closes and the button has the focus ring.
6. Press Space. Expect: the modal opens again.
7. Press Escape. Expect: the modal closes.
8. Click an empty part of the page header, such as the space right of the title. Expect: nothing opens.
9. Press `c`. Expect: the New ticket modal opens, with the Lane field on "Backlog".
10. Press Escape. Expect: the modal closes.

#### A phone width

1. Make the window 390 px wide, or open the browser's device toolbar at 390 px. Expect: the header is one line holding "Tickets", the magnifier, Filter and sort and a plus icon button, with no text on it, and the page does not scroll sideways.
2. Point at the plus button. Expect: the tooltip "New ticket (c)".
3. Click it. Expect: the New ticket modal opens.
4. Press Escape. Expect: the modal closes and focus is on the plus button.
5. Widen the window to 1440 px. Expect: the text button is back.

#### A narrower window

1. Make the window 1200 px wide (the main area is about 924 px). Expect: the title, the magnifier and the New ticket button on the first line, and the filter menus and the Show archived switch on the second, with nothing in the header clipped and no sideways page scroll.

#### An empty board

1. In a second terminal run in any folder:

   ```
   git init /tmp/dev-0226-empty
   ```

2. Run in `/tmp/dev-0226-empty`:

   ```
   /storage/development/lioneil/diskette/diskette init --key EMP --name Empty
   ```

3. Run in `/tmp/dev-0226-empty`:

   ```
   /storage/development/lioneil/diskette/diskette serve --port 7721
   ```

4. Open `http://127.0.0.1:7721/tickets`. Expect: "No tickets yet." with one New ticket button in the card, and none in the page header.
5. Click that button. Expect: the New ticket modal opens.
6. Type "First" in the Title field and click Create. Expect: the drawer opens on the new ticket.
7. Press Escape. Expect: the drawer closes and the page header shows a New ticket button.

#### From the terminal

1. Run in `/storage/development/lioneil/diskette/.dev/demo`:

   ```
   /storage/development/lioneil/diskette/diskette new "Made from the terminal"
   ```

   Expect: the ticket appears in the table of the open page without a reload.

### Checked for you

- A reader without write access gets no button, the loading and error states show none, and the focus returns to the button when the modal closes, each in the unit tests.

### Cleanup

1. Stop both servers with Ctrl+C.
2. Remove the empty project. Run in any folder:

   ```
   rm -rf /tmp/dev-0226-empty
   ```
