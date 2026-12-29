# Show a dot when a new version is out

When a newer release of Diskette is out, the board shows a blue dot on the user menu's button. The menu starts with a New version row, which opens a New version category in Settings with the update command and a link to the release notes. The dot disappears once that category has been opened. A running board looks for a new release once a day by itself.

## Decisions

- **A New version row in the user menu and in Settings.** The user chose it in the mockup over a row in Settings only, dots that lead to About, and the radio tower light as a button.
- **The dot is blue,** the board's accent color. The user chose it over amber.
- **The dot disappears once the news has been opened.** The rows stay until the update, so the command can be found again. A dot that stays until the update was rejected by the user.
- **The browser remembers the version whose news was opened.** A later release therefore shows the dot again. The memory is per browser, like the board's other preferences.
- **A running board checks once a day.** The user chose it over a check that only a terminal command starts, because a board started at login or from the tray would never learn of a release. The board and the commands share one stored check, so GitHub still gets at most one request in 24 hours from a machine.
- **A viewer without write access sees neither the rows nor the dot,** because they cannot update the server. The notice in About stays for them, as today.
- **The second step names only a board run with `diskette serve`.** The mockup said "Restart the board", but `diskette self-update` already restarts the boards started with `diskette up` or from the tray.
- **The release notes link opens the page of that release.** The mockup linked to the list of releases.

## User Stories

**US-1. As a developer whose board runs for days**, _I want the board to look for a new release by itself_, **so that** _I hear about it without running a command in a terminal_. Where: this ticket.

**US-2. As a developer using the web board**, _I want a dot on the user menu when a new version is out_, **so that** _I notice it without opening About_. Where: this ticket.

**US-3. As a developer who saw the dot**, _I want a New version row in the user menu and in Settings_, **so that** _I find the news at once_. Where: this ticket.

**US-4. As a developer reading the news**, _I want the update command, a button that copies it and the release notes_, **so that** _I can decide on the update and run it_. Where: this ticket.

**US-5. As a developer who read the news and updates later**, _I want the dot to disappear and the rows to stay_, **so that** _the dot does not distract me and the command is still there_. Where: this ticket.

**US-6. As a developer who wants no request to GitHub**, _I want `DISKETTE_NO_UPDATE_CHECK` to turn off the board's check too_, **so that** _one setting covers every check_. Where: this ticket.

**US-7. As a developer who read the news**, _I want one command that installs the release_, **so that** _the update is quick_. Where: exists: `internal/cli/selfupdate.go`.

## Acceptance Criteria

- AC-1: While a board runs and the last check on the machine started 24 hours ago or more, the server shall start a check for a newer release within 1 hour, with or without a terminal. (US-1)
- AC-2: While the last check on the machine started less than 24 hours ago, the server shall send no request to GitHub. (US-1)
- AC-3: If a check fails, then the server shall keep serving the board and print nothing. (US-1)
- AC-4: Where `DISKETTE_NO_UPDATE_CHECK` or `CI` is set, or the build has no release version, the server shall send no request to GitHub. (US-6)
- AC-20: When a command runs in a terminal in a build with a release version and without `CI`, diskette shall store for the user whether `DISKETTE_NO_UPDATE_CHECK` is set. (US-6)
- AC-21: While the stored choice is off or cannot be read, the server shall send no request to GitHub, whatever its own environment says. (US-6)
- AC-22: While the stored choice is off, the server shall report no newer version. (US-6)
- AC-5: While a page of the board is visible, the board shall ask its server for the newer version at least once an hour. (US-1, US-2)
- AC-6: While a newer version is known and its news has not been opened in this browser, the user menu's button shall show a dot in the accent color. (US-2)
- AC-7: While the user menu's button shows the dot, its accessible name shall end with "new version available". (US-2)
- AC-8: While a newer version is known, the user menu shall start with a New version row that has a sparkles icon and the version's number. (US-3)
- AC-9: While a newer version is known, Settings shall list a New version category after About. (US-3)
- AC-10: While the news has not been opened in this browser, the New version row in the user menu and the one in Settings shall each end with the same dot. (US-3)
- AC-11: When the New version row of the user menu is picked, the board shall open Settings on the New version category, at 390 px too. (US-3)
- AC-12: The New version category shall show the newer version, the running version, the two update steps, and a link to that release's notes. (US-4)
- AC-13: When the copy button beside the command is pressed, the board shall put `diskette self-update` on the clipboard. (US-4)
- AC-14: When the New version category is shown, the board shall remove every dot. (US-5)
- AC-15: When the page is loaded again after the news was opened, the board shall show the rows without a dot. (US-5)
- AC-16: When a version later than the one whose news was opened is out, the board shall show the dot again. (US-2)
- AC-17: While the viewer has no write access, the board shall show no dot, no New version row and no New version category. (US-2, US-3)
- AC-18: While no newer version is known, the board shall show no dot, no New version row and no New version category. (US-2, US-3)
- AC-19: If the New version category is chosen and no newer version is known any more, then Settings shall show About. (US-3)

## Design

### The server's check

`internal/cli/releasecheck.go` gets the request and the storing of the answer as one function, which the hidden `release-check` command and the server both call. `diskette serve` runs a loop beside the watcher while the list of running boards is open. The loop tries at startup and then every hour: it calls `ClaimReleaseCheck` in `internal/userdb/userdb.go`, which grants one check in 24 hours for the whole machine, and makes the request only when the claim is granted. The loop and an open request end when the server stops. Every failure is silent, and `releaseCheckOff` ends the loop before it starts. `diskette up` and the tray start `serve`, so their boards check too.

