# Preview the Start dialog's dates the way the server will record them

**Expected.** DEV-0052's spec, AC9, amended on 2026-11-21 by this bug: the Start dialog's dates and its "Begins in N days" count from the server's today, so the dialog shows the dates the start records. A planned sprint whose end is before its start, or before that today when it has no start, cannot start: Start is `aria-disabled`, its tooltip and the menu item's hint say "Ends before it starts", and a press opens no dialog. The review of this bug widened the block from sprints with no start: a sprint file edited by hand can end before it starts. The Decisions' Start button paragraph adds that the board reads today from the meta endpoint's `today` and reads the meta again when Start is pressed. The spec was silent on both, so it was amended. Joined on 2026-11-21: the active sprint's days left and pace tick, on the Planning page's card (DEV-0052's Decisions, Dates and days) and in the app bar chip (DEV-0033's Decisions, days left), count from the same server's today, and the chip reads the meta again when its details open. A board left open overnight also gets a fresh meta from `useLiveUpdates` (`reloadAll`, on a reconnect and on a return to the tab). Both specs were amended. Found by the guide's second rehearsal on 2026-11-21 and fixed here: a refused Start button never showed its tooltip, because `Button` gives an `aria-disabled` button `pointer-events: none`; DEV-0052's Decisions (Start button) state the tooltip, so the code broke the spec and the spec stays.

**Where.** `web/src/composables/useSprintActions.js` (`startReason`, `startFacts`, `start`), `web/src/composables/useSprintGroup.js` (`days`), `web/src/composables/useSprintChip.js` (`today`, `show`, the `active` watcher), and the meta endpoint, which has no today: `internal/httpserver/api.go` (`meta`) and `internal/api/api.go` (`Meta`).

## Code grounding

Layers: the server's API and the web board change. The CLI and the MCP tools need nothing: `diskette sprint start` and `sprint_start` call `StartSprint` (`internal/domain/sprints.go`), which fills the start from `s.Now()` on the same machine, so they already use the server's today. The MCP tools have no meta tool.

