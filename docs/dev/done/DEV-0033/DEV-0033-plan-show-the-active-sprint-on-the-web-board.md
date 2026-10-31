# Show the active sprint on the web board: Implementation Plan

**Code:** DEV-0033 · **Date:** 2026-10-31 · **Ticket:** [DEV-0033-ticket-show-the-active-sprint-on-the-web-board.md](DEV-0033-ticket-show-the-active-sprint-on-the-web-board.md) · **Spec:** [DEV-0033-spec-show-the-active-sprint-on-the-web-board.md](DEV-0033-spec-show-the-active-sprint-on-the-web-board.md)

**Goal:** A chip in the app bar shows the active sprint's name, done over scope points and days left. It opens the sprint's details in a self-placing popover, or a bottom sheet on a phone, with a button that toggles the board's Sprint filter. The chip follows live updates, including sprint files changed from the CLI.

**Design:** Approved by the user on 2026-10-31 against the mockup at `docs/dev/in-progress/DEV-0033/progress/mockup/index.html`, which is the visual reference for every class, size and color below. The popover stays open after its button is clicked, and the pace tick is kept.

**Architecture:** The server's refresh also fingerprints the sprint files and publishes `added`, `updated` or `removed` with the sprint's code. `useSprints` gains `reloadSprints()` and an `active` computed, and `useLiveUpdates` calls `reloadSprints()` beside every board reload. A plain module `web/src/composables/useSprintDays.js` turns a sprint and today's date into the days text and the pace. `SprintChip.vue` in `components/shells/` renders the chip, the popover or sheet, and places the popover. `SprintDetails.vue` renders the content both share.

## Code grounding

- Modify: `internal/httpserver/events.go:33-95` (`refresh`), and the `Server` struct in `internal/httpserver/server.go:27-29`: fingerprint `<root>/sprints/*.md` per sprint code and publish a change after the first refresh.
- Test: `internal/httpserver/events_test.go`: a sprint file written, changed and removed after the first refresh is announced with its code.
- Modify: `web/src/composables/useSprints.js`: `reloadSprints()` and `active`.
- Modify: `web/src/composables/useLiveUpdates.js:55-67`: reload the sprints in `onEvent` (debounced with the board) and in `reloadAll`.
- Create: `web/src/composables/useSprintDays.js`: days text, short text, lateness and pace from a sprint and a `YYYY-MM-DD` today.
- Create: `web/src/components/shells/SprintChip.vue`: the chip, the open state, placement, focus, Escape and outside click.
- Create: `web/src/components/shells/SprintDetails.vue`: the details and the filter button.
- Modify: `web/src/components/shells/AppBar.vue:31-36`: the chip between `ReadOnlyBadge` and `LiveStatus`.
- Modify: `web/src/styles/app.css` reduced motion list: the popover and sheet animations.
- Test: `web/tests/useSprintDays.test.js`, `web/tests/useSprints.test.js`.

## Reuse and confidence

- Server fingerprint: mirrors the ticket folder fingerprint in `events.go:99-115` (`fingerprint`) and its first-refresh rule (`s.folders == nil` announces nothing). Rejected: a separate watcher goroutine, which would duplicate the one-second `Watch` loop.
- Sprint reload: mirrors `useSprints.loadSprints` (`useSprints.js:9-18`) with a fresh fetch. Rejected: computing points in the browser from the board's tickets, since the server's `done_points` and `scope_points` already apply the closed-sprint rules in `internal/domain/sprints.go:149-155`.
- Placement: mirrors the clamp in `useDropMenu.show` (`useDropMenu.js:29-40`), centred on the chip and with the flip above added. Rejected: reusing `useDropMenu` itself, which is built around `.mi` menu rows and radio stepping.
- Phone sheet: mirrors the sidebar sheet in `Sidebar.vue` (the `@media (max-width: 760px)` block, the `dk-sheet-in` keyframes in `app.css`) and `Scrim.vue`; `useMediaQuery('(max-width: 760px)')` picks the form.
- Filter: writes `filters.sprint` from `useBoardView`, which `useFilterUrl` and the saved view already follow.
- Focus: `useFocusTrap(container, active)` for the sheet, `useAnnounce().announce(text)` for the filter change.

