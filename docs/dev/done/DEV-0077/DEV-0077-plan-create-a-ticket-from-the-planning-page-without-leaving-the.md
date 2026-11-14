# Create a ticket from the Planning page without leaving the page

**Env.** The web board, `diskette serve`, Chrome, on `main` at `c3802e8`.
**Where.** `web/src/composables/useNewTicketModal.js`, `submit`.
**Trigger.** On the Planning page, C opens New ticket; a title and Create make the ticket.
**Expected.** DEV-0052 AC19: the ticket is created, its drawer opens over the Planning page at `/planning/<code>`, and closing the drawer returns to `/planning`. DEV-0052's spec said how a row and the palette open a ticket on the Planning page and nothing about the New ticket modal, so this bug amended the spec first (AC19, the Design's Drawer paragraph and VP-1), and the fix gets a regression test.
**First seen.** 2026-11-02, the review of the Planning page.

## Steps to reproduce

1. Make a scratch project with an active sprint: `rm -rf /tmp/diskette-new && mkdir /tmp/diskette-new && cd /tmp/diskette-new && git init -q && diskette init --key DEV --name "New from Planning" && diskette sprint new One --start 2026-11-09 --end 2026-11-22 && diskette sprint start SPRINT-0001`.
2. Serve it in the foreground: `cd /tmp/diskette-new && diskette serve --port 7759`, and open http://localhost:7759/planning in Chrome.
3. Press C, type `Plan the retro` in Title and press Create.
4. **Observed (broken):** the address changes to http://localhost:7759/board/DEV-0001, and the board shows with the ticket's drawer; the Planning page is gone.
5. **Expected (fixed):** the address is http://localhost:7759/planning/DEV-0001, the Planning page stays with DEV-0001's drawer over it, and closing the drawer returns to http://localhost:7759/planning.

The cause is read from the code at `useNewTicketModal.js:132` (in `submit`, `router.push(`/board/${saved.code}`)`); the unit test below reproduces it, and the Manual drives it before and after in Chrome.

## Code grounding

- Modify: `web/src/composables/useNewTicketModal.js`: `submit` opens the created ticket with `useTicketRoute().open(saved.code)` in place of `router.push(`/board/${saved.code}`)`; the `useRouter` import and the `router` constant it orphans go.
- Test: `web/tests/useNewTicketModal.test.js` (new): two cases.
- Test: `web/tests/useSharedWatchers.test.js`: "shared watcher scope" counts each module's own detached scopes. `useNewTicketModal` now reaches `useBoardView` through `useTicketRoute`, and `useBoardView` makes its own detached scope on its first call, so the row for `useNewTicketModal` counted two. Each row may name the shared composables it calls that make their own scope, warmed before the count; `useNewTicketModal` names `useBoardView`, and every row still expects one scope on the first call and none on the next. Found while building.

No component changes. `NewTicketModal.vue`, `KanbanColumn.vue` and `useShortcuts.js` call `useNewTicketModal()` in their setup, where `useTicketRoute` can read the route, so they need no change.

Approach and confidence: high. `useTicketRoute` (`web/src/composables/useTicketRoute.js`, `open`) is the one place that turns a code into the drawer's address: on the Planning page it pushes `/planning/<code>`, and on the board it pushes `/board/<code>` with the board's filter query kept. `PlanningRow.vue` (its `open` from `useTicketRoute()`) already opens a row's ticket this way. Rejected: returning `false` from the `newTicket` shortcut action on the Planning page (the ticket's second suggestion), because the expected result is a ticket created from the page, and the lane's New ticket button would still leave the page on the board route.

On the board the address changes only in keeping the filter query: today `/board/<code>` arrives with no query and `useFilterUrl` (`web/src/composables/useFilterUrl.js`, the `route.query` watcher) refills it from the remembered filters, so a board user sees the same filters either way.

## Root cause

`submit` opens the new ticket on the board route whatever page is showing:

```js
    try {
      const saved = await create(fields);
      if (!saved) return;
      close();
      router.push(`/board/${saved.code}`); // ← the board route, on every page
    } finally {
```

## Fix

```js
// useNewTicketModal()
const { open: openTicket } = useTicketRoute();
...
      if (!saved) return;
      close();
      openTicket(saved.code);
```

Import `useTicketRoute` from `@/composables/useTicketRoute.js`. Remove `import { useRouter } from 'vue-router';` and `const router = useRouter();`, which nothing else in the file uses. The JSDoc above `useNewTicketModal` keeps saying the created ticket opens in the drawer; its sentence about the router stays true, since `useTicketRoute` reads the route.

## Testing

Tests in `web/tests/useNewTicketModal.test.js`, with `vue-router` mocked the way `web/tests/useTicketRoute.test.js` mocks it (a hoisted `route` object with `path`, `params` and `query`, and a `push` spy), and `@/composables/useTicketWrites.js` mocked so `create` resolves to `{ code: 'DEV-0137' }`. Mock the other composables `useNewTicketModal` calls only as far as `submit` needs; `web/tests/useSharedWatchers.test.js` already mounts `useNewTicketModal` and shows what it needs.

- [x] **Unit** · "opens the created ticket over the Planning page": `route.path = '/planning'`, title `Plan the retro`, `submit()`: `push` was last called with `expect.objectContaining({ path: '/planning/DEV-0137' })`. It fails before the fix, when `push` gets `'/board/DEV-0137'`. And "opens the created ticket on the board with the board's filters kept": `route.path = '/board'`, `route.query = { 'type[0]': 'bug' }` (the board writes each filter value under an indexed key, and `pickFilterQuery` keeps only those), `submit()`: `push` was last called with `{ path: '/board/DEV-0137', query: { 'type[0]': 'bug' } }`.
- [x] **Feature** · `cd web && npm run lint && npm run lint:rules && npm test && npm run build`.
- [x] **Verification** · Spec DEV-0052 VP-1, the AC19 part, ticked through the `verification` skill once Verified when holds.
  - AC19: pass (VP-1). 2026-11-14 on `942cde6`: `useNewTicketModal.test.js` and `useTicketRoute.test.js` passed in 1138/1138; in Chrome, C and Create on the Planning page went to `/board/DEV-0001` with the installed binary and to `/planning/DEV-0001` with the drawer over the Planning page with the branch's binary, Escape returned to `/planning`, and Create on the board opened `/board/DEV-0002`.

##### Manual *(covers DEV-0052 VP-1, AC19)*

*Rehearsed 2026-11-14: driven once, 0 steps corrected.*
*Needs you: nothing.*

1. Before the fix, with the installed binary: steps 1 to 3 of Steps to reproduce. Expect step 4: the address is http://localhost:7759/board/DEV-0001. Stop the server with Ctrl+C and `rm -rf /tmp/diskette-new`.
2. Build the branch: `cd /storage/development/lioneil/diskette && make build`. It writes the gitignored `./diskette` with the branch's web board inside.
3. Step 1 of Steps to reproduce, then serve with the branch's binary in the foreground: `cd /tmp/diskette-new && /storage/development/lioneil/diskette/diskette serve --port 7759`, and open http://localhost:7759/planning in Chrome.
4. Press C, type `Plan the retro` in Title and press Create. Expect the address http://localhost:7759/planning/DEV-0001, the Planning page still showing (the sprint One card and the Backlog), and DEV-0001's drawer over it with the title `Plan the retro`.
5. Press Escape. Expect the address http://localhost:7759/planning, with the drawer closed and the Planning page still showing.
6. Open http://localhost:7759/board, press C, type `Board check` and press Create. Expect the address http://localhost:7759/board/DEV-0002 and the board with DEV-0002's drawer.
7. Cleanup: stop the server with Ctrl+C and `rm -rf /tmp/diskette-new`.