- Modify: `internal/api/api.go` (`Meta`): gains `Today string` with the JSON key `today`, after `CanWrite`, and a line in the struct's comment: the server's date as YYYY-MM-DD, the day `StartSprint` fills an unset start with.
  - Reuse: the date format `StartSprint` writes, `s.Now().Format("2006-01-02")` (`internal/domain/sprints.go`, `StartSprint`, and the same expression in `EditSprint`'s start check). No helper exists for it; the handler writes the same expression.
  - Tests: `internal/httpserver/api_test.go` (extend), bug.
- Modify: `internal/httpserver/api.go` (`meta`): sets `Today: s.svc.Now().Format("2006-01-02")` in the `api.Meta` literal.
  - Reuse: `s.svc.Now`, the service's clock (`internal/domain/service.go`, `Service.Now`), which a test sets to a fixed time.
  - Tests: a new `TestMetaGivesTheServersToday` in `internal/httpserver/api_test.go`: with `svc.Now` set to 2026-11-03 06:00 in a zone 14 hours east of UTC, which is still Nov 2 in UTC, `/api/v1/meta` answers `"today": "2026-11-03"`, the server's own calendar day.
- Modify: `web/src/api/meta.js` (the `Meta` typedef): gains `@property {string} today - The server's date as YYYY-MM-DD, the day a sprint start fills in.`
  - Docs: JSDoc only; no wiki or README page lists the meta fields (searched `docs/wiki`, `README.md`).
- Modify: `web/src/composables/useMeta.js`: a module-level computed `today`, `meta.value?.today ?? todayISO()`, the server's date with the browser's as the fallback while the meta has none, declared and returned beside `canWrite`, the value it mirrors as state derived from the meta. The `useMeta` doc comment's `@returns` gains it.
  - Reuse: `todayISO` from `useSprintDays` (`web/src/composables/useSprintDays.js`).
  - Composable state: module level, as `canWrite` is.
  - Tests: covered through `web/tests/useSprintActions.test.js`.
- Modify: `web/src/composables/useSprintActions.js`:
  - Reads `today` and `loadMeta` from `useMeta` (`web/src/composables/useMeta.js`).
  - `startReason`: after the active-sprint reason, returns `'Ends before it starts'` when the sprint has an `end` and `daysBetween(start || today, end) < 0`, the same check `StartSprint` makes after it fills an unset start. The active-sprint reason keeps precedence. `CreateSprint` and `EditSprint` (`internal/domain/sprints.go`) refuse an end before a set start, but a sprint file edited by hand can hold one, and `diskette check` accepts it.
  - `startFacts`: reads `today.value` in place of `todayISO()`.
  - `start`: after the existing `if (startReason.value || busy.value) return;`, awaits `loadMeta(true)` with a `catch` that keeps the last meta (a failed fetch leaves `meta` as it was, `fetchMeta` in `useMeta.js`), then returns when `startReason.value` is set, before `ask`. Because a stale `today` can only be earlier than the server's real date, a reason can only appear after the fetch, never disappear. A second press while the fetch runs opens one dialog: `ask` settles the earlier request with false (`web/src/composables/useConfirmDialog.js`, `ask`).
  - The doc comment of `useSprintActions` and of `startFacts` say the dates count from the server's today, fetched again on a press, and that an end before it blocks the start.
  - Reuse: `todayISO`, `daysBetween` and `addDays` from `useSprintDays` (`web/src/composables/useSprintDays.js`), already destructured. The `useSprintChip` composable (`web/src/composables/useSprintChip.js`) reads its `today` again when its details open, the same rule as reading the meta again on a press.
  - Composable state: none added; `pending` stays module level. Storage: none. Icons: none.
  - Shared defaults: `useSprintActions` has two callers, `SprintGroup.vue` (`:reason="startReason"` on the Start button) and `useSprintMenu.js` (`disabled` and `hint` from `startReason`); both show any reason string already, so neither changes.
  - Tests: `web/tests/useSprintActions.test.js` (extend), bug. The `getMeta` mock returns the meta the `load` helper sets (the same `columns`) plus a `today`, so the fetch on a press keeps the done column resolved. The tests that call `start()` and then `confirm.confirm()` at once wait for the dialog's request first, since the press now fetches before it asks.
- Modify: `internal/httpserver/server_test.go` (`TestMetaDescribesTheProject`): pins `svc.Now` and expects `"today"` in the whole meta body it compares.
- Modify: `web/src/composables/useSprintGroup.js` (`days`): `sprintDays(current, today.value)` with `today` from `useMeta`, in place of `todayISO()`. The computed then follows the meta, so a refetch moves the card to the new day.
  - Reuse: `today` from `useMeta` (`web/src/composables/useMeta.js`), as `useSprintActions` reads it.
  - Docs: the composable's doc comment says the days count from the server's today.
  - Tests: `web/tests/useSprintGroup.test.js` (extend), bug.
- Modify: `web/src/composables/useSprintChip.js`: the local `today` ref and its two `todayISO()` assignments go; `days` reads `today` from `useMeta`. `show` calls `loadMeta(true)` with a `catch` that keeps the last meta, without awaiting it, so the details open at once and move to the new day when the meta answers. The `active` watcher, created per call on shared state, keeps only its `close` and `place` work and refetches nothing: a refetch there would be shared work in a per-call watcher, and would send a meta request on every live event. A board left open overnight gets a fresh meta from `useLiveUpdates.reloadAll`, which calls `loadBoard({ fresh: true })` on a reconnect and when the tab comes back after a while away.
  - Reuse: `today` and `loadMeta` from `useMeta`; the press on Start in `useSprintActions` (`start`) refetches the same way.
  - Composable state: none added; no watcher added.
  - Tests: new `web/tests/useSprintChip.test.js`, bug: the chip's `days` and `label` count from the meta's `today`, and opening the details refetches the meta. The composable is run inside an `effectScope`, or mounted in a small host component as `web/tests/useSprintGroup.test.js` or the other composable tests do, whichever the existing tests use for a composable with `onScopeDispose`.
- Modify: `web/src/components/controls/Button.vue` (styles): `pointer-events: none` stays on `.button:disabled` and leaves `.button[aria-disabled='true']`, so a refused button keeps its pointer events and its `title` shows on hover. The hover and press feedback (the variant `:hover` and `:active` rules and the `::before` press) does not apply to an `aria-disabled` button, so hovering or pressing it changes nothing on screen; `cursor: default` and the dimmed opacity stay.
  - Reuse: `BodyEditor.vue` already gives its refused tools pointer events back for the same reason (the `.body-editor-tool[aria-disabled='true']` rules); the atom now does it for every button.
  - Shared defaults: the `Button` callers that set `aria-disabled` are `SprintGroupAction.vue` (Start and Complete, whose `start` and `complete` handlers in `useSprintActions.js` return on a reason or while busy) and `BodyEditor.vue` (the toolbar tools, which `run` ignores when they cannot run). Clicks and Enter now reach both handlers, which already ignore them. BodyEditor's `pointer-events: auto` rule becomes redundant and goes, with the sentence of its comment that explains it; its hover and press resets stay only where its look still differs from the atom's.
  - Tests: no practical automated test: happy-dom applies no CSS, so pointer events and hover are checked in Chrome and recorded as Reproduced and Re-tested.
- Test: `web/tests/useSprintMenu.test.js` (extend), peripheral: the Start item is disabled with the hint "Ends before it starts" for a planned sprint with no start and an end before the meta's today.

Props, tier and composition, classes and events do not apply: no component, prop, class or event changes.

## Root cause

The dialog's preview and the block are computed in the browser, apart from the server's rules:

```js
const startReason = computed(() => {
  const other = active.value;
  return other && other.code !== toValue(sprint).code ? `Complete ${other.code} first` : '';
});
```

```js
const startFacts = (planned, scope) => {
  const today = todayISO();
  const first = planned.start || today;
  const last = planned.end || addDays(first, 13);
  const length = daysBetween(first, last) + 1;
  ...
```

`todayISO()` is the browser's local date. `StartSprint` fills an unset start with the server's local date and refuses an end before the start:

```go
start := d.Get("start")
if start == "" {
	start = s.Now().Format("2006-01-02")
	d.SetTime("start", start)
}
...
if end := d.Get("end"); end < start {
	return fail.New(fail.Validation, "end "+end+" is before start "+start, "")
}
```

So a sprint with no start and an end before today previews "Nov 2 to Oct 30" and "-2 days", and `startReason` lets the press through to a refusal. When the browser and the server are on different calendar days, the previewed start is not the one written. The meta endpoint carries no date, so the board has no way to know the server's day.

## Fix

- Server: `api.Meta` gains `Today string` with the JSON key `today`, and the `meta` handler sets it:

  ```go
  m := api.Meta{..., CanWrite: s.canWrite(r), Today: s.svc.Now().Format("2006-01-02")}
  ```

- Web, `useMeta.js`: a module-level `today` beside `canWrite`, returned by `useMeta`:

  ```js
  const today = computed(() => meta.value?.today ?? todayISO());
  ```

- Web, `useSprintActions.js`:

  ```js
  const { today, loadMeta } = useMeta();

  const startReason = computed(() => {
    const planned = toValue(sprint);
    const other = active.value;
    if (other && other.code !== planned.code) return `Complete ${other.code} first`;
    if (planned.end && daysBetween(planned.start || today.value, planned.end) < 0) return 'Ends before it starts';
    return '';
  });
  ```

  `startFacts` reads `today.value`. `start` fetches the meta before it asks:

  ```js
  const start = async () => {
    if (startReason.value || busy.value) return;
    await loadMeta(true).catch(() => {});
    if (startReason.value || busy.value) return;
    ...
  ```

## Verification

- [x] Failing test first: the cases below join `web/tests/useSprintActions.test.js`, `web/tests/useSprintMenu.test.js` and `internal/httpserver/api_test.go`, and run with:

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useSprintActions.test.js tests/useSprintMenu.test.js
  cd /storage/development/lioneil/diskette
  go test ./internal/httpserver/ -run TestMetaGivesTheServersToday
  ```

  - `blocks a sprint with no start whose end is before today`: the meta's `today` is `2026-11-02`, a planned sprint with no start and `end: '2026-10-30'`: `startReason` is "Ends before it starts", and `start()` opens no dialog and sends nothing. Record Failure seen.
  - `lets a sprint with no start end today`: the same with `end: '2026-11-02'`: `startReason` is empty, and the dialog's Length reads "1 day".
  - `previews the server's today`: the browser's clock at 2026-11-02 09:00 and the meta's `today` `2026-11-03`, a sprint with no dates: the Dates fact reads "Nov 3 to Nov 16" with "Set when it starts". Record Failure seen.
  - `reads the server's today again when Start is pressed`: the meta set with `today: '2026-11-02'` and the `getMeta` mock answering `today: '2026-11-03'`: the Dates fact reads "Nov 3 to Nov 16".
  - `opens no dialog when the fresh today blocks the start`: the meta set with `today: '2026-10-30'`, the mock answering `today: '2026-11-02'`, a sprint with no start and `end: '2026-10-31'`: `start()` opens no dialog, and `startReason` then reads "Ends before it starts".
  - `keeps the active sprint's reason first`: an active sprint and a planned one with no start and a past end: the reason is "Complete SPRINT-0002 first".
  - `blocks a sprint whose end is before its start`: the meta's `today` is `2026-11-02`, a planned sprint with `start: '2026-11-10'` and `end: '2026-11-05'`: `startReason` is "Ends before it starts", and `start()` opens no dialog and sends nothing. Record Failure seen.
  - `asks with the last meta when the fetch fails`: the meta set with `today: '2026-11-03'` and the `getMeta` mock rejecting: `start()` still opens the dialog, with the Dates fact "Nov 3 to Nov 16". Record Failure seen with the `catch` on `loadMeta` removed.
  - `opens one dialog for two presses during the fetch`: two `useSprintActions` for the same sprint press Start before the fetch answers; after one confirm, `startSprint` is called once.
  - In `useSprintMenu.test.js`: the Start item for a planned sprint with no start and a past end is disabled with the hint "Ends before it starts".
  - `TestMetaGivesTheServersToday`: `/api/v1/meta` answers `today` as the service clock's own calendar day, at an instant where that day differs from UTC's. Record Failure seen.
  - Failure seen: TestMetaGivesTheServersToday: `meta["today"] != "2026-11-03"` (the response had no `today`), before the fix. Now passes.
  - Failure seen: blocks a sprint with no start whose end is before today: expected '' to be 'Ends before it starts', before the fix. Now passes.
  - Failure seen: previews the server's today: expected "Nov 2 to Nov 15" to equal "Nov 3 to Nov 16", before the fix. Now passes.
  - Failure seen (review fixes): blocks a sprint whose end is before its start: `expect(startReason.value).toBe('Ends before it starts')` received '', with the block limited to sprints with no start. Now passes.
  - Failure seen (review fixes): asks with the last meta when the fetch fails: `expect(confirm.request.value).not.toBeNull()`, with the `catch` on `loadMeta(true)` removed and then restored. Now passes.
- [x] Failing test first, for the card and the chip:

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useSprintGroup.test.js tests/useSprintChip.test.js
  ```

  - `counts the active sprint's days from the server's today` in `useSprintGroup.test.js`: the browser's clock at 2026-11-02 09:00, the meta's `today` `2026-11-03`, an active sprint 2026-11-03 to 2026-11-16: the days text reads "13 days left". Record Failure seen.
  - `counts the chip's days from the server's today` in `useSprintChip.test.js`: the same clock, meta and sprint: `days.text` reads "13 days left" and the label ends in ", 13 days left". Record Failure seen.
  - `keeps the last meta when the read on opening fails`: the meta set with `today: '2026-11-03'` and `getMeta` rejecting: after the chip opens, `days.text` still reads "13 days left" and no rejection is unhandled. Record Failure seen with the `catch` removed.
  - `reads the meta again when the details open`: the meta set with `today: '2026-11-03'` and `getMeta` answering `today: '2026-11-04'`: after the chip opens and the fetch answers, `days.text` reads "12 days left". Record Failure seen.
  - Failure seen: counts the active sprint's days from the server's today: expected '14 days left' to be '13 days left', before the fix. Now passes.
  - Failure seen: counts the chip's days from the server's today: expected '14 days left' to be '13 days left', before the fix. Now passes.
  - Failure seen: reads the meta again when the details open: expected '14 days left' to be '12 days left', before the fix. Now passes.
  - Failure seen: keeps the last meta when the read on opening fails: with the `catch` in `refreshToday` removed, vitest reports one unhandled rejection ("offline") and exits non-zero; restored, the file passes.
- [x] Repro: the ticket's steps to reproduce, run again in Chrome on a scratch project: Start on a sprint with no start and an end before today is disabled with "Ends before it starts", and with the server under a time zone on another day the dialog shows the server's today.
  - at b898970, the guide's rehearsal in headless Chrome, server under `Etc/GMT+12` (Nov 20) and the machine on Nov 21: "Past end" (no start, end Nov 10) and "Inverted" (Dec 10 to Dec 5) show Start `aria-disabled` with the title and description "Ends before it starts", and a press opens no dialog; the menu item is disabled with the same tooltip, also in the 390 px bottom sheet.
- [x] Happy path still works: a sprint with no dates previews today and 13 days on with "Set when it starts" and starts with those dates; a sprint with a start ahead shows "Begins in N days"; while another sprint is active the reason reads "Complete SPRINT-0002 first".
  - same run: "No dates" previews "Nov 20 to Dec 3", "Set when it starts", "14 days" (the server's day, the machine on Nov 21) and starts with start 2026-11-20, end 2026-12-03 in `diskette sprint list`; "Ahead" shows "Begins in 3 days"; with SPRINT-0002 active, "Past end" reads "Complete SPRINT-0002 first".
- [x ] Repro, for the card and the chip: with the server a day off the machine, the chip and the card count the days left from the server's today.
  - at ea2e5e1, the guide's third drive in headless Chrome, server under `Etc/GMT+12` (Nov 20) and the machine on Nov 21: after SPRINT-0002 started for Nov 20 to Dec 3, the chip's name and title read "SPRINT-0002 No dates, 0 of 0 points, 13 days left", the card shows "13 days left", and the chip's details read "13 days left".
- [x] Refused button hover, in headless Chrome on a scratch project:
  - Reproduced: before the fix, hovering Start on "Past end" at /planning: `elementFromPoint` is a `div`, the button has `pointer-events: none` from `.button[aria-disabled='true']` in `Button.vue`, and the title "Ends before it starts" never shows.
  - Re-tested: at 1ecc43f the Start button is under the mouse with the title "Ends before it starts"; its background, color, box-shadow, filter and `::before` opacity are the same at rest, hovered and pressed; a click opens no dialog; a refused BodyEditor tool ("Bulleted list") keeps its look and title on hover.
  - No practical test: happy-dom applies no CSS.
- [x] Regression test passes, with the card, the chip and the button:

  ```
  cd /storage/development/lioneil/diskette
  go test ./...
  cd web
  npx vitest run
  npm run lint
  npm run lint:rules
  npm run build
  ```
  - at b898970: `go test -count=1 ./...` exit 0; vitest 175 files, 1800 tests passed; `npm run lint` exit 0; `npm run lint:rules` 247 pass, 0 fail; `npm run build` exit 0.
  - at ea2e5e1: `gofmt -l .` empty; `go vet ./...`, `go build ./cmd/diskette` and `go test -count=1 ./...` exit 0; vitest 176 files, 1804 tests passed; `npm run lint` exit 0; `npm run lint:rules` 247 pass, 0 fail; `npm run build` exit 0.

## User Testing Guide

*Rehearsed 2026-11-21: driven once at b898970 (12 of 12), then in full at 754f090 after the card and chip joined: step 8 reworded (the chip is an icon, named with its days) and steps 1, 3 and 9 failed on a build bug (a refused Start showed no tooltip on hover), fixed in `Button`; driven in full again at ea2e5e1, 13 of 13 steps passing.*
*Needs you: nothing.*

### Setup

1. Build the branch:

   ```
   cd /storage/development/lioneil/diskette
   make build
   ```

2. Pick a time zone for the server that is on another calendar day than this machine. Print this machine's date and the date in two far zones:

   ```
   date +%F
   TZ=Etc/GMT+12 date +%F
   TZ=Etc/GMT-14 date +%F
   ```

   Use the zone whose date differs from the first line as `Z` (from midnight to 8 pm Manila time it is `Etc/GMT+12`, from 6 pm to midnight `Etc/GMT-14`):

   ```
   Z=Etc/GMT+12
   ```

3. Make a scratch project with four planned sprints: one with no start and an end before today, one with no dates, one starting three days after the server's today, and one whose file is edited by hand to end before it starts:

   ```
   rm -rf /tmp/start-dates
   mkdir /tmp/start-dates
   cd /tmp/start-dates
   git init -q
   D=/storage/development/lioneil/diskette/diskette
   $D init --key ST --name Start
   $D new "First"
   $D sprint new "Past end" --end 2026-11-10
   $D sprint new "No dates"
   $D sprint new "Ahead" --start $(TZ=$Z date -d '+3 days' +%F)
   $D sprint add SPRINT-0002 ST-0001
   $D sprint new "Inverted" --start 2026-12-10 --end 2026-12-20
   sed -i 's/^end: .*/end: 2026-12-05/' docs/dev/sprints/SPRINT-0004-inverted.md
   ```

4. Run the board in the foreground under that zone (Ctrl+C stops it):

   ```
   TZ=$Z $D serve --port 7759
   ```

### Walkthrough

1. Open http://localhost:7759/planning at 1440 px. Hover Start on "Past end" (SPRINT-0001): the tooltip reads "Ends before it starts". Press it: no dialog opens.
2. Open the ⋯ menu of "Past end": the Start item is disabled, and hovering it shows the tooltip "Ends before it starts". Press Escape.
3. Hover Start on "Inverted" (SPRINT-0004), which reads Dec 10 to Dec 5: the tooltip reads "Ends before it starts". Press it: no dialog opens.
4. Narrow the window to 390 px, scroll to "Inverted" and open its ⋯ menu: the menu opens as a bottom sheet with its Start item disabled. Press Escape and widen the window to 1440 px again.
5. Press Start on "No dates" (SPRINT-0002): the dialog's Dates read the server's today to 13 days on, with "Set when it starts", and Length reads "14 days". The first date is the server's, one day off this machine's. In a second terminal, set `Z` to the zone from Setup step 2 and print the server's date to compare:

   ```
   Z=Etc/GMT+12
   TZ=$Z date '+%b %-d'
   ```

   Press Cancel.
6. Press Start on "Ahead" (SPRINT-0003): the Dates note reads "Begins in 3 days". Press Cancel.
7. Press Start on "No dates" again and press Start sprint: the toast reads "Started SPRINT-0002, 0 points committed" and the group moves to the top. In the second terminal, check that the start it recorded is the date step 5 showed:

   ```
   cd /tmp/start-dates
   /storage/development/lioneil/diskette/diskette sprint list
   ```

8. Read the days left of the sprint just started: hover the timer icon in the app bar, the active sprint's chip, and its tooltip reads "SPRINT-0002 No dates, 0 of 0 points, 13 days left". The "No dates" card shows "13 days left" beside its progress bar. Both count from the server's today; the machine's date would give one day off. Click the chip: its details read "13 days left". Press Escape.
9. Hover Start on "Past end": with SPRINT-0002 active, the tooltip now reads "Complete SPRINT-0002 first".

### Cleanup

1. Stop the server with Ctrl+C and run:

   ```
   rm -rf /tmp/start-dates
   ```
