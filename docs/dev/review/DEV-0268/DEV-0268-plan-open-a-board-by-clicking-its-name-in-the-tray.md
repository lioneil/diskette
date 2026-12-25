# Open a board by clicking its name in the tray

**Goal:** A click on a running board's name in the tray opens the board, where the system reports that click.

**Architecture:** `rebuild` in `internal/cli/tray.go` builds one open handler for each board and listens with it on both the board's item and its Open item.

**Tech stack:** Go, `fyne.io/systray` through the fork `go.mod` names.

## Global constraints

- No menu item, label or order changes.
- No process words in source, tests or commit messages; no em or en dashes; Conventional Commits subjects only, with no trailer.

## Code grounding

- Modify: `internal/cli/tray.go`: `rebuild`, the loop over the running boards, and its comment.
  - Reuse: the closure the Open item already has, named `open`, and `trayMenu.listen`.
  - Tests: none. The logic is not critical to the business, no bug has regressed, and the tray has no menu test to extend. The D-Bus drive in the Manual covers it.
  - Layers: the CLI's tray only. `diskette up --open` opens a board from a terminal.
- Modify: `docs/wiki/tray.md`: Liveness and Clicks.
- Modify: `docs/wiki/guide/boards-and-tray.md`: the running board's line in the menu list.
- Modify: `internal/cli/tray.go`, the `Long` help of `trayCmd`, and its generated copy `docs/wiki/guide/commands.md`.
- `README.md` stays as it is: it says the tray opens boards and does not describe the menu's items.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-5 | VP-1 | Task 1, Manual steps 1 to 7 |

## Phase 1: Open from the name

### Task 1: The board's item

**Kind:** peripheral (menu wiring)
**Breaking cases:** a click on the name of a board that was killed (targets a browser opened on a dead address); a click on a name under Not running (targets a listener on the wrong item)

**Files:**

- Modify: `internal/cli/tray.go`
- Modify: `docs/wiki/tray.md`
- Modify: `docs/wiki/guide/boards-and-tray.md`

- [x] **Step 1: Share the handler** between the board's item and Open.
- [x] **Step 2: Update the two wiki pages.**
- [x] **Step 3: Commit.** `Covered by: Manual steps 1 to 7.`

### Testing

- [x] **Unit** · N/A: see Tests under Code grounding.
- [x] **Feature** · N/A: the Manual drives the real tray over D-Bus.
- [x] **Verification** · VP-1. Driven 2026-12-26 on a private D-Bus session: steps 1 to 7 hold. The click on a Mac is the user's step.

##### Manual *(covers VP-1)*

1. Start a tray and two boards with a scratch `XDG_CONFIG_HOME`, with a stand-in `xdg-open` first on `PATH`, then stop one board. Expect the running board's submenu to read Open, Copy link and Stop, in that order.
2. Send `clicked` to the running board's item, and expect its address in the stand-in's record once.
3. Send `clicked` to its Open item, and expect the address a second time.
4. Send `clicked` to the name under Not running, and expect no new line and no new board.
5. Kill the running board with `kill -9`, send `clicked` to its item before the menu changes, and expect no new line, the board under Not running, and the notification "<name> is not running".
6. Start the tray again with no `xdg-open` on its `PATH` and one board running.
7. Send `clicked` to the board's item, and expect the notification "Could not open a browser".

## User Testing Guide

*Unrehearsed on a Mac: the same clicks were driven on Linux over D-Bus on 2026-12-26, and the macOS build compiles.*
*Needs you: the whole guide, on a Mac.*

### Setup

1. On the Mac, build the branch:

   ```
   git fetch
   git switch feature/DEV-0268-open-board-from-tray-name
   make build
   ```

2. Choose Quit in the running tray's menu.

### Walkthrough *(covers VP-1)*

1. In the clone's folder, start a board and leave it running:

   ```
   ./diskette serve
   ```

2. In a second terminal, start the tray:

   ```
   ./diskette tray
   ```

3. Click the Diskette icon in the menu bar, then click the board's name.
4. Expect the menu to close and the board to open in your browser.
5. Open the menu again, point at the name, and choose Open in its submenu.
6. Expect the board to open again.

### Cleanup

1. Choose Quit in the tray's menu, and press Ctrl+C in the terminal of the board.
2. Start your installed tray again:

   ```
   diskette tray
   ```
