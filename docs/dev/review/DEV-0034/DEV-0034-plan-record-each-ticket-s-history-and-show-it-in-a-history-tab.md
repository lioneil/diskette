# Record each ticket's history

**Goal:** every change of a ticket leaves a file in `.diskette/history/<code>/` with the time, the author, the tool and the changed values.

**Architecture:** the index notes each ticket whose file changed, with the values it held before, in a `pending` table. `domain` drains that table while it holds the project's lock: it replays the ticket's history, compares the result with the ticket and writes what is missing. `mutate` drains it once before its change, with no author, and once after, with the acting handle. `Refresh` drains it with no author.

**Tech stack:** Go. No new dependency.

## Global constraints

- The file names, keys and actions are exactly those in the spec's "The file".
- Every write of an entry happens under the project's lock, through `store.Write`.
- The index holds no fact the files do not: losing it loses no entry that was written.
- The API, the CLI's output, MCP's tools and the board do not change.
- No ticket codes or process words in source, tests or source commits. Commit subjects are imperative Conventional Commits with no body, no trailer and no attribution.
- No em or en dashes, in code comments too.
- `tdd: off`.
- Never run a build of this branch inside this repository: a board of the installed version serves it, and the two versions replace each other's index.

## Code grounding

- Create: `internal/store/history.go`: the entry's type, its file name, reading the entries of a code in order, writing one, and renaming a code's entries. The folder is under `config.Config.StateDir`.
  - Reuse: `CommentID` and `CommentFileName` in `internal/store/content.go` for the naming, `Write` in `internal/store/file.go`, and `go.yaml.in/yaml/v3`.
- Create: `internal/domain/history.go`: the ticket's recorded state, its difference, the replay and the recorder.
  - Reuse: `mdlink.Find` for the links in a section, `lock.Acquire`, `s.Me` and `s.Now`.
- Modify: `internal/index/index.go`: a `pending` table, filled by `refresh` in its transaction and by nothing else, read and cleared by two methods. `schemaVersion` becomes 8, and `Reset` keeps the table.
- Modify: `internal/domain/service.go`: `Refresh` and `mutate`, and a `Via` field on `Service`.
- Modify: `internal/domain/reindex.go`, `internal/domain/doctor.go`: they hold the lock without `mutate`, so each drains the table itself.
- Modify: `internal/domain/docs.go`: `Doc` and `WriteDoc` record a new document.
- Modify: `internal/domain/renumber.go`: the old and the new code go into the renumbered ticket's entry, as `code: {from, to}` under `changes`. The files named after the old code are renamed by the existing walk, and the history by `store.RenameHistory`, or only the ticket's `create` entry when another ticket holds the old code. `freeCode` skips a code that has a history.
- Modify: `internal/domain/create.go`: `Create` takes its code from `freeCode` in `internal/domain/renumber.go`.
- Modify: `internal/cli/root.go` `service`, `internal/httpserver/server.go`, `internal/httpserver/mcp.go` `As`, and the CLI's `mcp` command: each sets `Via`.
- Modify: `internal/store/git.go`: whether git has a file as it is on disk, beside `OnlyIgnored`.
- Modify: `docs/wiki/guide/ticket-files.md`: the folder tree, the File names table, a History section, the document kinds and Editing by hand.
- Tests: `internal/domain/history_test.go`, because a wrong history misleads a team and no user would notice it. Cases are in Task 1.
- Layers: the CLI, the API and MCP all write through `mutate`, so they need only `Via`.

## Confidence

- High on the replay: it needs no comparison with the index for a ticket with history, so a branch switch cannot look like an edit.
- An entry is written after the ticket's file, so a crash between the two leaves a change that the next command records with no author. Writing the entry first would leave an entry for a change that never happened.
- Untested when this was written: the time that draining adds to a rebuild of the index with a few hundred tickets.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-8 | VP-1 | Task 1, `internal/domain/history_test.go` |
| US-2 | AC-9 to AC-11, AC-17 | VP-2 | Task 1, `internal/domain/history_test.go` |
| US-3 | AC-12 to AC-14, AC-16 | VP-3 | Task 1, `internal/domain/history_test.go` |
| US-4 | AC-15 | VP-4 | Task 1, `internal/domain/history_test.go` |