Confidence is high on each piece. Comments in new and touched web code follow the JSDoc 3 style of `web/src/components/controls/Button.vue` (`@typedef Props`, `@type`, `@param`, `@returns`).

## Phase 1: Active sprint chip

### Task 1: Announce sprint file changes

**Files:** `internal/httpserver/server.go`, `internal/httpserver/events.go`, `internal/httpserver/events_test.go`

**Interfaces:**
- Consumes: `store.SprintCode(name string) (string, bool)` from `internal/store/sprint.go`; `cfg.TicketsDir()`; `api.Event{Kind, Code, Hash string}`.
- Produces: events `{"kind":"added"|"updated"|"removed","code":"SPRINT-0001","hash":""}`, with an empty hash as `removed` ticket events have.

- [x] **Step 1: Failing test** `TestEventsAnnounceSprintFileChanges` in `events_test.go`, following `TestEventsAnnounceEditsCommentsAndOtherWriters`: open a project, read `/api/v1/meta` so the first refresh runs, open `/api/v1/events`, read `retry: 2000`, then write `<TicketsDir>/sprints/SPRINT-0001-board-editing.md` with `name: Board editing` and `state: planned` frontmatter, read `/api/v1/tickets`, and expect `data: {"kind":"added","code":"SPRINT-0001"}`. Change the file's `state` to `active` with a later mtime (`os.Chtimes`), read again, expect `updated`. Remove it, read again, expect `removed`.
- [x] **Step 2: Run** `go test ./internal/httpserver -run TestEventsAnnounceSprintFileChanges` and see it time out on the first expected line.
- [x] **Step 3: Implement.** Add `sprints map[string]folder` beside `folders` on `Server`, guarded by `mu`. In `refresh`, after the ticket folders: read `filepath.Join(cfg.TicketsDir(), "sprints")` with `os.ReadDir` (a missing folder is an empty map), and for each file whose name `store.SprintCode` accepts, record `folder{path, files: 1, newest: modtime}`. When `s.sprints` was nil before this refresh, store it and announce nothing. Otherwise compare per code and publish `added`, `updated` or `removed`, sorted with `store.CodeLess`, after the ticket events.
- [x] **Step 4: Run** the test, then `go test ./...`; both pass.

### Task 2: Sprint data and live reload

**Files:** `web/src/composables/useSprints.js`, `web/src/composables/useLiveUpdates.js`, `web/src/composables/useSprintDays.js`, `web/tests/useSprints.test.js`, `web/tests/useSprintDays.test.js`

**Interfaces:**
- Consumes: `listSprints(): Promise<Sprint[]>` from `web/src/api/sprints.js`, where a sprint has `code`, `name`, `state`, `start`, `end`, `goal`, `done_points`, `scope_points`.
- Produces: `useSprints() -> { sprints, active, loadSprints, reloadSprints }`, where `active` is a `ComputedRef` of the sprint with `state === 'active'` or `null`, and `reloadSprints(): Promise<void>` always fetches and keeps the old list on failure.
- Produces: `sprintDays(sprint, today) -> { text, short, late, pace }` with `today` a `YYYY-MM-DD` string; `text` and `short` are `''` and `pace` is `null` when `start` or `end` is missing.
- Produces: `todayISO(date = new Date()) -> string`, the local calendar date as `YYYY-MM-DD`.

- [x] **Step 1: Failing tests.** `useSprintDays.test.js` for a sprint `{ start: '2026-10-29', end: '2026-11-11' }`:

