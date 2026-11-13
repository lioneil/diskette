# Keep focus on the page when the drawer closes on a ticket with no row

**Env.** The web board, `diskette serve`, Chrome, on `main` at `e1bd77d`.
**Where.** `web/src/composables/usePlanningNavigation.js`, the `watch(code, …)` close handler and `focusRow`; `web/src/composables/useBoardScroll.js`, the `watch(code, …)` close handler and `focusCard`; `web/src/composables/useCommandPalette.js`, `openTicket`.
**Trigger.** The ticket drawer closes while it shows a ticket that has no row on the Planning page (J or K moved it there) or no card on the board (the palette opened a ticket a filter hides).
**Expected.** DEV-0052's spec, AC12 (changed 2026-11-13 for this bug): when the user opens a ticket from a row or the search palette, the ticket drawer opens over the page at `/planning/<code>` and closing it returns to `/planning`. Focus then goes to the row of the ticket the drawer shows; when that ticket has no row, to the row of the ticket the drawer opened on; and when neither has a row, to the row that takes Tab in the first list that has rows. DEV-0004's spec, AC 11 (added 2026-11-13 for this bug): when the drawer over the board closes, focus goes to the card of the ticket it shows; when that ticket has no card, to the card of the ticket it opened on; and when neither has a card, to the board's first card. The search palette opens a ticket over the page it is used on, at `/board/<code>` or `/planning/<code>`.
**First seen.** 2026-11-02, the review of the Planning page.

The board and the palette have the same defect, and the user added them to this ticket on 2026-11-13: the palette opened every ticket at `/board/<code>`, so from the Planning page it took the user to the board, and closing the drawer over the board on a ticket with no card left focus on `body` too.

## Steps to reproduce

1. Build the pre-fix board and binary from `main`: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette-focus-before ./cmd/diskette`.
2. Make a scratch project from this repo's tickets: `rm -rf /tmp/diskette-focus && mkdir /tmp/diskette-focus && cp -r /storage/development/lioneil/diskette/.diskette /storage/development/lioneil/diskette/docs /tmp/diskette-focus/ && rm -f /tmp/diskette-focus/.diskette/lock /tmp/diskette-focus/.diskette/state.sqlite* && cd /tmp/diskette-focus && git init -q && /tmp/diskette-focus-before reindex --force`.
3. Serve it in the foreground: `cd /tmp/diskette-focus && /tmp/diskette-focus-before serve --port 7759`.
4. Open http://localhost:7759/planning in Chrome and click DEV-0131's row in SPRINT-0004. The drawer opens at `/planning/DEV-0131`.
5. Press Ctrl+P, type `DEV-0001`, press Enter. DEV-0001 is in SPRINT-0001, a closed sprint whose rows are collapsed, so it has no row.
6. **Observed (broken):** the address is `/board/DEV-0001`, so the palette left the Planning page. Escape closes the drawer to `/board`, and `document.activeElement` is `body`: DEV-0001 has no card on the board either.
7. **Observed (broken), J and K:** open http://localhost:7759/planning again, collapse SPRINT-0004 with its chevron ("Tickets of Epics, Planning filters and the last of the migration"), and click DEV-0081's row in SPRINT-0005, the group under it. Press J: the drawer shows DEV-0126, which is in SPRINT-0004 and so has no row. Press Escape: the address is `/planning` and `document.activeElement` is `body`. Expand SPRINT-0004 again afterwards, since the collapse is kept in browser storage.
8. **Expected (fixed):** step 5 opens `/planning/DEV-0001`, and Escape closes to `/planning` with focus on DEV-0131's row. On the board, closing on a ticket with no card puts focus on the card the drawer opened on, or on the board's first card.

Reproduced 2026-11-13 on a build of `e1bd77d`: in steps 1 to 6 the palette opened `/board/DEV-0001`, and after Escape the address was `/board` and `document.activeElement` was `BODY`; in step 7, after Escape on DEV-0126, the address was `/planning` and `document.activeElement` was `BODY`.

## Code grounding

- Modify: `web/src/composables/usePlanningNavigation.js`: `focusRow` returns whether a row took focus; the close handler in `watch(code, …)` remembers the ticket the drawer opened on and falls back from the last ticket's row to that ticket's row, then to the first `[data-row][tabindex="0"]`.
- Modify: `web/src/composables/useBoardScroll.js`: `focusCard` returns whether a card took focus; the close handler in `watch(code, …)` remembers the ticket the drawer opened on and falls back from the last ticket's card to that ticket's card, then to the first `[data-card]` in `board.value`.
- Modify: `web/src/composables/useCommandPalette.js`: `openTicket` opens the ticket through `open` from `useTicketRoute`, which picks `/planning/<code>` or `/board/<code>` (with the board's filter query) from the current path; the `useRouter` import goes.
- Test: `web/tests/usePlanningNavigation.test.js`: two new cases for the fallbacks.
- Test: `web/tests/useBoardScroll.test.js` (new): the card fallbacks.
- Test: `web/tests/useCommandPalette.test.js` (new): the palette opens over the page it is used on.

Approach and confidence: each close handler keeps the shape it has and gains one remembered code and a chain of `||`. `useTicketRoute`'s `open` already decides the path for rows and cards (`web/src/composables/useTicketRoute.js`, `open` and `go`), so the palette reuses it. Rejected: remembering `document.activeElement` when the drawer opens, the way `useOverlay` keeps its opener, because a mouse click does not focus a button in Safari or Firefox on macOS, and the palette has closed and taken its input away by the time the route changes.

## Root cause

The Planning page focuses only the row of the last ticket the drawer showed. When J, K or the palette moved the drawer to a ticket with no row, `querySelector` finds nothing, and focus stays where the closing drawer left it: on `body`.

```js
const focusRow = (ticket) =>
  /** @type {HTMLElement | null} */ (document.querySelector(`[data-row="${ticket}"]`))?.focus();

