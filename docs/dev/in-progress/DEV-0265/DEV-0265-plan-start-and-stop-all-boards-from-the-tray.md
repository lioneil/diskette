# Start and stop all boards from the tray

**Goal:** start or stop every board from the tray menu, and start them all with `diskette up --all`.

**Architecture:** the change is in the CLI package. Both tray items reuse the handlers of a board's own Start and Stop, and `up --all` reuses `startBoard`. One helper replaces the two copies of the search for folders that no board runs.

**Tech stack:** Go, cobra, `fyne.io/systray`.

## Global constraints

- `tdd: off`, and no test is added: starting and stopping boards is covered by `TestUpBoardsDown`, and the new code is a loop over it.
- No ticket codes or process words in source or commit messages. No em or en dashes. US spelling. Commit subjects only, with no trailers.
- The user's own boards and tray use the default config folder, so every manual run sets `XDG_CONFIG_HOME` to a scratch folder.

## Code grounding

- Modify: `internal/cli/boards.go`: new `idleFolders` and `sortFolders`; `boardsCmd` uses `idleFolders`.
  - Reuse: `sameFolder`; the loops in `boardsCmd` and `trayMenu.rebuild` that this replaces.
  - Shared defaults: `boards --all` keeps its order, the most recently served first.
- Modify: `internal/cli/up.go`: `upCmd` gets `--all`, handled by a new `upAll`.
  - Reuse: `liveBoards`, `startBoard`, `startTray`, `openBoards`; the missing project check in `trayMenu.start`; the shape of the flag refusal in `checkServeFlags`.
- Modify: `internal/cli/tray.go`: `rebuild` adds the two items; the Stop closure becomes the method `stopRunning`; new `startAll` and `stopAll`.
  - Reuse: `trayMenu.start` and its `starting` guard, `listen`, `stopBoard`.
- Modify: `README.md` (Running boards in the background), `docs/wiki/tray.md` (The menu, Start).
- Layers: the CLI alone changes. MCP, the API and the web board do not, since the list of boards is this user's machine state.

## Traceability

| Story | Criteria | VP | Task |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-10 | VP-1, VP-3 | Task 2 |
| US-2 | AC-3, AC-10 | VP-1, VP-3 | Task 2 |
| US-3 | AC-5, AC-8, AC-9, AC-10 | VP-2, VP-3 | Task 1 |
| US-4 | AC-4, AC-6, AC-7 | VP-1, VP-2 | Tasks 1 and 2 |
| US-5 | AC-1, AC-5 | VP-1, VP-2 | Tasks 1 and 2 |

## Phase 1: All boards at once

### Task 1: `diskette up --all`

**Kind:** core
**Breaking cases:** a broken project between two good ones leaves the third started (a loop that returns on the first error); a board killed without cleanup counts as not running (stale rows read as running).

**Files:**

- Modify: `internal/cli/boards.go`, `internal/cli/up.go`

**Interfaces:**

- Consumes: `startBoard(db *userdb.DB, dbPath string, cfg *config.Config, o startOptions) (userdb.Board, bool, error)`; `liveBoards(db *userdb.DB) ([]runningBoard, error)`
- Produces: `idleFolders(folders []userdb.Folder, boards []userdb.Board) []userdb.Folder`; `sortFolders(folders []userdb.Folder)`; `(a *app) upAll(noTray bool) error`

- [ ] **Step 1:** Add the helpers and use `idleFolders` in `boardsCmd`.
- [ ] **Step 2:** Add the flag, its refusals and `upAll`, with the messages of the spec's Design.
- [ ] **Step 3:** Commit. `feat: start every board with diskette up --all`

### Task 2: The tray items

**Kind:** core
**Breaking cases:** a second click while Start all runs starts no board twice and keeps the order (the per-folder guard alone would let the second run overtake the first); the menu is rebuilt while Start all runs, and the new item is guarded too (a guard held by the item).

**Files:**

- Modify: `internal/cli/tray.go`

**Interfaces:**

- Consumes: `idleFolders`, `sortFolders`, `(t *trayMenu) start(f userdb.Folder)`
- Produces: `(t *trayMenu) startAll(folders []userdb.Folder)`; `(t *trayMenu) stopAll(boards []userdb.Board)`; `(t *trayMenu) stopRunning(b userdb.Board)`

