# Show a dot when a new version is out

**Goal:** the board shows a blue dot and a New version row when a newer release is out, and a running board looks for one once a day.

**Architecture:** `diskette serve` tries the machine-wide daily claim at startup and every hour, and makes the request itself when the claim is granted. On the board, one composable, `useNewVersion.js`, reads `newer_version` from the shared project description, remembers the version whose news was opened, and gives the user menu and Settings what they draw.

**Tech stack:** Go standard library and the existing `internal/userdb`; Vue 3 with the board's own components. No new dependency.

## Global constraints

- GitHub gets at most one request in 24 hours from a machine, and none with `DISKETTE_NO_UPDATE_CHECK`, with `CI`, or in a build without a release version.
- A viewer without write access sees no dot, no New version row and no New version category. The notice in About stays as it is for everybody.
- The dot uses `var(--accent)`. The rows stay until the update; the dot disappears once the category has been shown.
- One automated test is added, for the stored choice in Task 3; the project's testing rule asks for no other. Existing tests stay green, and no test may send a request to GitHub.
- The approved look is the mockup in `docs/dev/in-progress/DEV-0302/progress/mockup/` with its first choice in every control. Any other visible difference is a regression, apart from the second update step and the release notes address, which the spec changes.

## Code grounding

- Modify: `internal/cli/releasecheck.go`: the request and the storing become one function, and a loop for the server is added.
  - **Reuse:** the body of `releaseCheckCmd` moves into `storeLatestRelease`, which the command and the loop call. `ClaimReleaseCheck` in `internal/userdb/userdb.go` decides whether a check is due, as in `startReleaseCheck`. `releaseCheckOff` is unchanged.
  - **Tests:** none added; the logic that limits the requests is the existing claim.
  - **Layers:** server only. `Meta.NewerVersion` in `internal/api/api.go` reads the stored release at each request through `SetNewerVersion` in `serve.go`, so the API stays as it is. The CLI notice is `releaseNotice`. MCP prints no notice by design.
- Modify: `internal/cli/selfupdate.go`: `fetch` takes a context, so a stopping server ends its request.
  - **Shared defaults:** its three callers are `releaseCheckCmd` and two calls in `selfUpdate`; the two in `selfUpdate` pass `context.Background()`.
- Modify: `internal/cli/serve.go`: `serveCmd` starts the loop beside `srv.Watch(ctx)` and waits for it when it stops, as it waits for `watched`.
- Create: `web/src/composables/useNewVersion.js`: the newer version, whether its news is unread, and marking it as read.
  - **Reuse:** `useMeta.js` for `meta`, `canWrite` and `loadMeta(true)`. `useAboutDetails.js` is the closest one, but it fetches at each call and knows nothing of the viewer's access or of what was read, and About must keep its notice for a viewer without write access.
  - **Events and docs:** `@returns` on the composable, and a comment on each helper.
  - **Composable state:** module-level refs and one detached `effectScope` with an hourly timer and a `visibilitychange` listener, released with `onScopeDispose`, as `wire` in `useToday.js` does, with the same `globalThis.document?.` guards for tests without a page.
  - **Storage:** `newsSeen: 'diskette.news.seen'` in `PREFERENCES`, a version string. A value that matches no newer version, or storage that cannot be read, counts as unread, as `stored` in `useCommentOrder.js` falls back to its default.
- Create: `web/src/components/icons/IconSparkles.vue`: the icon of the rows.
  - **Icons:** `web/src/components/icons/` has no sparkles icon. The new one is Lucide "sparkles" in the format of `IconInfo.vue`, fetched from the address in `docs/wiki/coding/vue/icons.md`.
- Create: `web/src/components/settings/SettingsNewVersionSection.vue`: the New version category.
  - **Props:** none.
  - **Reuse:** `SettingsSection` and `SettingsCard` as in `SettingsAboutSection.vue`, `CopyButton` with `copy` from `useClipboard.js`, and `ExternalLink` with `icon`.
  - **Tier and composition:** container; `SettingsSection` > `SettingsCard` > text, an ordered list, the command box and the link. The list is `List` with `tag="ol"`, which `makeLayoutProps` in `List.vue` declares, and the section's own style gives it its numbers.
  - **Classes:** `settings-new-version-section-…`; a search of `web/src` for `new-version` finds nothing.
