# Show only recent work in the board's Done column

Ticket: DEV-0057. Spec: `DEV-0057-spec-show-only-recent-work-in-the-board-s-done-column.md` beside this file. Mockup, approved 2026-11-03: `progress/mockup/index.html` beside this file (open it with `file://`; its switches show each state).

The board's resolved lanes (Done today) show only the tickets resolved since the active sprint started, or, by a setting, in the last 14 days. The lane's count reads "8 of 28" while older tickets are hidden, and "Show all done" at the lane's foot shows the rest until the page reloads. Search and the filters still find every ticket. Browser only: no request, server, CLI, MCP or file change.

## Global Constraints

- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind. No ticket code, phase, task, Acceptance Criterion, spec or `docs/` path in code, comments, test names or commit subjects. Use `feat(web): ...`, `refactor(web): ...`, `test(web): ...` and `docs: ...`.
- Comments and JSDoc are plain sentences in the style of the surrounding file, JSDoc 3 tags (`@typedef Props` with `@type`, `@param`, `@returns`, `@type` on refs), with no em dash, no en dash and no negative parallelism. New CSS classes use whole words (`dk-done-toggle`, never `dk-dt`).
- Exact strings, with `<lane>` the column title lowercased ("done"):
  - count while tickets are hidden: `8 of 28`, accessible name `8 of 28 <lane> tickets shown`;
  - foot button: `Show all <lane>` and `Show recent only`;
  - announcements: `Showing all 28 <lane> tickets` and `Showing 8 recent <lane> tickets`;
  - empty lane: `Nothing done this sprint yet.` (window from the active sprint), `Nothing done in the last 14 days.` (14-day window), `Nothing here.` (no done tickets), `No tickets match the filters.` (filtering, unchanged);
  - Settings: section `Board`; description `Which tickets the Done column shows. Remembered in this browser. The button at the foot of the column shows the rest.`; radio group legend `Done column`; radios `Active sprint` and `Last 14 days`; hint under Active sprint `Falls back to the last 14 days when no sprint is active.`
  - foot button icons: Lucide `eye` beside `Show all <lane>`, `eye-off` beside `Show recent only`, 16 px, starting at the same left edge as New ticket's `plus` icon.
- Storage key: `PREFERENCES.done = 'diskette.board.done'`, holding the string `sprint` or `days`.
- The window is 14 days, fixed.
- The server, the CLI, MCP and the API are unchanged.

## Code grounding

- Modify: `web/src/preferences.js:4-27`: add the `done` key with its comment.
- Create: `web/src/composables/useDoneWindow.js`: the setting, `showAll`, `DAYS`, `windowStart`, `source`, `isRecent`.
- Modify: `web/src/composables/useBoardView.js:77-81` (`groupByColumn`) and `:121-123` (`viewColumns`): add `filtering`, apply the window to resolved columns, return `total` and `hidden` per column; export `filtering`.
- Modify: `web/src/composables/useBoardFilters.js:65-66`: take `filtering` from `useBoardView` in place of its own computed; `anyMenuFilter` stays.
- Modify: `web/src/components/board/KanbanColumn.vue`: the "of" count, the foot button, the empty copy, the announcement.
- Modify: `web/src/components/board/KanbanBoard.vue`: call `loadSprints()` once when it mounts.
- Create: `web/src/components/icons/IconEye.vue`, `web/src/components/icons/IconEyeOff.vue`: the Lucide `eye` and `eye-off` icons, mirroring `IconPlus.vue`.
- Modify: `web/src/components/settings/SettingsModal.vue`: the Board section with the Done column radio group.
- Modify: `README.md:5`: one sentence on the Done column.
- Test: `web/tests/useDoneWindow.test.js` (new), `web/tests/useBoardViewDone.test.js` (new), `web/tests/KanbanColumn.test.js` (new), `web/tests/SettingsModal.test.js` (new); `web/tests/useBoardView*.test.js` pass unchanged.

## Confidence