A tray started at login never reads the shell profile, so the boards it starts do not see `DISKETTE_NO_UPDATE_CHECK`. A command run in a terminal therefore stores the choice in the per-user database, and writes only when it changed. Hidden commands, `diskette mcp`, shell completion and commands without a terminal never change it, so a script or an agent cannot undo it. The loop reads the stored choice before each claim, and an error in reading it counts as off. Unsetting the variable and running any command turns the check on again.

`/api/v1/meta` already reads the stored release at each request, so its `newer_version` needs no change.

### The news state on the board

One composable gives the newer version, whether its news is unread, and the function that marks it as read. It reads `newer_version` and `can_write` from `useMeta`. The version whose news was opened is kept in browser storage under a new key in `PREFERENCES`. When storage is blocked, the dot disappears for the open page and returns on the next load. The composable asks for the description again every hour while the page is visible, and when a page hidden for longer than that is shown again. A failed request keeps what was loaded before.

### The dot and the rows

- **User menu button:** `StatusDot` in the accent color at the avatar's top right corner, with a 2 px ring in the app bar's surface color.
- **User menu row:** the first row, above Keyboard shortcuts, with the label "New version", the version's number in dim text and the dot at the end.
- **Settings category:** the last one, after About, with the label "New version", the sparkles icon and the dot at the end of the row. On a phone the dot is before the chevron. The arrow keys, Home and End include the category.

### The New version category

The section's title is "New version", and its card holds this copy, with the real versions:

```
Diskette 0.5.0 is out
This board runs 0.4.1.

1. Update Diskette in a terminal:
   diskette self-update        [Copy the command]
2. If you started this board with diskette serve, restart it.

Read the release notes
```

`CopyButton` copies the command with the toast "Command copied", and its accessible name is "Copy the command". The link opens `https://github.com/lioneil/diskette/releases/tag/v<version>` in a new tab. The notice in About keeps its text.

### Documentation

The README's paragraph on the check, `docs/wiki/guide/installation.md` and `docs/wiki/work/releases.md` say that a running board also checks once a day, and where the board shows the news.

### Tests

One Go test proves that a board sends no request while the stored choice is off, because a request after the user turned the check off is a failure that matters. The work adds no other test, as the project's testing rule says, and the Verification Plan covers the rest.

## Verification Plan

### VP-1: The server's check (covers AC-1, AC-2, AC-3, AC-4)

- **Preconditions:** a build with a release version, a scratch config folder, and a local server in place of GitHub's releases that counts its requests.
- **Expectations:** a board without a terminal checks when a check is due, and only then.
- **Verified when:** a board with no earlier check makes one request and its `newer_version` names the release, a second board within 24 hours makes none, a board whose stored check is made 24 hours old while it runs makes one at its next hourly try, a failing local server leaves the board serving with nothing printed, and no request is made with `DISKETTE_NO_UPDATE_CHECK`, with `CI` or in a `dev` build.

### VP-5: The stored choice (covers AC-20, AC-21, AC-22)

- **Preconditions:** the setup of VP-1, and a terminal.
- **Expectations:** a board without the variable in its environment follows the last choice made in a terminal.
- **Verified when:** after a terminal command with `DISKETTE_NO_UPDATE_CHECK=1`, a board started without the variable and with a due check sends no request and reports no newer version; a command without a terminal and without the variable changes nothing; and after a terminal command without the variable, the board reports the newer version again and checks at its next try.

### VP-2: The dot and the rows (covers AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-18)

- **Preconditions:** a board that reports a newer version, open in Chrome at 1440 px and at 390 px, in the light and the dark theme.
- **Expectations:** the board matches the mockup's first choices, and the page finds a new release while it stays open.
- **Verified when:** the dot, the rows and the button's accessible name are as stated at both widths and in both themes, the menu's row opens the category by mouse and by keyboard, a visible page asks for the description within an hour, the page does not scroll sideways, and a board with no newer version shows none of it.

### VP-3: The news and the dot's end (covers AC-12, AC-13, AC-14, AC-15, AC-16, AC-19)

- **Preconditions:** the same board, with browser storage cleared.
- **Expectations:** the category helps with the update, and opening it removes the dot for that version only.
- **Verified when:** the copy matches the spec, the clipboard holds the command, the link names the release's tag, the dots are gone at once and after a reload while the rows stay, a later version brings the dot back, and Settings shows About when the newer version is gone.

### VP-4: Read-only board (covers AC-17)

- **Preconditions:** the board opened from an address without write access.
- **Expectations:** nothing asks the viewer to update.
- **Verified when:** the page has no dot, no row and no category, and About still names the newer version.

## Amendments

- 2026-12-29, review: AC-20, AC-21, AC-22 and VP-5 added. The shell profile's variable does not reach a tray started at login or its boards, and the user chose to remember the choice.
- 2026-12-29, review: AC-6 changed from "a blue dot" to "a dot in the accent color", and AC-10 from "the blue dot" to "the same dot". The accent is purple in the Retro themes.
- 2026-12-29, review: the Tests section no longer claims existing tests of `ClaimReleaseCheck`, which do not exist, and adds one test.