- Create: `web/src/composables/useSettingsNewVersionSection.js`: what the category draws and does: the two versions, the address of the release notes, the copy function, and marking the news as read while it is on screen.
  - **Reuse:** it mirrors `useSettingsDetailsSection.js`, the composable of the This board category.
  - **Events and docs:** `@returns` on the composable.
- Modify: `web/src/composables/useSettingsCategories.js`: `categories` becomes a computed list that ends with `{ key: 'news', title: 'New version', icon: IconSparkles, unread }` while a newer version is known.
  - **Shared defaults:** `categories` changes from an array to a computed ref. Its readers are `SettingsSidebar.vue` and `SettingsList.vue`, which destructure it at the top level, so their templates need no change. `heading` and `onKeydown` read the computed list too.
- Modify: `web/src/components/settings/SettingsModal.vue`: `SECTIONS.news` is the new section.
- Modify: `web/src/components/settings/SettingsSidebar.vue` and `web/src/components/settings/SettingsList.vue`: a `StatusDot` in `NavRow`'s `append` slot for an unread category, before the chevron on a phone.
  - **Classes:** `settings-sidebar-dot` and `settings-list-dot`.
- Modify: `web/src/composables/useDropMenu.js` and `web/src/components/containers/DropMenuRow.vue`: a `MenuItem` takes `unread`, which draws a `StatusDot` at the row's end, after `note`.
  - **Reuse:** the existing `dot` field draws in the leading slot and replaces the icon, so it cannot be used here. `note` already draws dim text at the row's end and takes the version's number.
  - **Events and docs:** the `MenuItem` typedef and the comment on the `row` prop name the field.
  - **Classes:** `drop-menu-row-unread`.
- Modify: `web/src/composables/useUserMenuDropdown.js`: `items` becomes computed and starts with the New version row; `buttonLabel` ends with "new version available" while the news is unread; `pick` opens Settings on `news`.
  - **Shared defaults:** `items` has one reader, `UserMenuDropdown.vue`, which destructures it at the top level.
- Modify: `web/src/components/user-menu/UserMenuDropdown.vue`: the dot on the avatar button.
  - **Classes:** `user-menu-dropdown-dot`; a search of `web/src` finds no such class. `.button` is `position: relative` already.
- Modify: `web/src/preferences.js`: the storage key above.
- Modify: `README.md`, `docs/wiki/guide/installation.md`, `docs/wiki/work/releases.md`: the paragraphs on the release check.
- Test: `web/tests/UserMenuDropdown.test.js`, `web/tests/SettingsModal.test.js` and `internal/cli/selfupdate_test.go` stay green unchanged.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-5 | VP-1, VP-2 | Task 1, Task 2 |
| US-2 | AC-5, AC-6, AC-7, AC-16, AC-17, AC-18 | VP-2, VP-3, VP-4 | Task 2, guide steps 1, 2 and 12 |
| US-3 | AC-8, AC-9, AC-10, AC-11, AC-17, AC-18, AC-19 | VP-2, VP-3, VP-4 | Task 2, guide steps 3 to 5 |
| US-4 | AC-12, AC-13 | VP-3 | Task 2, guide steps 5 to 7 |
| US-5 | AC-14, AC-15 | VP-3 | Task 2, guide steps 8 to 10 |
| US-6 | AC-4, AC-20, AC-21, AC-22 | VP-1, VP-5 | Task 1, Task 3 and its Go test |

## Phase 1: the daily check and the news

The two tasks change different files, so they can be built at the same time in separate commits.

### Task 1: The server checks once a day

**Kind:** core: it decides when diskette contacts the network.

**Breaking cases:** two boards started together must send one request between them (targets a check that skips the shared claim); stopping the server during a slow request must take no longer than today (targets a loop that ignores the context).

**Files:**

- Modify: `internal/cli/releasecheck.go`
- Modify: `internal/cli/selfupdate.go`
- Modify: `internal/cli/serve.go`
- Modify: `README.md`, `docs/wiki/guide/installation.md`, `docs/wiki/work/releases.md`

**Interfaces:**