- High. Each ticket from `/api/v1/tickets` carries `resolved` (`internal/api/api.go:22`), and each column in `/api/v1/meta` carries `resolved` and `hidden` (`internal/api/api.go:139-143`), so `useBoard().columns` already tells which lanes are resolved. The active sprint is `useSprints().active` (`web/src/composables/useSprints.js:13`), already loaded by the sprint chip (`web/src/composables/useSprintChip.js:217`) and reloaded on live updates (`web/src/composables/useLiveUpdates.js:59-63`). A sprint's `start` is a `YYYY-MM-DD` date (`internal/domain/sprints.go:373-376`).
- Drops need no change: `useLaneSortable` (`web/src/composables/useLaneSortable.js:31-46`) places a drop with `dropPosition` between the shown cards around it, which already copes with cards hidden by search.
- Rejected: a server query (search and filters must see every ticket) and CSS hiding (the lane counts and card keys would step over unseen cards). Rejected: the foot button inside `.kcol-body`, which is a `role="list"` whose children are list items.
- Untested at plan time: whether the lane's `max-height: 100%` leaves room for a second foot button at 390 px with the lane full; the browser run in Task 2.5 settles it.

## Phase 1: Mockup

### Task 1.1: Static mockup of the Done lane and the Settings row

**Files:**
- Create: `docs/dev/in-progress/DEV-0057/progress/mockup/index.html`, `docs/dev/in-progress/DEV-0057/progress/mockup/styles/imago-tokens.css`, `docs/dev/in-progress/DEV-0057/progress/mockup/styles/imago-components.css` (the `progress/` folder is ignored by git, so nothing is committed)

- [x] **Step 1: Copy the styles.** Copy `web/src/styles/imago-tokens.css` and `web/src/styles/imago-components.css` into the mockup's `styles/` folder.
- [x] **Step 2: Build the page.** Mirror the frame of `docs/dev/done/DEV-0085/progress/mockup/index.html`: the same mockup control bar (`.mk-controls` fieldsets of radio switches), the address bar, and the app frame with the app bar, the sidebar and the board header as the board draws them today (`web/src/components/board/BoardToolbar.vue`, `KanbanColumn.vue`, `KanbanCard.vue`, `web/src/components/sidebar/Sidebar.vue`). Lanes Backlog, Todo, In progress, Review and Done hold realistic cards. Switches:
  - Width: 1440 and 390 (the 390 frame shows the board with the Done lane in view, snapped to it).
  - Theme: light and dark (`data-theme` on the frame).
  - Done lane: Recent (8 cards, count `8 of 28`, foot `Show all done` above `New ticket`), All (28 cards, count `28`, foot `Show recent only`), Empty window (no cards, body `Nothing done this sprint yet.`, count `0 of 28`, foot `Show all done`), Filtering (search `login` in the header, 2 matching done cards of which one is old, count `2`, no toggle).
  - Settings: closed or open. Open shows the Settings modal (`web/src/components/settings/SettingsModal.vue`) with Appearance, then the new Board section: description, a card with the `Done column` row, the `Active sprint` / `Last 14 days` radio group, `Active sprint` checked, with the hint `Falls back to the last 14 days when no sprint is active.` under it, then This board.
  - The foot button is a ghost small button (`.btn.ghost.sm`) in `--text-dim` like `.dk-new-ticket`, full lane width at 390.
  - A `.mk-note` under the stage lists the strings and the keyboard path (Tab after the last card reaches the toggle, then New ticket).
- [x] **Step 3: Check it.** Open it with `file://` in a headless browser at both widths and both themes, confirm no sideways scroll at 390, and save screenshots under `progress/mockup/shots/`.
- [x] **Step 4: Hand it to the user** with its absolute path and wait for approval. Fold their changes into the mockup, then into the exact strings listed under Global Constraints, before Phase 2.

### Testing