- [ ] **Step 1:** Move the Stop closure to `stopRunning`, unchanged.
- [ ] **Step 2:** Add `startAll`, guarded by an `atomic.Bool` on `trayMenu`, and `stopAll`; add both items to `rebuild`.
- [ ] **Step 3:** Commit. `feat: start and stop every board from the tray`

### Task 3: Documentation

**Kind:** peripheral
**Breaking cases:** N/A: text only.

- [ ] **Step 1:** Update the `Long` help of `up` and `tray`, the README and `docs/wiki/tray.md`.
- [ ] **Step 2:** Commit with the task it describes, or as `docs: describe starting and stopping every board`.

### Testing

- [ ] **Unit** · N/A: `TestUpBoardsDown` covers starting and stopping a board, and the project adds a test only for a repeated regression or critical logic.
- [ ] **Feature** · N/A: same reason.
- [ ] **Verification** · VP-1, VP-2 and VP-3.

##### Manual *(covers VP-1, VP-2, VP-3)*

The User Testing Guide below is the procedure.

## User Testing Guide

*Not yet rehearsed.*

*Needs you: Walkthrough step 1 starts a tray in your terminal; nothing else.*

The guide uses a scratch config folder, so your own tray and boards stay as they are. A second Diskette icon shows in your panel while the scratch tray runs: it is the one whose menu lists Alpha, Beta and Gamma.

### Setup

1. The branch is built to `/tmp/dev0265/diskette`. To build it again, in `/storage/development/lioneil/diskette`:

   ```
   go build -o /tmp/dev0265/diskette ./cmd/diskette
   ```

2. Three scratch projects, Alpha, Beta and Gamma, are in `/tmp/dev0265`, and each was served once and stopped. To make them again, run this in any folder:

   ```
   bash /tmp/dev0265/setup.sh
   ```

### Walkthrough *(covers VP-1, VP-2, VP-3)*

1. In a first terminal, in any folder, start the scratch tray. It stays in the foreground:

   ```
   XDG_CONFIG_HOME=/tmp/dev0265/config /tmp/dev0265/diskette tray
   ```

2. Open the menu of the new Diskette icon. Expect Alpha, Beta and Gamma under `Not running`, then `Start all`, and no `Stop all`.
3. Choose `Start all`. Expect the three boards at the top of the menu within a few seconds, then `Stop all`, and no `Not running` list.
4. In a second terminal, in any folder, list the boards:

   ```
   XDG_CONFIG_HOME=/tmp/dev0265/config /tmp/dev0265/diskette boards
   ```

   Expect Alpha, Beta and Gamma with ports that rise in that order.

5. In the tray, choose Alpha, then Stop. Expect Alpha under `Not running` with no `Start all`, since one project is listed, and `Stop all` still under Beta and Gamma.
6. Choose `Stop all`. Expect all three under `Not running`, with `Start all`.
7. In the second terminal, start them all:

   ```
   XDG_CONFIG_HOME=/tmp/dev0265/config /tmp/dev0265/diskette up --all
   ```

   Expect one line for each board, and the tray menu to list them within 2 seconds:

   ```
   serving Alpha at http://localhost:PORT
   serving Beta at http://localhost:PORT
   serving Gamma at http://localhost:PORT
   ```

8. Run the same command again:

   ```
   XDG_CONFIG_HOME=/tmp/dev0265/config /tmp/dev0265/diskette up --all
   ```

   Expect:

   ```
   every board is already running
   ```

9. Try a port with it:

   ```
   XDG_CONFIG_HOME=/tmp/dev0265/config /tmp/dev0265/diskette up --all --port 8000
   ```

   Expect:

   ```
   error: --all and --port cannot be used together
   hint: run diskette up --port in the project's folder
   ```

10. Stop every board, then break Beta's configuration:

    ```
    XDG_CONFIG_HOME=/tmp/dev0265/config /tmp/dev0265/diskette down --all
    ```

    ```
    cp /tmp/dev0265/broken.yml /tmp/dev0265/beta/.diskette/config.yml
    ```

11. In the tray, choose `Start all`. Expect a notification `Could not start Beta`, and Alpha and Gamma running.

### Cleanup

1. Choose `Stop all` in the scratch tray's menu, then `Quit`.
2. Remove the scratch folder:

   ```
   rm -rf /tmp/dev0265
   ```