```js
expect(sprintDays(s, '2026-10-28')).toEqual({ text: '14 days left', short: '14d', late: false, pace: 0 });
expect(sprintDays(s, '2026-10-29')).toEqual({ text: '13 days left', short: '13d', late: false, pace: 0 });
expect(sprintDays(s, '2026-10-31')).toEqual({ text: '11 days left', short: '11d', late: false, pace: 2 / 14 });
expect(sprintDays(s, '2026-11-10')).toEqual({ text: '1 day left', short: '1d', late: false, pace: 12 / 14 });
expect(sprintDays(s, '2026-11-11')).toEqual({ text: 'Ends today', short: 'today', late: false, pace: 13 / 14 });
expect(sprintDays(s, '2026-11-12')).toEqual({ text: '1 day over', short: '1d over', late: true, pace: 1 });
expect(sprintDays(s, '2026-11-13')).toEqual({ text: '2 days over', short: '2d over', late: true, pace: 1 });
expect(sprintDays({ start: '', end: '' }, '2026-10-31')).toEqual({ text: '', short: '', late: false, pace: null });
```

`useSprints.test.js` mocks `@/api/sprints.js`: `loadSprints` then `reloadSprints` calls `listSprints` twice; `active` returns the active sprint and `null` when none; a rejected reload keeps the previous list.
- [x] **Step 2: Run** `npm --prefix web test -- useSprintDays useSprints` and see both fail.
- [x] **Step 3: Implement** `sprintDays.js` with day differences computed from `Date.UTC` of the parsed parts, so a daylight saving change cannot shift a day. Days gone is today minus start, clamped to 0 and the length; length is end minus start plus one; past the end, `pace` is 1. Add `active` and `reloadSprints` to `useSprints.js`. In `useLiveUpdates.js`, call `reloadSprints()` through its own `useDebounce(..., 150)` in `onEvent`, and directly in `reloadAll`.
- [x] **Step 4: Run** the tests; they pass.

### Task 3: Chip, details, popover and sheet

**Files:** `web/src/components/shells/SprintChip.vue`, `web/src/components/shells/SprintDetails.vue`, `web/src/components/shells/AppBar.vue`, `web/src/styles/app.css`

**Interfaces:**
- Consumes: `useSprints() -> { active, loadSprints }`; `sprintDays(sprint, today)`; `todayISO()`; `useBoardView() -> { filters }`; `useAnnounce() -> { announce }`; `useMediaQuery(query) -> Ref<boolean>`; `useFocusTrap(container, active)`; `Button` with `variant` `primary` or `outline` and `size` `sm`; `IconTimer`.
- Produces: `<SprintChip />` with no props; `<SprintDetails :sprint :days />` emitting nothing.

- [x] **Step 1: `SprintDetails.vue`.** Markup and classes as in the mockup's `details()` function: the timer icon, an `h2` with the name in the serif face and heading color, a `.badge` with the code, the dates as "Oct 29 to Nov 11" (`toLocaleDateString(undefined, { month: 'short', day: 'numeric' })` on each date), the goal paragraph, the `.bar` with a `success` fill at `done_points / scope_points` (0 when the scope is 0) and the pace tick at `pace * 100%` (absent when `pace` is null), the line "<b>23</b> of 30 points done" with the days text (warning color and weight 600 when `late`), and the button. The button's `filtering` state is `filters.sprint` being exactly `[code]`; it reads "Show only its tickets" (`primary`) or "Show every ticket" (`outline`). A click sets `filters.sprint` to `[code]` or `[]` and announces "Showing only the tickets in <name>" or "Showing every ticket". The bar and tick carry `aria-hidden="true"`.
- [x] **Step 2: `SprintChip.vue`.** Calls `loadSprints()` once; renders nothing while `active` is null. The chip is a `<button class="chip">` with the timer icon, the name (hidden at 760 px and under), `done/scope` and the short days text (warning when late), `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`, and an `aria-label` of "Sprint <name>, <done> of <scope> points, <days text>". It takes the accent style (border and text `--accent`, background `--accent-soft`) while the filter is on. Clicking toggles the details. Desktop: a `Teleport` to `body` of a `div.popover` with `role="dialog"`, `aria-label="Sprint <name>"`, width 312 px, padding 16 px, `overflow: visible`, a `span.arrow`, and `SprintDetails`. Placement after `nextTick`: centre on the chip, `left = clamp(8, centre - width / 2, innerWidth - width - 8)`, `top = chip.bottom + 10`, or `chip.top - height - 10` with the arrow flipped (class `above`) when `height + 10` exceeds the room below and the room above is larger; the arrow's `left` is the chip's centre minus `left`, clamped to 18 px from each edge. Phone (`useMediaQuery('(max-width: 760px)')`): `Scrim` and a bottom sheet with a grabber, sheet padding 0 18 px 16 px plus the safe area, the `dk-sheet-in` animation, and `useFocusTrap` while open. Opening focuses the details' button. Escape (window capture listener, as in `useDropMenu.escape`), a mousedown outside the chip and the panel, a tap on the scrim, `focusout` leaving the popover on desktop, and a window resize close it; Escape and the scrim return focus to the chip. The details stay open after the button is clicked.
- [x] **Step 3: `AppBar.vue`.** Import `SprintChip` and place it between `<ReadOnlyBadge />` and `<LiveStatus />`.
- [x] **Step 4: `app.css`.** Add the popover and sheet classes to the reduced motion list.
- [x] **Step 5: Run** `npm --prefix web run lint`, `npm --prefix web test` and `npm --prefix web run build`; each exits 0.