- Consumes: `func (d *DB) ClaimReleaseCheck(now time.Time, every time.Duration) (bool, error)`, `func (d *DB) SetLatestRelease(version string) error`, `func releaseCheckOff() bool`
- Produces: `func fetch(ctx context.Context, client *http.Client, url string, limit int64) ([]byte, error)`, `func storeLatestRelease(ctx context.Context, db *userdb.DB) error`, `func watchReleases(ctx context.Context, db *userdb.DB)`, `const releaseTryEvery = time.Hour`

- [x] **Step 1: Give `fetch` a context** with `http.NewRequestWithContext`, and pass one from its three callers.
- [x] **Step 2: Move the request into `storeLatestRelease`.** It keeps the 10 second timeout, the platform check and the `validRelease` check of `releaseCheckCmd`, which now opens the list of boards and calls it.
- [x] **Step 3: Add `watchReleases`.** It tries at once and then at every tick of `releaseTryEvery` until the context ends. A try claims the check with `releaseCheckEvery` and calls `storeLatestRelease` only when the claim is granted. Errors are dropped, with a comment that says the board does not depend on the check.
- [x] **Step 4: Start it in `serveCmd`** only when `registry` is not nil and `releaseCheckOff()` is false, both read before the goroutine starts. The deferred function that waits for `watched` also waits for this loop, before `registry.Close` runs.
- [x] **Step 5: Confirm that no test reaches GitHub.** Every test that sets `Version` to a release and runs `serve` must have `releasesURL` pointed at its local server; `selfupdate_test.go:113-129` does both in one helper.
- [x] **Step 6: Update the documents.** Each of the three says that a running board also checks, at most once every 24 hours for the whole machine, and that the board shows a dot on the user menu and a New version row. The sentence "only when you run a command in a terminal" goes. `docs/wiki/guide/installation.md` and the README keep the paragraph on `DISKETTE_NO_UPDATE_CHECK`.
- [x] **Step 7: Build and run the Go tests of the package.**

  ```
  go test ./internal/cli/
  ```

- [x] **Step 8: Commit:** `feat(cli): check for a new release from a running board`

### Task 2: The dot, the rows and the news

**Kind:** peripheral

**Breaking cases:** the news of 0.5.0 was opened and 0.5.1 comes out while the page is open, so the dot must return (targets a read flag stored as true or false); Settings is open on New version when the version becomes unknown, so it must show About (targets a chosen key with no section). Both are in the User Testing Guide or the Manual.

**Files:**

- Create: `web/src/composables/useNewVersion.js`
- Create: `web/src/components/icons/IconSparkles.vue`
- Create: `web/src/components/settings/SettingsNewVersionSection.vue`
- Create: `web/src/composables/useSettingsNewVersionSection.js`
- Modify: `web/src/preferences.js`
- Modify: `web/src/composables/useSettingsCategories.js`, `web/src/composables/useUserMenuDropdown.js`, `web/src/composables/useDropMenu.js`
- Modify: `web/src/components/settings/SettingsModal.vue`, `web/src/components/settings/SettingsSidebar.vue`, `web/src/components/settings/SettingsList.vue`
- Modify: `web/src/components/containers/DropMenuRow.vue`, `web/src/components/user-menu/UserMenuDropdown.vue`

**Interfaces:**

- Consumes: `useMeta(): { meta, loadMeta(fresh?: boolean), canWrite }`, `useSettingsModal(): { asked, open(category?: string) }`, `useClipboard(): { copy(text, said) }`
- Produces: `useNewVersion(): { version: ComputedRef<string>, newerVersion: ComputedRef<string>, isUnread: ComputedRef<boolean>, markRead: () => void }`, where `newerVersion` is empty for a viewer without write access

- [x] **Step 1: Add the storage key, the icon and `useNewVersion.js`.** `isUnread` is true while `newerVersion` is set and differs from the stored version. `markRead` stores `newerVersion`. The scope asks for the description again with `loadMeta(true)` at each hourly tick while the page is visible, and when the page becomes visible an hour or more after the last request. A failed request is ignored.
- [x] **Step 2: Add the category.** `useSettingsCategories.js` appends it after About. When the chosen key is `news` and the list no longer has it, `chosen` becomes `about`. On a phone the category then shown is About, with its heading.
- [x] **Step 3: Build `SettingsNewVersionSection.vue`** with the section title "New version", the card title "Diskette 0.5.0 is out" and this copy, the versions being the real ones:

  ```
  This board runs 0.4.1.
  1. Update Diskette in a terminal:
     diskette self-update        [copy button, aria-label "Copy the command", title "Copy"]
  2. If you started this board with diskette serve, restart it.
  Read the release notes         [ExternalLink with icon]
  ```

  The link is `https://github.com/lioneil/diskette/releases/tag/v${newerVersion}`. The copy toast is "Command copied". The commands are `code` in `var(--font-mono)` at `0.92em`, as in `SettingsDetailsSection.vue`. The command box has a 1 px `var(--border)` border, `var(--radius-sm)`, `var(--bg)` and the padding `4px 4px 4px 12px`, from `.mock-command` in the mockup's `mock.css`. `useSettingsNewVersionSection.js` calls `markRead` while the section is on screen, for the first version and for a later one that arrives.
