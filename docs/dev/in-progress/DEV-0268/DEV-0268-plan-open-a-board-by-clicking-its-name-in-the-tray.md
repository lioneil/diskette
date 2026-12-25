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
- Modify: `docs/wiki/tray.md`: The menu, Liveness and Clicks.
- Modify: `docs/wiki/guide/boards-and-tray.md`: the running board's line in the menu list.
- `README.md` stays as it is: it says the tray opens boards and does not describe the menu's items.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-5 | VP-1 | Task 1, Manual steps 1 to 5 |

## Phase 1: Open from the name

### Task 1: The board's item

**Kind:** peripheral (menu wiring)
**Breaking cases:** a click on the name of a board that was killed (targets a browser opened on a dead address); a click on a name under Not running (targets a listener on the wrong item)

**Files:**

- Modify: `internal/cli/tray.go`
- Modify: `docs/wiki/tray.md`
- Modify: `docs/wiki/guide/boards-and-tray.md`

- [ ] **Step 1: Share the handler** between the board's item and Open.
- [ ] **Step 2: Update the two wiki pages.**
- [ ] **Step 3: Commit.** `Covered by: Manual steps 1 to 5.`

### Testing

- [ ] **Unit** · N/A: see Tests under Code grounding.
- [ ] **Feature** · N/A: the Manual drives the real tray over D-Bus.
- [ ] **Verification** · VP-1

##### Manual *(covers VP-1)*

1. Start a tray and two boards with a scratch `XDG_CONFIG_HOME`, with a stand-in `xdg-open` first on `PATH`, then stop one board.
2. Send `clicked` to the running board's item, and expect its address in the stand-in's record once.
3. Send `clicked` to its Open item, and expect the address a second time.
4. Send `clicked` to the name under Not running, and expect no new line and no new board.
5. Kill the running board with `kill -9`, send `clicked` to its item before the menu changes, and expect no new line and the item gone.

## User Testing Guide

*Needs you: the whole walkthrough, on a Mac.*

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