### Testing

- [x] **Unit** · `web/tests/useSprintDays.test.js`: the days text, short form, lateness and pace for a 14-day sprint from before its start to two days past its end, and a sprint without dates. `web/tests/useSprints.test.js`: reload fetches again, `active` picks the active sprint or null, a failed reload keeps the list, a stale response is ignored. `web/tests/useLiveUpdates.test.js`: a live event and a reconnect reload the sprints. `web/tests/useSprintDetails.test.js`: the filter button toggles the Sprint filter. Vitest: 17 files, 106 passed.
- [x] **Feature** · `internal/httpserver/events_test.go` `TestEventsAnnounceSprintFileChanges`: `added`, `updated` and `removed` events with the sprint's code after the first refresh. `go test ./...` passes.
- [x] **Verification** · Spec VP-1 and VP-2 through the tests above; VP-3 and VP-4 through the Manual below. Verified 2026-10-31: lint, 106 tests, build, `go test ./...` and `go vet` green; Chromium driven at 1440 px and 390 px in both themes against the mockup (filter toggles with the popover kept open, Escape returns focus to the chip, Tab out closes it, no console errors); on a scratch project `sprint start` showed the chip, resolving a 3-point ticket showed `3/3`, `sprint complete` removed it, all without a reload.

##### Manual *(covers VP-3, VP-4)*

1. From `/storage/development/lioneil/diskette`, run `make build`, then `./diskette serve` in the foreground and open http://localhost:7700 at 1440 px wide.
2. The app bar shows a chip "Board editing 23/30 11d" between the read-only badge's place and Live status (the points as of 2026-10-31; later dates show fewer days).
3. Click the chip. A popover opens under it, inside the window, with its arrow on the chip, showing "Board editing", `SPRINT-0001`, "Oct 29 to Nov 11", the goal, the bar with its tick, "23 of 30 points done" and the days text. Focus is on "Show only its tickets".
4. Press Enter. The board shows only SPRINT-0001's tickets, the Sprint filter shows a count of 1, the chip takes the accent style, the button reads "Show every ticket", and the popover is still open.
5. Press Enter again. Every ticket shows, the chip's accent goes, and the popover is still open.
6. Press Escape. The popover closes and focus is on the chip. Click the chip, then click the board: the popover closes.
7. Switch the theme in Settings to dark and open the popover again: it matches the mockup's dark theme.
8. Narrow the window to 390 px. The chip reads "23/30 11d". Click it: the details rise as a bottom sheet over a scrim, and Tab stays inside the sheet. Tap the scrim: the sheet closes.
9. Stop the server with Ctrl+C.
10. Scratch project for VP-4: `rm -rf /tmp/dk-sprint && mkdir /tmp/dk-sprint && cd /tmp/dk-sprint && git init -q && /storage/development/lioneil/diskette/diskette init --key ABC && /storage/development/lioneil/diskette/diskette new "Cache the config" && /storage/development/lioneil/diskette/diskette sprint new "First sprint" --goal "Try the chip" && /storage/development/lioneil/diskette/diskette sprint add SPRINT-0001 ABC-0001`, then `/storage/development/lioneil/diskette/diskette serve --port 7701` in the foreground and open http://localhost:7701. No chip shows, and the console has no error.
11. In a second terminal in `/tmp/dk-sprint`, run `/storage/development/lioneil/diskette/diskette sprint start SPRINT-0001`. Within two seconds the chip appears without a reload.
12. Give the ticket points and resolve it: `/storage/development/lioneil/diskette/diskette edit ABC-0001 --points 3`, then `/storage/development/lioneil/diskette/diskette move ABC-0001 done`. The chip's points change to `3/3` without a reload.
13. Run `/storage/development/lioneil/diskette/diskette sprint complete SPRINT-0001`. The chip disappears without a reload.
14. Cleanup: stop the server with Ctrl+C and run `rm -rf /tmp/dk-sprint`.