## Phase 1: the record

### Task 1: write the entries

**Kind:** core (it is the record a team relies on)
**Breaking cases:** a branch switch between a branch where a ticket has history and one where it has none (targets a false hand edit); two clones change different fields of one ticket and merge (targets a replay that takes a whole-file fingerprint); a clock that is behind the latest entry (targets an entry that is written again on every command)

**Interfaces:**

```
// store
type Change struct{ From, To any }
type HistoryEntry struct {
    At       time.Time
    By, Via  string
    Action   string
    State    map[string]any     // create only
    Changes  map[string]any     // field -> Change, and body -> map[section]fingerprint
    Document string
}

// index
func (ix *Index) Pending() ([]Pending, error)      // Code, Before *Snapshot (nil when the ticket was new to the index)
func (ix *Index) ClearPending(read map[string]string) error   // code to the file hash that was read

// domain
Service.Via string
func (s *Service) record(by actor) error           // the caller holds the lock and has refreshed

// store
func HistoryDir(stateDir, code string) string
func ReadHistory(stateDir, code string) ([]HistoryEntry, []error, error)
func WriteHistory(stateDir, code string, e HistoryEntry) (time.Time, error)
func RemoveHistory(stateDir, code string, e HistoryEntry) error
func RenameHistory(stateDir, old, code string) error
```

**The index's part.** For each added, updated or moved ticket, `refresh` inserts a `pending` row in the same transaction, with the row's old values as JSON (the ticket, its body, its links and its column). An existing row is kept, so the oldest values win. A removed ticket keeps a row until the table is drained, because a refresh that runs while a folder is renamed can miss the ticket once.

**The recorder, for each pending ticket:**

```
now   = recorded state of the ticket's file
known = the ticket's history, in order of time and then name

if there is no history:
    if the actor created the ticket in this command: write create(now); done
    if there are no old values: done                      # new to this index, nothing to compare
    if old values == now: done
    if there is no actor and git has the file as it is: done   # a pull or a switch
    write create(old values, at the ticket's created time, by its reporter)
    write difference(old values, now)
else:
    was = replay(history)
    if was == now: done
    write difference(was, now)
clear the pending row once its entries are written
```

- `replay` starts with the first `create` entry's state and applies each later entry's `to` values. `body` is applied section by section.
- `difference` compares field by field. A list compares in order. `action` is `move` when only `column` differs, `renumber` when the code changed, else `edit`.
- The time of a new entry is now. When that is not after the ticket's latest entry, it follows that entry by 1 ms plus an amount under a second that comes from the change.
- A section starts at a heading of level 1 to 3 outside fenced code, and is named by the heading's text. Text before the first heading has an empty name, and sections with one name count as one. The fingerprint is the first 8 hex digits of the SHA-256 of the section's text, with line endings and trailing space evened out, and each relative link reduced to its file name.
- `create` is written with no values left out by guess: an empty field is left out of `state`, and reads as empty.

**Where it runs:**

- `mutate`: after its first refresh with no author, and at its end with the author. The acting handle is resolved before the lock, since that can run git, and a clone with no handle records an entry with `via` and no `by`.
- `Refresh`: when the table has rows, take the lock and drain it with no author. A failure is a warning. Shell completion refreshes the index only, and leaves the rows for the next command.
- `Reindex` and `Doctor`: after their refresh, with no author for what they found and with the author for what `Doctor` repaired.

- [x] **Step 1:** Add the entry, its file name and its folder in `store`, and the `pending` table in the index.
- [x] **Step 2:** Add the recorder, and call it from `mutate`, `Refresh`, `Reindex` and `Doctor`.
- [x] **Step 3:** Record documents and renumbering, and set `Via` in the three entry points.
- [x] **Step 4:** Add `internal/domain/history_test.go`: create, edit, move and link through the domain; a reorder that writes nothing; a hand edit recorded once and before a command's change; a ticket with no history; a branch switch and a reindex that leave git's status empty; two clones merged with different fields, and with a move in one and an edit in the other; a clock behind the latest entry; a move that rewrites another ticket's link and records nothing there; a renumber.
- [x] **Step 5:** Update `docs/wiki/guide/ticket-files.md`, and commit.