watch(code, (now, was) => {
  if (was && !now) nextTick(() => focusRow(was)); // ← no row for `was`: nothing takes focus
});
```

The board has the same shape:

```js
watch(code, (c, prev) => {
  if (c || !prev) return;
  const at = document.activeElement;
  if (!at || at === document.body || at.closest('[data-drawer="ticket"]')) nextTick(() => focusCard(prev)); // ← no card for `prev`
});
```

The palette bypasses `useTicketRoute` and always opens the board:

```js
const openTicket = (code) => {
  closeOverlay({ restore: false });
  router.push(`/board/${encodeURIComponent(code)}`); // ← leaves the Planning page
};
```

## Fix

`usePlanningNavigation.js`: `focusRow` reports whether it found a row, and the watcher remembers the ticket the drawer opened on (the code it changes to from empty):

```js
const focusRow = (ticket) => {
  const row = /** @type {HTMLElement | null} */ (document.querySelector(`[data-row="${ticket}"]`));
  row?.focus();
  return Boolean(row);
};

// The ticket the drawer opened on: its row takes focus when the drawer closes on a ticket that has no row.
let opened = '';

watch(code, (now, was) => {
  if (now && !was) opened = now;
  if (was && !now) {
    nextTick(
      () =>
        focusRow(was) ||
        focusRow(opened) ||
        /** @type {HTMLElement | null} */ (document.querySelector('[data-row][tabindex="0"]'))?.focus(),
    );
  }
});
```

The main list comes before the closed sprints' list in the page, so `[data-row][tabindex="0"]` finds the main list's Tab stop first, and the closed list's when every main group is collapsed. `onKeydown` keeps calling `focusRow(to)` and ignores the result. Update the composable's JSDoc sentence about focus to say where focus goes when the ticket has no row.

`useBoardScroll.js`: the same pattern. The first-card fallback calls `focus()` without `preventScroll`, so a board scrolled sideways brings the card into view and the focus ring shows:

```js
const focusCard = (c) => {
  const card = /** @type {HTMLElement | null} */ (document.querySelector(`[data-card="${CSS.escape(c)}"]`));
  card?.focus({ preventScroll: true });
  return Boolean(card);
};