- [x] **Unit** · N/A: a static page with no logic.
- [x] **Feature** · N/A: the mockup is reviewed by eye.
- [x] **Verification** · the user approved the mockup (record the date in the spec's opening line).

##### Manual

N/A: the user's review of the mockup is this phase's check.

## Phase 2: The window on the board (3 points)

### Task 2.1: `useDoneWindow` and its storage key

**Files:**
- Create: `web/src/composables/useDoneWindow.js`
- Modify: `web/src/preferences.js:4-27`
- Test: `web/tests/useDoneWindow.test.js`

**Interfaces:**
- Consumes: `useSprints()` returning `{ active: ComputedRef<{ start: string } | null>, sprints: Ref<object[]>, ... }`, with `active` the sprint whose `state` is `active`; `PREFERENCES` from `@/preferences.js`.
- Produces: `useDoneWindow()` returning `{ setting: Ref<'sprint' | 'days'>, showAll: Ref<boolean>, DAYS: 14, source: ComputedRef<'sprint' | 'days'>, windowStart(now: number) => number, isRecent(ticket: { resolved?: string }, start: number) => boolean }`.

- [x] **Step 1: Write the failing tests.** `useDoneWindow.test.js`, `// @vitest-environment happy-dom`, loading fresh modules with `vi.resetModules()` before each case as `web/tests/useBoardViewLanes.test.js` does, and seeding `useSprints().sprints.value`:
  - With empty storage, `setting.value` is `'sprint'`; with `localStorage['diskette.board.done'] = 'days'` it is `'days'`; with `'weekly'` it is `'sprint'`; with `localStorage.getItem` throwing it is `'sprint'`.
  - Setting `setting.value = 'days'` writes `'days'` to `diskette.board.done` after `nextTick`; a throwing `setItem` leaves the ref changed and throws nothing.
  - With an active sprint `{ state: 'active', start: '2026-11-01' }` and `'sprint'`, `windowStart(Date.now())` equals `new Date(2026, 10, 1).getTime()` and `source.value` is `'sprint'`.
  - With `'days'`, or with `'sprint'` and no active sprint, `windowStart(now)` equals `now - 14 * 86400000` and `source.value` is `'days'`.
  - `isRecent`: true for `resolved` exactly at `start` and after it; false a millisecond before; false for a ticket with no `resolved`; false for `resolved: 'not a date'`.
  - `showAll.value` starts `false`.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/useDoneWindow.test.js` fails: the module does not exist.
- [x] **Step 3: Implement.** Add to `PREFERENCES`, after `lanes`:

```js
  // which done tickets the board's resolved lanes show: sprint or days
  done: 'diskette.board.done',
```

  Write `useDoneWindow.js` with module-level `setting` (restored once on load, then a `watch` that writes it back inside `try`), `showAll = ref(false)`, and:

```js
const DAYS = 14;
const DAY = 86400000;
const { active } = useSprints();

const source = computed(() => (setting.value === 'sprint' && active.value?.start ? 'sprint' : 'days'));

// Local midnight of the active sprint's first day, or DAYS before now.
function windowStart(now) {
  if (source.value === 'sprint') {
    const [year, month, day] = active.value.start.split('-').map(Number);
    return new Date(year, month - 1, day).getTime();
  }
  return now - DAYS * DAY;
}

function isRecent(ticket, start) {
  const at = Date.parse(ticket.resolved ?? '');
  return !Number.isNaN(at) && at >= start;
}
```

  JSDoc on each export, `@type` on the refs.
- [x] **Step 4: Run them, watch them pass.** Same command.
- [x] **Step 5: Commit.** `git add -A web && git commit -m "feat(web): window of recent done tickets"`.

### Task 2.2: The window in the board's columns

**Files:**
- Modify: `web/src/composables/useBoardView.js:77-81`, `:121-123`, and its returned object
- Modify: `web/src/composables/useBoardFilters.js:65-66`
- Test: `web/tests/useBoardViewDone.test.js`

**Interfaces:**
- Consumes: `useDoneWindow()` returning `{ showAll: Ref<boolean>, windowStart(now: number) => number, isRecent(ticket, start: number) => boolean, ... }`; `useBoard()` returning `{ columns: ComputedRef<{ name: string, resolved: boolean, hidden: boolean }[]>, tickets: Ref<object[]> }`.
- Produces: `useBoardView()` additionally returning `filtering: ComputedRef<boolean>`; `viewColumns` items become `{ name: string, tickets: object[], total: number, hidden: number }`.

- [x] **Step 1: Write the failing tests.** `useBoardViewDone.test.js`, fresh modules per case, seeding `useMeta().meta.value = { dir: '/work/a', columns }` with columns `todo` (resolved false), `done` (resolved true) and `archived` (resolved true, hidden true), `useBoard().tickets.value`, and an active sprint starting `2026-11-01` in `useSprints().sprints.value`; `vi.useFakeTimers()` with the time at `2026-11-03T12:00:00`:
  - Done holds D1 resolved `2026-11-02T09:00:00`, D2 resolved `2026-10-20T09:00:00`, D3 with no `resolved`: the done column's `tickets` is `[D1]`, `total` 3, `hidden` 2.
  - Todo's tickets are all shown and its `hidden` is 0.
  - `archived` is absent from `viewColumns`.
  - Setting `useBoardView().text.value = 'D2'` makes the done column `[D2]` with `hidden` 0; so does `filters.priority = ['Medium']` with D2 the only Medium ticket; `filtering.value` is true in both.
  - `useDoneWindow().showAll.value = true` gives `[D1, D2, D3]` with `hidden` still 2.
  - With `useDoneWindow().setting.value = 'days'`, D2 (14 days and 3 hours old) is hidden and a ticket resolved `2026-10-21T09:00:00` is shown.
  - `useBoardFilters().filtering.value` equals `useBoardView().filtering.value` with text, with a filter and with neither.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/useBoardViewDone.test.js` fails: `total` and `hidden` are undefined.
- [x] **Step 3: Implement.** In `useBoardView.js` add `const filtering = computed(() => text.value.trim() !== '' || Object.keys(DEFAULT_FILTERS).some((k) => filters[k].length));` after `sort`, and change the grouping:

```js
// recent is null while the board is filtering, so every match shows whatever its age.
function groupByColumn(tickets, columns, recent, showAll) {
  return columns
    .filter((c) => !c.hidden)
    .map((c) => {
      const all = tickets.filter((t) => t.column === c.name);
      const kept = recent && c.resolved ? all.filter(recent) : all;
      return { name: c.name, tickets: showAll ? all : kept, total: all.length, hidden: all.length - kept.length };
    });
}

const viewColumns = computed(() => {
  const start = windowStart(Date.now());
  const recent = filtering.value ? null : (t) => isRecent(t, start);
  const sorted = sortTickets(filterTickets(tickets.value, text.value, filters), sort);
  return groupByColumn(sorted, columns.value, recent, showAll.value);
});
```

  Return `filtering` from `useBoardView()`. In `useBoardFilters.js` take `filtering` from `useBoardView()` and delete its own `filtering` computed; `anyMenuFilter` stays for its other callers.
- [x] **Step 4: Run them, watch them pass.** Same command, then `npx vitest run tests/useBoardView` to show the existing board tests still pass.
- [x] **Step 5: Commit.** `git add -A web && git commit -m "feat(web): show only recent tickets in resolved lanes"`.

### Task 2.3: The lane's count, toggle and empty copy

**Files:**
- Create: `web/src/components/icons/IconEye.vue`, `web/src/components/icons/IconEyeOff.vue`
- Modify: `web/src/components/board/KanbanColumn.vue`, `web/src/components/board/KanbanBoard.vue`
- Test: `web/tests/KanbanColumn.test.js`

**Interfaces:**
- Consumes: the `column` prop `{ name: string, tickets: object[], total: number, hidden: number }`; `useDoneWindow()` returning `{ showAll: Ref<boolean>, source: ComputedRef<'sprint' | 'days'> }`; `useAnnounce()` returning `{ announce(text: string) }`; `useBoard()` returning `{ columnTitle(name: string) => string }`; `useSprints()` returning `{ loadSprints() => Promise<void> }`.
- Produces: markup only.

- [x] **Step 1: Write the failing tests.** `KanbanColumn.test.js`, `// @vitest-environment happy-dom`, mounting with `createApp` and `h` as `web/tests/PageHeader.test.js` does, `KanbanCard` stubbed through `app.component` or a `vi.mock` of `@/components/board/KanbanCard.vue`, and `useLaneSortable` mocked to a no-op:
  - Column `{ name: 'done', tickets: 8 items, total: 28, hidden: 20 }`: `.wip` text is `8 of 28` and its `aria-label` is `8 of 28 done tickets shown`; a button reads `Show all done` and holds an `svg`.
  - Clicking it sets `showAll` to true, the button then reads `Show recent only`, `document.activeElement` is still that button, and `useAnnounce().message.value` becomes `Showing all 28 done tickets`; clicking again announces `Showing 8 recent done tickets`.
  - With `showAll` true and the column `{ tickets: 28 items, total: 28, hidden: 20 }`, `.wip` reads `28` and has no `aria-label`.
  - Column `{ tickets: [], total: 28, hidden: 28 }`: body text `Nothing done this sprint yet.` with an active sprint seeded, `Nothing done in the last 14 days.` with none.
  - Column `{ tickets: [], total: 0, hidden: 0 }`: `Nothing here.` and no toggle button.
  - Prop `filtering: true` with `{ tickets: [], total: 0, hidden: 0 }`: `No tickets match the filters.` and no toggle.
  - With `useMeta().meta.value.can_write` false, the toggle still shows and New ticket does not.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/KanbanColumn.test.js` fails: no toggle and the count reads `8`.
- [x] **Step 3: Implement.** In `KanbanColumn.vue`: `const lane = computed(() => title.value.toLowerCase())`; `const windowed = computed(() => props.column.hidden > 0 && !showAll.value)`. The `.wip` span reads `` `${column.tickets.length} of ${column.total}` `` with `:aria-label` `` `${column.tickets.length} of ${column.total} ${lane} tickets shown` `` while `windowed`, else the length with no label. The empty div's text is, in order: `filtering` → `No tickets match the filters.`; `column.hidden > 0` → `Nothing done this sprint yet.` when `source` is `'sprint'`, else `Nothing done in the last 14 days.`; otherwise `Nothing here.`. The foot renders when `canWrite || column.hidden > 0`; inside it, first, while `column.hidden > 0`, `<Button class="dk-done-toggle" @click="toggle">` holding `<IconEyeOff class="s16" />` and `Show recent only` when `showAll` is on, `<IconEye class="s16" />` and `` `Show all ${lane}` `` otherwise (the icons are new files with the Lucide `eye` and `eye-off` paths, written as `IconPlus.vue` is); then the existing New ticket button under `v-if="canWrite"`. `toggle` flips `showAll` and announces `` `Showing all ${column.total} ${lane} tickets` `` or `` `Showing ${column.total - column.hidden} recent ${lane} tickets` ``; Vue keeps the same button element, so focus stays. Style `.dk-done-toggle` like `.dk-new-ticket` (`color: var(--text-dim)`, `var(--text)` on hover and focus-visible) and lay the foot out as the approved mockup does (`.kcol-foot { display: flex; flex-direction: column; gap: 2px }`), so both buttons start at the foot's padding and their icons share a left edge. In `KanbanBoard.vue` call `useSprints().loadSprints()` in `onMounted`.
- [x] **Step 4: Run them, watch them pass.** Same command.
- [x] **Step 5: Commit.** `git add -A web && git commit -m "feat(web): recent count and show all toggle on resolved lanes"`.

### Task 2.4: The Settings row and the README

**Files:**
- Modify: `web/src/components/settings/SettingsModal.vue`, `README.md:5`
- Test: `web/tests/SettingsModal.test.js`

**Interfaces:**
- Consumes: `useDoneWindow()` returning `{ setting: Ref<'sprint' | 'days'> }`; `useSettingsModal()` returning `{ isOpen: Ref<boolean>, open(), close(), address }`.
- Produces: markup only.

- [x] **Step 1: Write the failing test.** `SettingsModal.test.js`, mounting the modal with `useSettingsModal().open()` called first and a `#dk-overlays`-free body (the modal teleports to `body`): a `section` whose heading reads `Board` follows the Appearance section; it holds the description and the row title `Done column`; a `fieldset` whose `legend` reads `Done column` holds radios `Active sprint` (checked) and `Last 14 days` (not checked) sharing one `name`; the Active sprint radio's `aria-describedby` names a paragraph reading `Falls back to the last 14 days when no sprint is active.`; choosing `Last 14 days` (a `change` on its radio) sets `useDoneWindow().setting.value` to `'days'` and moves `checked`.
- [x] **Step 2: Run it, watch it fail.** `cd web && npx vitest run tests/SettingsModal.test.js` fails: no Board section.
- [x] **Step 3: Implement.** Add the section after Appearance, with the Appearance section's classes (`dk-set`, `SectionLabel tag="h3"`, `dk-set-desc`, `dk-set-card`, `dk-set-row dk-set-stack`) and, in the card, `<fieldset class="radio-group dk-window-choice">` with `<legend class="dk-set-title">Done column</legend>` and two `<label class="radio">` holding native `<input type="radio" name="done-window" v-model="setting">` with values `sprint` and `days`. The Active sprint radio and its hint sit together in a `div`; the hint is `<p id="done-window-sprint-hint" class="field-hint radio-hint">` and the radio carries `aria-describedby="done-window-sprint-hint"`. Scoped styles: `.dk-window-choice legend.dk-set-title { font-size: var(--fs-ui); font-weight: 600; margin-bottom: 10px; }` (the shared `.radio-group legend` rule would otherwise make it 12 px and bold), and `.dk-settings .dialog-body .radio-hint { margin: 2px 0 0 24px; }`, since the shared `.dialog-body p { margin: 0 0 12px; }` (`web/src/styles/imago-components.css:336`) outranks a single class and would drop the indent. In `README.md` add after the paragraph on line 5: `On the web board the Done column shows the tickets done in the active sprint, or in the last 14 days by a setting, and Show all done at its foot shows the rest.`
- [x] **Step 4: Run it, watch it pass.** Same command.
- [x] **Step 5: Commit.** `git add -A web README.md && git commit -m "feat(web): choose the Done column's window in Settings"`.

### Task 2.5: The whole check set and the browser

- [x] **Step 1: Checks.** `cd web && npx vitest run && npm run lint && npm run build`, then `cd .. && go test ./... && go build -o /tmp/diskette ./cmd/diskette`. All pass.
- [x] **Step 2: Browser.** Run the Manual below headless with Playwright (`playwright-core` from `/storage/development/codrasil/itinerarium/node_modules/playwright-core`), at 1440 and 390 px, light and dark, with screenshots compared against the approved mockup.
- [x] **Step 3: Commit any fix** from the browser run with a `fix(web): ...` subject.

### Testing

- [x] **Unit** · `web/tests/useDoneWindow.test.js`, `web/tests/useBoardViewDone.test.js`, `web/tests/KanbanColumn.test.js`, `web/tests/SettingsModal.test.js`, and the existing `web/tests/useBoardView*.test.js` unchanged.
- [x] **Feature** · the headless browser run of the Manual against the rebuilt binary, at 1440 and 390 px.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7: tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7)*