## User Testing Guide

*Rehearsal: done by the user, as agreed for this session. The agent drove the same steps headless on 2026-10-31.*
*Needs you: every step; the agent runs the builds and tests beforehand.*

### Setup

1. The agent has run `make build` in `/storage/development/lioneil/diskette`, so `./diskette` is the current build.
2. Have a browser that can switch between 1440 px and 390 px wide (DevTools device mode).

### Walkthrough *(covers VP-3, VP-4)*

1. In `/storage/development/lioneil/diskette`, run `./diskette serve` in the foreground and open http://localhost:7700 at 1440 px.
2. The app bar shows "Board editing 23/30" and the days left, just before the Live status icon.
3. Click the chip: a popover opens under it with its arrow on the chip, showing the name, `SPRINT-0001`, "Oct 29 to Nov 11", the goal, the bar with its pace tick, "23 of 30 points done" and the days left.
4. Click "Show only its tickets": the board shows only the sprint's tickets, the chip turns accented, the button reads "Show every ticket", and the popover stays open.
5. Click "Show every ticket": every ticket is back, the chip's accent goes, and the popover stays open.
6. Press Escape: the popover closes and focus returns to the chip.
7. Switch to dark in Settings, open the popover again, and compare it with the mockup at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0033/progress/mockup/index.html` set to Dark.
8. Switch to 390 px: the chip reads "23/30" and the days. Tap it: the details rise as a bottom sheet over a scrim. Tap the scrim to close it.
9. Stop the server with Ctrl+C.
10. Make a scratch project: `rm -rf /tmp/dk-sprint && mkdir /tmp/dk-sprint && cd /tmp/dk-sprint && git init -q && /storage/development/lioneil/diskette/diskette init --key ABC && /storage/development/lioneil/diskette/diskette new "Cache the config" && /storage/development/lioneil/diskette/diskette sprint new "First sprint" --goal "Try the chip" && /storage/development/lioneil/diskette/diskette sprint add SPRINT-0001 ABC-0001`.
11. Run `/storage/development/lioneil/diskette/diskette serve --port 7701` there in the foreground and open http://localhost:7701: no chip.
12. In a second terminal in `/tmp/dk-sprint`: `/storage/development/lioneil/diskette/diskette sprint start SPRINT-0001`. The chip appears without a reload.
13. `/storage/development/lioneil/diskette/diskette edit ABC-0001 --points 3` and `/storage/development/lioneil/diskette/diskette move ABC-0001 done`: the chip reads `3/3`.
14. `/storage/development/lioneil/diskette/diskette sprint complete SPRINT-0001`: the chip disappears.

### Cleanup

1. Stop the scratch server with Ctrl+C.
2. `rm -rf /tmp/dk-sprint`