- [x] **Step 4: Draw the dots on the category's row** in `SettingsSidebar.vue` and `SettingsList.vue`, at the row's end with `margin-left: auto`, and before the chevron on a phone, which then has no auto margin.
- [x] **Step 5: Add `unread` to the menu row,** and the New version row to the user menu: `{ key: 'news', label: 'New version', icon: IconSparkles, note: newerVersion, unread: isUnread }`, after the first separator and above Keyboard shortcuts. The dot follows the note at the row's normal gap.
- [x] **Step 6: Draw the dot on the avatar button:** `position: absolute; top: 1px; right: 0; box-shadow: 0 0 0 2px var(--surface); pointer-events: none`. The accessible name becomes `User menu, signed in as ada, new version available`, and `User menu, new version available` with no identity.
- [x] **Step 7: Check in Chrome** at 1440 px and 390 px, in Light, Dark, Retro Light and Retro Dark: the dot on the button at rest, on hover, on focus and with the menu open; the row by mouse and by arrow keys; the category by mouse, arrows, Home and End; focus returning to the avatar button when Settings closes; no sideways scroll.
- [x] **Step 8: Run the frontend checks.**

  ```
  npm --prefix web run lint
  ```

  ```
  npm --prefix web test
  ```

- [x] **Step 9: Commit:** `feat(web): show a dot when a new version is out`

### Task 3: Boards remember that the check is off

Added after the review: a tray started at login does not see the shell profile's variable, so its boards would check although the user turned the check off.

**Kind:** core: it decides when diskette contacts the network.

**Breaking cases:** an agent's command without the variable runs after the user's terminal stored the choice, and must not turn the check on (targets a write from any command); a board already running when the choice changes must follow it at its next try (targets a choice read once at startup).

**Files:**

- Modify: `internal/userdb/userdb.go`: a table of its own, `release_check_off`, whose one row means off. A new table needs no migration, unlike a column on `release_check`, which `addAllowWrites` had to do for `boards`.
- Modify: `internal/cli/releasecheck.go`
- Modify: `README.md`, `docs/wiki/guide/installation.md`, `docs/wiki/guide/configuration.md`
- Test: the test file of `internal/cli` that fits, or a new `internal/cli/releasecheck_test.go`

**Interfaces:**

- Consumes: `func releaseCheckOff() bool`, `func watchReleases(ctx context.Context, db *userdb.DB)`, `func newerRelease(db *userdb.DB) string`
- Produces: `func (d *DB) ReleaseCheckOff() (bool, error)`, `func (d *DB) SetReleaseCheckOff(off bool) error`

- [x] **Step 1: Store the choice.** `startReleaseCheck` stores whether `DISKETTE_NO_UPDATE_CHECK` is set, before it returns for a check that is off. It keeps its present exclusions: no release version, `CI`, no terminal, hidden commands and `mcp`. It reads first and writes only a change.
- [x] **Step 2: Follow it.** `watchReleases` reads the choice before each claim, and skips the try when it is off or unreadable. `newerRelease` returns nothing while it is off or unreadable.
- [x] **Step 3: Add one test:** with a due check and the stored choice off, `watchReleases` sends no request to a local server and leaves the claim unused; with the choice on, the same setup sends one.
- [x] **Step 4: Document it.** The three documents say that boards follow the variable as the last command in a terminal saw it, so after a change of the profile the user runs any `diskette` command in a new terminal.
- [x] **Step 5: Commit:** `fix(cli): keep the release check off in boards started from the tray`

### Testing