### Testing

- [x] **Unit** · `internal/domain/history_test.go`: the cases of Step 4.
- [x] **Feature** · N/A: the scratch projects of the Manual cover the three entry points.
- [x] **Verification** · Spec VP-1 to VP-4.

##### Manual *(covers VP-1 to VP-4)*

The User Testing Guide's steps, and the same changes through MCP and in two clones.

## User Testing Guide

*Rehearsed 2026-12-28: driven once, 1 step corrected and re-driven.*

*Needs you: Setup step 2 (start the board).*

### Setup

1. The scratch project is already made. To start over, run this again:

   ```
   /tmp/claude-1000/s/804230398688/scratchpad/history/setup.sh
   ```

2. Start its board, and stop it with Ctrl+C when you finish:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/history/project
   XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/history/config /tmp/claude-1000/s/804230398688/scratchpad/history/diskette serve --port 7795 --open
   ```

3. Open a second terminal in the same folder, for the commands of the walkthrough:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/history/project
   export XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/history/config
   ```

### Walkthrough *(covers VP-1, VP-2, VP-4)*

1. On the board, drag `INK-0001` to In progress. Read its history, and expect a `create` entry from the setup, with `via: cli`, and a `move` entry with `by: ada` and `via: web`:

   ```
   tail -n +1 .diskette/history/INK-0001/*
   ```

2. Open `INK-0001` on the board, set the priority to High and change its description. Run the same command, and expect an `edit` entry for each save, with the old and the new priority and the name of the section.
3. Drag `INK-0003` to another place in the same lane. List its history, and expect only the one file from the setup:

   ```
   ls .diskette/history/INK-0003
   ```

4. Keep the board open in the browser. Open the file of `INK-0004` in your editor, change its title and save. Wait two seconds, then expect the `create` entry and one `edit` entry with no `by` and no `via`:

   ```
   tail -n +1 .diskette/history/INK-0004/*
   ```

### Two clones *(covers VP-3)*

5. Commit what you have, and make a second clone:

   ```
   git add -A
   git commit -m "Try the history"
   git clone -q . ../clone
   cd ../clone
   git config --local user.name "Ada Lovelace"
   git config --local user.email "ada@example.com"
   /tmp/claude-1000/s/804230398688/scratchpad/history/diskette whoami ada
   ```

6. In the clone, move `INK-0003` to another column and commit:

   ```
   /tmp/claude-1000/s/804230398688/scratchpad/history/diskette move INK-0003 todo
   git add -A
   git commit -m "Move INK-0003"
   ```

7. In the first project, change the priority of the same ticket, commit, and merge the clone. Expect a `CONFLICT` in the ticket's file only, and none in `.diskette/history/`. Both clones set the ticket's `updated` time, which git cannot merge:

   ```
   cd ../project
   /tmp/claude-1000/s/804230398688/scratchpad/history/diskette edit INK-0003 --priority Low
   git add -A
   git commit -m "Lower the priority of INK-0003"
   git pull --no-rebase --no-edit ../clone
   ```

8. Keep the first of the two `updated` lines, and finish the merge:

   ```
   sed -i '/^<<<<<<< /d; /^=======$/,/^>>>>>>> /d' docs/dev/todo/INK-0003/INK-0003-ticket-*.md
   git add -A
   git commit --no-edit
   ```

9. Read the history of the merged ticket. Expect a `create`, a `move` and an `edit` entry, and no output from `git status`:

   ```
   /tmp/claude-1000/s/804230398688/scratchpad/history/diskette list
   tail -n +1 .diskette/history/INK-0003/*
   git status --short
   ```

### Cleanup

1. Stop the board with Ctrl+C.
2. Remove the scratch project:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/history
   rm -r project clone config diskette
   ```