// The ticket the drawer opened on: its card takes focus when the drawer closes on a ticket that has no card.
let opened = '';

watch(code, (c, prev) => {
  if (c && !prev) opened = c;
  if (c || !prev) return;
  const at = document.activeElement;
  if (!at || at === document.body || at.closest('[data-drawer="ticket"]')) {
    nextTick(
      () =>
        focusCard(prev) ||
        focusCard(opened) ||
        /** @type {HTMLElement | null} */ (board.value?.querySelector('[data-card]'))?.focus(),
    );
  }
});
```

Update the JSDoc sentence "When it closes, focus goes back to the card that opened it." to name the fallbacks.

`useCommandPalette.js`: `const { open: openRoute } = useTicketRoute();` in the composable, and `openTicket` becomes `closeOverlay({ restore: false }); openRoute(code);`. Remove the `useRouter` import and the `router` constant. Update the `openTicket` line of the JSDoc `@returns` to say it opens the ticket over the page the palette is used on.

## Verification

- [x] Planning, failing tests first: `cd web && npx vitest run tests/usePlanningNavigation.test.js` fails at the focus assertion before the fix. The fixture gives DEV-0009's row `tabindex="-1"` and DEV-0010's `tabindex="0"`, so a fallback to the Tab stop is told apart from a fallback to the first row. The cases: the drawer opens on DEV-0009 (route code `''` then `DEV-0009`), moves to DEV-0099, which has no row, and closes: focus is on DEV-0009's row. The drawer opens on DEV-0098 and moves to DEV-0099, neither with a row, and closes: focus is on DEV-0010's row, the Tab stop. The existing case, closing on DEV-0010 after opening on it, still focuses DEV-0010.
- [x] Board, failing tests first: `cd web && npx vitest run tests/useBoardScroll.test.js` fails at the focus assertion before the fix. It mounts a small component with `createApp` and `h`, the way `web/tests/KanbanCard.test.js` mounts, whose setup calls `useBoardScroll(board)` on a `board` ref holding a div with two cards, `<button data-card="DEV-0003">` and `<button data-card="DEV-0004">`, with `vue-router` mocked the way `web/tests/useTicketRoute.test.js` mocks it and a reactive route. The cases: open on DEV-0004, move to DEV-0099, close: focus is on DEV-0004. Open on DEV-0098, move to DEV-0099, close: focus is on DEV-0003, the first card. Open and close on DEV-0004: focus is on DEV-0004.
- [x] Palette, failing test first: `cd web && npx vitest run tests/useCommandPalette.test.js` fails before the fix. With the route at `/planning`, `openTicket('DEV-0001')` pushes `{ path: '/planning/DEV-0001' }`. With the route at `/board` and the query `{ 'assignee[0]': 'lioneil' }` (the board's filters sit in the address as indexed keys, which `pickFilterQuery` in `web/src/composables/useFilterQuery.js` keeps), it pushes `{ path: '/board/DEV-0001', query: { 'assignee[0]': 'lioneil' } }`.
- [x] Regression tests pass: `cd web && npx vitest run tests/usePlanningNavigation.test.js tests/useBoardScroll.test.js tests/useCommandPalette.test.js` passes after the fix.
- [x] Happy path still works: `cd web && npm test`, `npm run lint` and `npm run build` pass, and `go build ./cmd/diskette` passes.
- [x] Repro, at the user's Review, in Chrome, on a scratch copy of this repo's tickets (driven by an agent on 2026-11-13; AC12 of DEV-0052: pass (VP-1); AC 11 of DEV-0004: pass (VP-5)):

  *Rehearsed 2026-11-13: driven once, 1 step corrected and re-driven (step 7 named DEV-0081's group as the Backlog; it is SPRINT-0005).*
  *Needs you: nothing; every step runs in a shell and in Chrome.*

  1. Build the board and the binary from this branch: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette-focus-bin ./cmd/diskette`.
  2. Make the scratch project: `rm -rf /tmp/diskette-focus && mkdir /tmp/diskette-focus && cp -r /storage/development/lioneil/diskette/.diskette /storage/development/lioneil/diskette/docs /tmp/diskette-focus/ && rm -f /tmp/diskette-focus/.diskette/lock /tmp/diskette-focus/.diskette/state.sqlite* && cd /tmp/diskette-focus && git init -q && /tmp/diskette-focus-bin reindex --force`.
  3. Serve it in the foreground: `cd /tmp/diskette-focus && /tmp/diskette-focus-bin serve --port 7759`.
  4. Open http://localhost:7759/planning and click DEV-0131's row in SPRINT-0004. The drawer opens at `/planning/DEV-0131`.
  5. Press Ctrl+P, type `DEV-0001`, press Enter. The address reads `/planning/DEV-0001` and the Planning page stays under the drawer.
  6. Press Escape. The address reads `/planning`, and DEV-0131's row has the focus ring.
  7. Collapse SPRINT-0004 with its chevron ("Tickets of Epics, Planning filters and the last of the migration"), and click DEV-0081's row in SPRINT-0005, the group under it. Press J: the drawer shows DEV-0126, which has no row while SPRINT-0004 is collapsed. Press Escape. The address reads `/planning`, and DEV-0081's row has the focus ring. Expand SPRINT-0004 again.
  8. Open http://localhost:7759/board, click DEV-0131's card in Done, press Ctrl+P, type `DEV-0001`, press Enter, then press Escape. The address reads `/board`, and DEV-0131's card has the focus ring.
  9. Stop the server with Ctrl+C, then `rm -rf /tmp/diskette-focus /tmp/diskette-focus-bin /tmp/diskette-focus-before`.