1. Make the test project: `rm -rf /tmp/done-window && mkdir /tmp/done-window && cd /tmp/done-window && git init -q && /tmp/diskette init --key DWN --name "Done window"`.
2. Create ten tickets: `for t in "Login form" "Signup form" "Password reset" "Profile page" "Avatar upload" "Email change" "Session timeout" "Login rate limit" "Audit log" "Dark mode"; do /tmp/diskette new "$t" --points 2; done` (DWN-0001 to DWN-0010).
3. Plan and start a sprint that began three days ago: `/tmp/diskette sprint new "Accounts" --start $(date -d '-3 days' +%F)`, `/tmp/diskette sprint add SPRINT-0001 DWN-0001 DWN-0002 DWN-0003 DWN-0004`, `/tmp/diskette sprint start SPRINT-0001`. Plan a second one with no start date, so starting it records today: `/tmp/diskette sprint new "Polish"`.
4. Move DWN-0001 to DWN-0008 to done: `for n in 1 2 3 4 5 6 7 8; do /tmp/diskette move DWN-000$n done; done`. Set their `resolved` lines in the files (a test fixture, so editing the frontmatter is fine): DWN-0001 and DWN-0002 one day ago, DWN-0005 (not in the sprint) two days ago, DWN-0003 five days ago, DWN-0006 ten days ago, DWN-0004 twenty days ago, DWN-0007 forty days ago, and delete DWN-0008's `resolved` line; use `sed -i "s/^resolved: .*/resolved: $(date -d '-1 day' --iso-8601=seconds)/"` on each file found with `/tmp/diskette find DWN-000N`. Then `/tmp/diskette reindex --force` (without `--force` it asks first and fails with no terminal) and `/tmp/diskette check` (no problems). Move DWN-0009 to `archived`, and give the old ticket a label for the Label filter: `/tmp/diskette edit DWN-0007 --label legacy`. Keep a copy for the two-lane check in step 15: `rm -rf /tmp/done-window-two && cp -a /tmp/done-window /tmp/done-window-two`.
5. Start `/tmp/diskette serve --port 7761` in `/tmp/done-window` and open http://127.0.0.1:7761/ at 1440 px.
6. Expect Done to show DWN-0001, DWN-0002 and DWN-0005 (resolved since the sprint's start) and the count `3 of 8`; Archived is not a lane. The foot shows `Show all done` above `New ticket`.
7. Press Tab from the last Done card: `Show all done` has focus. Press Enter: eight cards show, the label reads `Show recent only`, focus is still on it, and the live region (`.sr-only[aria-live]`) reads `Showing all 8 done tickets`. Press Space: three cards, `Showing 3 recent done tickets`.
8. Press `Show all done`, go to the Planning page with `G` then `P`, come back with `G` then `B`: eight cards still. Reload: three cards.
9. Type `DWN-0007` in the board toolbar's `Filter by code or title` field: Done shows DWN-0007, the count reads `1` with no "of", and there is no toggle. Clear it. Choose Priority Medium in the filters: all eight done tickets show. Clear it, choose Label `legacy`: Done shows DWN-0007. Clear the filters.
10. Run `/tmp/diskette move DWN-0010 done`: within a few seconds DWN-0010 joins Done and the count reads `4 of 9`. Run `/tmp/diskette move DWN-0010 todo`: it leaves Done.
11. Open Settings (`Mod+,`): the Board section follows Appearance with `Active sprint` checked and the hint under it, its left edge equal to the `Active sprint` text's left edge. Press Down to choose `Last 14 days`: Done shows DWN-0001, DWN-0002, DWN-0005, DWN-0003 and DWN-0006 (`5 of 8`). Reload: still `Last 14 days`. Switch back to `Active sprint`.
12. Run `/tmp/diskette sprint complete SPRINT-0001`: within a few seconds Done shows the 14-day set (`5 of 8`). Run `/tmp/diskette sprint start SPRINT-0002`: Done shows `Nothing done this sprint yet.` with `0 of 8` and `Show all done`. For the 14-day empty copy: `cp -a /tmp/done-window /tmp/done-window-old`, there run `/tmp/diskette sprint complete SPRINT-0002`, set every done ticket's `resolved` to 30 days ago with the step 4 `sed` (`date -d '-30 days'`), run `/tmp/diskette reindex --force`, serve it on port 7764: Done reads `Nothing done in the last 14 days.` with `0 of 8`. Stop that server.
13. At 390 px, light and dark: the toggle is the lane's full width under the last card and above New ticket; `document.documentElement.scrollWidth === clientWidth`; the count and the toggle are readable in both themes.
14. As a reader (intercept `/api/v1/meta` to answer `can_write: false`): the count and the toggle show, New ticket does not, and using the toggle or the setting sends no request other than GETs.
15. Two resolved lanes, in `/tmp/done-window-two` (the copy made at the end of step 4, so SPRINT-0001 is still active there). In its `.diskette/config.yml` add `shipped` to `workflow.columns` before `archived` and to `workflow.resolved` only (leave `workflow.hidden` alone). There run `/tmp/diskette move DWN-0006 shipped`, `/tmp/diskette move DWN-0007 shipped`, set their `resolved` lines back to ten and forty days ago with the step 4 `sed`, `/tmp/diskette reindex --force`, `/tmp/diskette sprint complete SPRINT-0001`, and serve it on port 7762: Shipped reads `1 of 2` (DWN-0006) and Done its own count, each lane with its toggle. The show all flag is one for the board, so pressing either lane's toggle opens both lanes.
16. Cleanup: stop both servers with Ctrl+C (or by PID from `ss -ltnp | grep 776`), `rm -rf /tmp/done-window /tmp/done-window-two /tmp/done-window-old`.

## User Testing Guide

*Rehearsed 2026-11-03: driven end to end, 3 steps corrected.*

*Needs you: nothing.*

### Setup

1. Rebuilt already: `/tmp/diskette` holds this branch (`cd web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette` to redo it).
2. Make the test project: ten tickets, a sprint "Accounts" that began three days ago holding DWN-0001 to DWN-0004, a planned sprint "Polish", and eight done tickets resolved 1, 1, 2, 5, 10, 20 and 40 days ago plus one with no resolved time. Paste this into a terminal:

```bash
rm -rf /tmp/done-window-try && mkdir /tmp/done-window-try && cd /tmp/done-window-try
git init -q && /tmp/diskette init --key DWN --name "Done window"
for t in "Login form" "Signup form" "Password reset" "Profile page" "Avatar upload" "Email change" "Session timeout" "Login rate limit" "Audit log" "Dark mode"; do /tmp/diskette new "$t" --points 2 >/dev/null; done
/tmp/diskette sprint new "Accounts" --start "$(date -d '-3 days' +%F)"
/tmp/diskette sprint add SPRINT-0001 DWN-0001 DWN-0002 DWN-0003 DWN-0004
/tmp/diskette sprint start SPRINT-0001
/tmp/diskette sprint new "Polish"
for n in 1 2 3 4 5 6 7 8; do /tmp/diskette move DWN-000$n done >/dev/null; done
age() { sed -i "s/^resolved: .*/resolved: $(date -d "-$2 days" --iso-8601=seconds)/" "$(/tmp/diskette find "$1" | cut -f2)"; }
age DWN-0001 1; age DWN-0002 1; age DWN-0005 2; age DWN-0003 5; age DWN-0006 10; age DWN-0004 20; age DWN-0007 40
sed -i '/^resolved: /d' "$(/tmp/diskette find DWN-0008 | cut -f2)"
/tmp/diskette reindex --force && /tmp/diskette check
/tmp/diskette move DWN-0009 archived
```

   The last two commands print `no problems` and the move of DWN-0009.
3. Run `/tmp/diskette serve --port 7763` there in the foreground and open http://127.0.0.1:7763/.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-5, VP-6, VP-7)*

1. Look at Done: DWN-0001, DWN-0002 and DWN-0005 only, with `3 of 8` in its head. DWN-0005 is not in the sprint but was finished during it.
2. Press `Show all done` at the foot: all eight done tickets show and the button reads `Show recent only`. Press it again.
3. Type `DWN-0007` in the board toolbar's `Filter by code or title` field (the app bar's Search tickets box is the command palette and leaves the board alone): the forty-day-old ticket shows in Done. Clear the field.
4. In a second terminal in `/tmp/done-window-try`, run `/tmp/diskette move DWN-0010 done`: it appears in Done at once.
5. Open Settings, choose `Last 14 days` under Board: Done shows six tickets, `6 of 9` (the five resolved in the last 14 days and DWN-0010 from step 4). Choose `Active sprint` again.
6. Run `/tmp/diskette sprint complete SPRINT-0001`: Done switches to the last 14 days on its own.
7. Narrow the window to a phone width and scroll to Done: the toggle spans the lane under the last card.

### Cleanup

1. Stop the server with Ctrl+C and `rm -rf /tmp/done-window-try`.