- [x] **Unit** · The stored choice, in `internal/cli`; the existing suites stay green.
- [x] **Feature** · N/A: no other test is added.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4 and VP-5, on 2026-12-29 on a build of the last code commit: AC-1 to AC-22 pass. The hourly try was checked with a copy that tries every 5 seconds, and the page's hourly request with a moved clock.

##### Manual *(covers VP-1, VP-3, VP-4)*

The agent runs this with a scratch config folder in `XDG_CONFIG_HOME`, a scratch project, and `CI` and `DISKETTE_NO_UPDATE_CHECK` unset. The build is stamped with `-X github.com/lioneil/diskette/internal/cli.Version=0.4.1` and `-X github.com/lioneil/diskette/internal/cli.releasesURL=http://127.0.0.1:7791`. A local server on port 7791 answers `/latest/download/checksums.txt` with one line for this platform's archive, `diskette_0.5.0_linux_amd64.tar.gz`, and logs each request.

1. Start a board with its output sent to a file, so it has no terminal. Expect one request in the log, and `"newer_version":"0.5.0"` from `/api/v1/meta`.
2. Start a second board in another project with the same config folder. Expect no second request.
3. Build a scratch copy with `releaseTryEvery` at 5 seconds, start a board, and set the stored start 25 hours back. Expect one request within 5 seconds, and none after it.
4. Stop the local server, set the stored start back again, and expect the board to keep answering with nothing printed.
5. Start a board with `DISKETTE_NO_UPDATE_CHECK=1`, one with `CI=1` and one from a `dev` build, each with an empty config folder. Expect no request from any.
6. Make the local server answer slowly, start a board with a due check, and press Ctrl+C. Expect it to stop within about a second.
7. With Settings open on New version, make the stored release 0.4.1 and make the page read the description again. Expect Settings to show About.
8. Open the board through the machine's network address with `--host 0.0.0.0` and no `--allow-writes`. Expect no dot, no row and no category, and the notice in About.
9. Stop every server, and run `diskette forget` on the scratch projects with the scratch config folder.

## User Testing Guide

*Rehearsed 2026-12-29: driven once, 0 steps corrected and re-driven. The wording of step 1 and of the last two steps, now 12 to 15, was made clearer afterwards.*
*Needs you: nothing.*

### Setup

1. The demo board is already running at http://127.0.0.1:7798/board. It is stamped as version 0.4.1, and a local server on port 7791 tells it that 0.5.0 is out. If the page does not open, start both again, each in a terminal of its own:

   ```
   python3 /tmp/claude-1000/s/124793120949/scratchpad/dev0302-guide/releases.py
   ```

   ```
   sh /tmp/claude-1000/s/124793120949/scratchpad/dev0302-guide/serve.sh
   ```

### Walkthrough *(covers VP-2, VP-3)*

1. Open http://127.0.0.1:7798/board. Expect a blue dot at the top right of your avatar (purple in the Retro themes). To repeat the guide later, use a private window, because the browser remembers that you opened the news.
2. Move the pointer over the avatar. Expect the dot to stay in place.
3. Press the avatar. Expect New version as the first row, with a sparkles icon, 0.5.0 and the blue dot.
4. Press Escape, then Ctrl and the comma key. Expect Settings, with New version and a dot under About.
5. Press New version. Expect "Diskette 0.5.0 is out", "This board runs 0.4.1.", two steps and a link.
6. Press the copy button beside the command. Expect the toast "Command copied", and `diskette self-update` when you paste it.
7. Move the pointer over Read the release notes. Expect an address that ends in `/releases/tag/v0.5.0`. That release is made up, so the page does not exist.
8. Close Settings. Expect no dot on the avatar.
9. Press the avatar. Expect the New version row still there, without a dot.
10. Reload the page. Expect no dot.
11. Announce a later version from any folder, and expect "The demo board now hears that 0.5.1 is out."

    ```
    sh /tmp/claude-1000/s/124793120949/scratchpad/dev0302-guide/announce.sh 0.5.1
    ```

12. Reload the page. Expect the dot again.
13. Open Chrome's developer tools with F12, press Ctrl, Shift and M for the device toolbar, and set the width to 390.
14. Press the avatar. Expect New version with 0.5.1 as the first row.
15. Press New version. Expect the news at once, with "New version" in the header.

### Cleanup

1. The agent stops the board and the local server, and runs `diskette forget` on the demo project.