## Noticed, unchanged

Other links that open a ticket also hard-code `/board/<code>` and so leave the Planning page: a linked ticket in the drawer (`web/src/components/ticket/TicketLinks.vue`, the `router-link` in the links list), a saved new ticket (`web/src/composables/useNewTicketModal.js`, the `router.push` after save), the epic breadcrumb (`web/src/composables/useTicketBreadcrumbs.js`, the epic crumb's `link`) and ticket links in Markdown (`web/src/composables/useMarkdown.js`, the ticket and document routes). The user decides whether they join this ticket.

## Evidence

2026-11-13:

- Failure seen: usePlanningNavigation.test.js, returns focus to the row the drawer opened on when it closes on a ticket with no row: expected <body> to be DEV-0009's row.
- Failure seen: useBoardScroll.test.js, focuses the card the drawer opened on when the ticket it shows has no card: expected <body> to be <button data-card="DEV-0004">.
- Failure seen: useCommandPalette.test.js, opens the ticket over the Planning page when used there: expected `{ path: '/planning/DEV-0001' }`, received "/board/DEV-0001".
- The whole-ticket review (Opus) found two more defects, fixed in `c0a0e5a`, each test first:
  - Failure seen: useBoardScroll.test.js, skips a card in a collapsed lane and focuses the card the drawer opened on: expected DEV-0004, received `<button data-card="DEV-0005">` (the hidden card).
  - Failure seen: useBoardScroll.test.js, skips a collapsed lane when it falls back to the first card: expected DEV-0003, received `<button data-card="DEV-0001">`.
  - Failure seen: useBoardScroll.test.js, focuses the card of a ticket that was already open when the board mounted: expected DEV-0004, received `<button data-card="DEV-0003">`.
  - Failure seen: usePlanningNavigation.test.js, returns focus to the row of a ticket that was already open when the page mounted: expected DEV-0009's row, received DEV-0010's.
- Fresh run at `c0a0e5a`: the three regression files 17 tests passed; `npm test` 131 files, 1121 tests passed; `npm run lint` exit 0; `npm run build` exit 0 (124 KB gzipped); `go build ./cmd/diskette` exit 0; `diskette check` no problems.
