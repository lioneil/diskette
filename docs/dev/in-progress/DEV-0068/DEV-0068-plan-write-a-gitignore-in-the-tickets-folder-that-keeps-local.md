# Write a .gitignore in the tickets folder that keeps local folders out of git

**Goal:** Make diskette keep every ticket's `artifacts/`, `sdd/` and local-kind folders out of git through a `.gitignore` in the tickets folder, which `diskette init` writes and `diskette doc` keeps; stop it writing to the repository's root `.gitignore`; and let `diskette doctor --fix` move an older project's root lines into the new file.

**Architecture:** One phase. `internal/config/config.go` gains the tickets folder's ignore file: `IgnoreKind` writes `**/KIND/` there, a new `IgnoreLocal` writes the `artifacts`, `sdd` and local-kind lines, and two new functions find and move the old root lines. `InitAt` calls `IgnoreLocal` before it makes the column folders. `Service.docSlot` in `internal/domain/docs.go` keeps calling `IgnoreKind`, which now writes the new file. `internal/health` gains the `gitignore` problem, reported only while the root `.gitignore` holds the old lines, and its fix. The README, the `doctor` help, the CLI script test and this repository's own two `.gitignore` files follow.

**Tech stack:** Go; git's `.gitignore` rules (a pattern in a folder's `.gitignore` is relative to that folder, and `**/name/` matches a folder of that name at any depth below it); the CLI script tests in `cmd/diskette/testdata/*.txtar`.

## Global constraints

- The ticket body is the spec: `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0068/DEV-0068-ticket-write-a-gitignore-in-the-tickets-folder-that-keeps-local.md`, criteria 1 to 6 and the Amendments of 2026-12-15.
- The tickets folder's ignore file is `filepath.Join(c.TicketsDir(), ".gitignore")` (`docs/dev/.gitignore` by default). Its lines, in this order when `init` writes them: `**/artifacts/`, `**/sdd/`, then `**/KIND/` for each kind in `local_kinds` in config order (`**/progress/` by default).
- A line is added only when the file lacks it, and every other line is kept: `ensureLine` in `internal/config/config.go` already does this.
- No command writes to the repository's root `.gitignore` any more, except `diskette doctor --fix` removing diskette's old lines. When `root` is the project folder (`./`), the tickets folder's ignore file is the root `.gitignore`, and that file is where both kinds of line are.
- The old line for a kind, as `IgnoreKind` writes it today: `/ROOT/**/KIND/*`, where `ROOT` is `path.Clean(filepath.ToSlash(c.Root))`, or `/**/KIND/*` when that is `.`. A kind is one lowercase word (`^[a-z][a-z0-9]*$`, `docKindPattern` in `internal/domain/docs.go`).
- The problem kind is `gitignore`, placed after `merge-driver` in `health.Kinds` and in `Fix`'s order. Its message, with the tickets folder's path relative to the project in place of `docs/dev`:

  ```
  .gitignore has the old lines for local ticket folders; diskette doctor --fix moves them to docs/dev/.gitignore
  ```

  Its fixed message:

  ```
  moved the local ticket folder lines to docs/dev/.gitignore
  ```

- A tickets folder's `.gitignore` that lacks a line is never reported by `check` or `doctor`.
- No ticket code, plan, phase or task label in source, tests or commit messages. Commit subjects are imperative Conventional Commits, with no trailer of any kind: attribution is off and binds every subagent.
- No em or en dashes in any string, comment or doc; no negative parallelisms.

## Code grounding

Confidence notes: the functions and tests below were read on 2026-12-15. Git's reading of `**/progress/` in `docs/dev/.gitignore` is untested until Task 1's script test runs `git check-ignore` on a progress file.

- Modify: `internal/config/config.go`: `IgnoreKind` writes `**/KIND/` to the tickets folder's `.gitignore`; new `IgnoreLocal() error`; new `OldIgnoreKinds() ([]string, error)` and `MoveOldIgnores() error`; `InitAt` calls `IgnoreLocal` after writing `.diskette/` and before the column loop, in place of its `IgnoreKind` loop at the end.
  - Reuse: `ensureLine` (adds a line once, creating the file); `store.Write` for the rewrite of the root file, as `ensureLine` uses it.
  - Shared defaults: callers of `IgnoreKind`: `InitAt` (moves to `IgnoreLocal`) and `Service.docSlot` in `internal/domain/docs.go` (unchanged call, new file). `diskette import` reaches `InitAt` through `internal/importer/importer.go` (`config.InitAt(dir, p.key, "", ...)`), so an import writes the new file too.
  - Tests: core (it rewrites a file the project owns). Updates `TestInitWritesTheProject`, `TestIgnoreKindAppendsTheLineOnce` and `TestIgnoreKindWithTheProjectFolderAsRoot` in `internal/config/config_test.go`, and adds `TestMoveOldIgnores`.
  - Layers: config; the CLI, MCP and API reach `IgnoreKind` through `Service.Doc`.
- Modify: `internal/domain/docs.go`: the comments on `Doc` and `docSlot` say "the tickets folder's .gitignore".
  - Tests: updates `TestDocAddsAFileOnceAndIgnoresLocalKinds` in `internal/domain/domain_test.go`.
- Modify: `internal/health/health.go`: `Kinds` gains `gitignore` after `merge-driver`; a new scanner step `gitignore`, run after `s.mergeDriver` in `scan`.
  - Reuse: `mergeDriver` in the same file, the closest setup-state rule (it reads a file outside the tickets and adds one finding with the file's path).
  - Tests: core. Adds `TestOldIgnoreLinesAreReportedAndMoved` to `internal/health/health_test.go`, mirroring `TestScanReportsTheMergeDriver` and `TestFixInstallsTheMergeDriver`.
- Modify: `internal/health/fix.go`: `Fix`'s kind list gains `gitignore` after `merge-driver`, handled by a new `moveIgnores(cfg)` that calls `cfg.MoveOldIgnores()`, mirroring `installDriver`; the doc comment on `Fix` names it.
- Modify: `internal/cli/doctor.go`: the `doctor` command's `Long` text says `--fix` also moves the old lines.
- Modify: `cmd/diskette/testdata/content.txtar`: the root `.gitignore` checks become checks of `docs/dev/.gitignore`, plus `git check-ignore` on an artifacts and an sdd file.
- Modify: `README.md`: the line under the project tree that says `init` writes a line in the root `.gitignore`, and the tree itself.
- Modify: `.gitignore` and Create: `docs/dev/.gitignore` in this repository, written by running `diskette doctor --fix` (Task 4).

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| User Story | 1 to 6 | Manual steps 2 to 9 | Tasks 1 to 4; `TestInitWritesTheProject`, `TestIgnoreKindAppendsTheLineOnce`, `TestDocAddsAFileOnceAndIgnoresLocalKinds`, `TestMoveOldIgnores`, `TestOldIgnoreLinesAreReportedAndMoved`, `cmd/diskette/testdata/content.txtar` |

## Phase 1: the tickets folder's .gitignore

Everything that ships, with this repository migrated at the end.

### Task 1: write and keep the tickets folder's .gitignore

**Kind:** core (rewrites files the project owns)
**Breaking cases:** a tickets folder `.gitignore` that already holds `*.tmp` and `**/progress/`, without a trailing newline, gets only `**/artifacts/` and `**/sdd/` added (existing lines, targets duplication and the missing newline); a project whose `root` is `./` writes `**/progress/` to the root `.gitignore`, which is then the tickets folder's file (targets the path).

**Files:**

- Modify: `internal/config/config.go`
- Modify: `internal/domain/docs.go`
- Modify: `cmd/diskette/testdata/content.txtar`
- Test: `internal/config/config_test.go`, `internal/domain/domain_test.go`

**Interfaces:**

- Consumes: `ensureLine(path, line string) error`, `(*Config).TicketsDir() string`, `(*Config).LocalKinds []string`.
- Produces: `(*Config).IgnoreKind(kind string) error` (new file and line); `(*Config).IgnoreLocal() error`.

- [ ] **Step 1: Update and add the tests.**
  - `TestInitWritesTheProject`: `docs/dev/.gitignore` is exactly `**/artifacts/\n**/sdd/\n**/progress/\n`, and the root `.gitignore` does not exist (`os.Stat` gives `fs.ErrNotExist`); the `.diskette/.gitignore` check stays.
  - `TestIgnoreKindAppendsTheLineOnce`: with `docs/dev/.gitignore` holding `*.tmp` (no newline) and the root `.gitignore` holding `/dist`, two calls of `IgnoreKind("progress")` leave `docs/dev/.gitignore` as `*.tmp\n**/progress/\n` and the root file as `/dist`.
  - `TestIgnoreKindWithTheProjectFolderAsRoot`: with `Root: "./"`, `IgnoreKind("progress")` writes `**/progress/\n` to the root `.gitignore`.
  - `TestDocAddsAFileOnceAndIgnoresLocalKinds`: the `notes` kind's line is `**/notes/` in `docs/dev/.gitignore` (read with `read(t, s, "docs/dev/.gitignore")`), and the root `.gitignore` does not exist.
  - `cmd/diskette/testdata/content.txtar`: lines 17 and 18 (`grep '^/docs/dev/\*\*/progress/\*$' .gitignore` and `! grep 'progress-\*\.md' .gitignore`) become the four lines below; testscript's `grep` fails on a missing file, so the old negative grep goes:

    ```
    grep '^\*\*/artifacts/$' docs/dev/.gitignore
    grep '^\*\*/sdd/$' docs/dev/.gitignore
    grep '^\*\*/progress/$' docs/dev/.gitignore
    ! exists .gitignore
    ```

    After the line `! exec git check-ignore -q docs/dev/backlog/ABC-0003/ABC-0003-ticket-show-a-progress-bar.md`, add the two lines below (git checks the path against the patterns, so the files need not exist):

    ```
    exec git check-ignore -q docs/dev/backlog/ABC-0003/artifacts/shot.png
    exec git check-ignore -q docs/dev/backlog/ABC-0003/sdd/notes.md
    ```
- [ ] **Step 2: Implement.**
  - A helper `func (c *Config) ignoreFile() string { return filepath.Join(c.TicketsDir(), ".gitignore") }`.
  - `IgnoreKind(kind)` calls `ensureLine(c.ignoreFile(), "**/"+kind+"/")`, after `os.MkdirAll(c.TicketsDir(), 0o755)` so the folder exists. Its comment: `// IgnoreKind adds the line that keeps every ticket's KIND folder out of git to the tickets folder's .gitignore, once.`
  - `IgnoreLocal()` adds `**/artifacts/`, `**/sdd/`, then calls `IgnoreKind` for each of `c.LocalKinds`, in that order. Comment: it keeps every ticket's artifacts, sdd and local-kind folders out of git through the tickets folder's `.gitignore`.
  - In `InitAt`, call `c.IgnoreLocal()` after the loop that writes `.diskette/` files and before the column loop, and delete the `IgnoreKind` loop at the end.
  - In `internal/domain/docs.go`, the comments on `Doc` (`A kind in local_kinds is first added to the project's .gitignore`) and on `docSlot` say `the tickets folder's .gitignore`.
- [ ] **Step 3: Run the tests.**

  ```
  gofmt -l internal/
  go test ./internal/config/ ./internal/domain/ ./cmd/diskette/
  ```

- [ ] **Step 4: Commit** with the subject `feat: keep local ticket folders out of git from the tickets folder`.

### Task 2: move an older project's root lines

**Kind:** core (removes lines from the project's root `.gitignore`)
**Breaking cases:** a root `.gitignore` with Windows line endings, other lines before and after, and old lines for two kinds (`progress`, and `notes`, which is no longer in `local_kinds`) keeps its other lines with their `\r\n` and loses only the two old lines (targets the rewrite); a second `doctor --fix` finds nothing (targets a repeat).

**Files:**

- Modify: `internal/config/config.go`
- Modify: `internal/health/health.go`
- Modify: `internal/health/fix.go`
- Modify: `internal/cli/doctor.go`
- Test: `internal/config/config_test.go`, `internal/health/health_test.go`

**Interfaces:**

- Consumes: `ensureLine`, `(*Config).IgnoreLocal() error`, `(*Config).IgnoreKind(kind string) error`, `store.Write(path string, data []byte, expectedHash string)` as `ensureLine` calls it.
- Produces: `(*Config).OldIgnoreKinds() ([]string, error)`; `(*Config).MoveOldIgnores() error`; problem kind `gitignore`.

- [ ] **Step 1: Write the tests.**
  - `internal/config/config_test.go`, `TestMoveOldIgnores`: a config with `Root: "docs/dev"` and `LocalKinds` `progress`; root `.gitignore` is `/dist\r\n/docs/dev/**/progress/*\r\n*.log\r\n/docs/dev/**/notes/*\r\n`. `OldIgnoreKinds()` returns `progress` and `notes`, in file order. After `MoveOldIgnores()`, the root file is `/dist\r\n*.log\r\n`, `docs/dev/.gitignore` is `**/artifacts/\n**/sdd/\n**/progress/\n**/notes/\n`, and `OldIgnoreKinds()` returns none. A second case: a root `.gitignore` holding only `/docs/dev/**/progress/*\n` is removed by `MoveOldIgnores()`. A third: with `Root: "./"`, a root `.gitignore` of `/**/progress/*\n` becomes `**/artifacts/\n**/sdd/\n**/progress/\n`.
  - `internal/health/health_test.go`, `TestOldIgnoreLinesAreReportedAndMoved`: on `setup(t)` (a fresh `config.Init`), with `docs/dev/.gitignore` rewritten by hand to `**/progress/\n`, `Scan` reports no `gitignore` problem; after writing the root `.gitignore` as `/docs/dev/**/progress/*\n`, it reports one with the message `.gitignore has the old lines for local ticket folders; diskette doctor --fix moves them to docs/dev/.gitignore` and the path `.gitignore`; `Fix(cfg, nil)` returns one fixed problem of kind `gitignore` with the message `moved the local ticket folder lines to docs/dev/.gitignore`; a second `Scan` finds no `gitignore` problem.
- [ ] **Step 2: Implement.**
  - `OldIgnoreKinds` reads the root `.gitignore` (`filepath.Join(c.Dir, ".gitignore")`; a missing file gives no kinds) and returns the kind of each line that, with a trailing `\r` trimmed, matches the old form. Build the pattern from the root prefix `IgnoreKind` used to write (`/` + the cleaned root + `/`, or `/` for `.`): `^` + `regexp.QuoteMeta(prefix)` + `\*\*/([a-z][a-z0-9]*)/\*$`.
  - `MoveOldIgnores` gets the old kinds; with none it returns nil. Otherwise it calls `IgnoreLocal()`, then `IgnoreKind` for each old kind (a kind no longer in `local_kinds` keeps its folder ignored), then rewrites the root `.gitignore` without the old lines: split on `\n`, drop each line whose `\r`-trimmed form matches, join with `\n`, and write it with `store.Write`; when no line with text is left, remove the file with `os.Remove`. With `root: ./` the two files are the same, so the new lines are added before the old ones are removed, reading the file afresh.
  - `health.go`: `Kinds` gains `gitignore` right after `merge-driver`. A scanner step after `s.mergeDriver` in `scan`:

    ```go
    // gitignore finds the root .gitignore lines older diskette wrote for local ticket folders, which now belong in the
    // tickets folder's .gitignore.
    func (s *scanner) gitignore() error {
    	kinds, err := s.cfg.OldIgnoreKinds()
    	if err != nil || len(kinds) == 0 {
    		return err
    	}
    	target := path.Join(s.rel(s.cfg.TicketsDir()), ".gitignore")
    	s.add("gitignore", "", ".gitignore has the old lines for local ticket folders; diskette doctor --fix moves them to "+target, filepath.Join(s.cfg.Dir, ".gitignore"))
    	return nil
    }
    ```

    With `root: ./`, `s.rel` of the project folder is `.`, and `path.Join` gives `.gitignore`.
  - `fix.go`: `Fix`'s kind list gains `gitignore` after `merge-driver`, with `case "gitignore": message, err = moveIgnores(cfg)`; `moveIgnores` calls `cfg.MoveOldIgnores()` and returns `"moved the local ticket folder lines to " + path.Join(rel(cfg, cfg.TicketsDir()), ".gitignore")`. The `Fix` doc comment lists the kind.
  - `doctor.go`: the `Long` text ends with ` --fix also moves the old lines for local ticket folders from the root .gitignore to the tickets folder's .gitignore.`
- [ ] **Step 3: Run the tests.**

  ```
  gofmt -l internal/
  go vet ./...
  go test ./internal/config/ ./internal/health/ ./internal/cli/ ./cmd/diskette/
  ```

- [ ] **Step 4: Commit** with the subject `feat: move old local folder lines out of the root gitignore`.

### Task 3: the README

**Kind:** peripheral (docs)
**Breaking cases:** N/A: text only.

**Files:**

- Modify: `README.md`

- [ ] **Step 1: The project tree** under "How tickets are stored": after the `docs/dev/` line, add `  .gitignore              keeps each ticket's artifacts, sdd and progress folders out of git`, aligned with the tree's other comments.
- [ ] **Step 2: The paragraph** that reads `` `init` also writes `.gitattributes` at the repository root, for the merge driver of `.diskette/sequence`, and a line in the root `.gitignore` that keeps progress notes out of git. `` becomes:

  ```
  `init` also writes `.gitattributes` at the repository root, for the merge driver of `.diskette/sequence`, and `docs/dev/.gitignore`, which keeps every ticket's `artifacts/`, `sdd/` and `progress/` folders out of git, along with the folder of any kind listed in `local_kinds`. A column folder with one of those names would be ignored too. A project made by an older diskette keeps those lines in the root `.gitignore`, and `diskette doctor --fix` moves them.
  ```

- [ ] **Step 3: Run the spelling check:**

  ```
  cd web
  npm run lint
  ```

- [ ] **Step 4: Commit** with the subject `docs: describe the tickets folder gitignore`.

### Task 4: migrate this repository

**Kind:** peripheral (this repository's own files)
**Breaking cases:** N/A: one run of the new fix.

**Files:**

- Modify: `.gitignore`
- Create: `docs/dev/.gitignore`

- [ ] **Step 1: See the problem, fix it, and check again.** Expect the one `gitignore` problem, the fixed line, then `no problems`:

  ```
  cd /storage/development/lioneil/diskette
  go run ./cmd/diskette check
  go run ./cmd/diskette doctor --fix
  go run ./cmd/diskette check
  ```

- [ ] **Step 2: Expect the two files.** The root `.gitignore` keeps all its lines except `/docs/dev/**/progress/*`, and `docs/dev/.gitignore` is `**/artifacts/`, `**/sdd/`, `**/progress/`. Expect `git status --short` to show only those two files, and no file under any `progress/` folder:

  ```
  git diff .gitignore
  cat docs/dev/.gitignore
  git status --short
  ```

- [ ] **Step 3: Commit** the two files with the subject `chore: move the local ticket folder lines into the tickets folder`.

### Testing

- [ ] **Unit** · `internal/config/config_test.go`: `TestInitWritesTheProject`, `TestIgnoreKindAppendsTheLineOnce`, `TestIgnoreKindWithTheProjectFolderAsRoot`, `TestMoveOldIgnores`; `internal/domain/domain_test.go`: `TestDocAddsAFileOnceAndIgnoresLocalKinds`; `internal/health/health_test.go`: `TestOldIgnoreLinesAreReportedAndMoved`.
- [ ] **Feature** · `cmd/diskette/testdata/content.txtar` (run by `go test ./cmd/diskette/`): `init` writes `docs/dev/.gitignore`, no root `.gitignore`, and git ignores a ticket's progress, artifacts and sdd files.
- [ ] **Verification** · Criteria 1 to 6 of the ticket, through the Manual below.

##### Manual *(covers criteria 1 to 6)*

1. Build diskette:

   ```
   cd /storage/development/lioneil/diskette
   make build
   ```

2. Make a scratch project and expect `docs/dev/.gitignore` with the three lines, and no root `.gitignore`:

   ```
   mkdir /tmp/claude-1000/s/558495406674/scratchpad/ignore
   cd /tmp/claude-1000/s/558495406674/scratchpad/ignore
   git init -q
   /storage/development/lioneil/diskette/diskette init --key ABC --name Shop
   cat docs/dev/.gitignore
   ls .gitignore
   ```

3. Add a ticket with a progress document, a spec, an artifact and an sdd note, and expect `git status --short --untracked-files=all` to list the ticket file and the spec, and nothing under `progress/`, `artifacts/` or `sdd/`:

   ```
   /storage/development/lioneil/diskette/diskette new "Cache the config"
   /storage/development/lioneil/diskette/diskette doc ABC-0001 progress
   /storage/development/lioneil/diskette/diskette doc ABC-0001 spec
   mkdir -p docs/dev/backlog/ABC-0001/artifacts docs/dev/backlog/ABC-0001/sdd
   touch docs/dev/backlog/ABC-0001/artifacts/shot.png docs/dev/backlog/ABC-0001/sdd/notes.md
   git status --short --untracked-files=all
   ```

4. Expect still no root `.gitignore`:

   ```
   ls .gitignore
   ```

5. Add `notes` to `local_kinds` in `.diskette/config.yml` with an editor, add a notes document, and expect `**/notes/` as the last line of `docs/dev/.gitignore`:

   ```
   /storage/development/lioneil/diskette/diskette doc ABC-0001 notes
   cat docs/dev/.gitignore
   ```

6. Remove the `**/sdd/` line from `docs/dev/.gitignore` with an editor, and expect `diskette check` to print `no problems`:

   ```
   /storage/development/lioneil/diskette/diskette check
   ```

7. Make the project look like one an older diskette made: write the old root line, delete `docs/dev/.gitignore`, and expect `check` to report the `gitignore` problem and exit 1:

   ```
   printf '/dist\n/docs/dev/**/progress/*\n' > .gitignore
   rm docs/dev/.gitignore
   /storage/development/lioneil/diskette/diskette check
   ```

8. Fix it, and expect the fixed line, the root `.gitignore` holding only `/dist`, `docs/dev/.gitignore` holding the three lines, and `check` printing `no problems`:

   ```
   /storage/development/lioneil/diskette/diskette doctor --fix
   cat .gitignore
   cat docs/dev/.gitignore
   /storage/development/lioneil/diskette/diskette check
   ```

9. Cleanup:

   ```
   rm -rf /tmp/claude-1000/s/558495406674/scratchpad/ignore
   ```

## User Testing Guide

*Needs you: nothing beyond the Walkthrough.*

### Setup

1. Claude built diskette from the branch with `make build` and made a scratch project, `$HOME/diskette-ignore`, with `diskette init`. To make it again:

   ```
   cd /storage/development/lioneil/diskette
   make build
   mkdir "$HOME/diskette-ignore"
   cd "$HOME/diskette-ignore"
   git init -q
   /storage/development/lioneil/diskette/diskette init --key ABC --name Shop
   ```

### Walkthrough

1. Go to the scratch project, and expect the tickets folder's `.gitignore` with three lines, and no `.gitignore` at the root:

   ```
   cd "$HOME/diskette-ignore"
   cat docs/dev/.gitignore
   ls .gitignore
   ```

   ```
   **/artifacts/
   **/sdd/
   **/progress/
   ls: cannot access '.gitignore': No such file or directory
   ```

2. Add a ticket with a spec, a progress document, an artifact and an agent note:

   ```
   /storage/development/lioneil/diskette/diskette new "Cache the config"
   /storage/development/lioneil/diskette/diskette doc ABC-0001 spec
   /storage/development/lioneil/diskette/diskette doc ABC-0001 progress
   mkdir -p docs/dev/backlog/ABC-0001/artifacts docs/dev/backlog/ABC-0001/sdd
   touch docs/dev/backlog/ABC-0001/artifacts/shot.png docs/dev/backlog/ABC-0001/sdd/notes.md
   ```

3. Ask git what it would commit, and expect the ticket and its spec, with nothing from `progress/`, `artifacts/` or `sdd/`:

   ```
   git status --short --untracked-files=all
   ```

4. Make the project look like one an older diskette made, with the old line in the root `.gitignore`, and expect `check` to report it:

   ```
   printf '/dist\n/docs/dev/**/progress/*\n' > .gitignore
   rm docs/dev/.gitignore
   /storage/development/lioneil/diskette/diskette check
   ```

5. Move the lines with `doctor --fix`, and expect the root `.gitignore` to keep only `/dist`, the tickets folder's `.gitignore` to have its three lines again, and `check` to find nothing:

   ```
   /storage/development/lioneil/diskette/diskette doctor --fix
   cat .gitignore
   cat docs/dev/.gitignore
   /storage/development/lioneil/diskette/diskette check
   ```

6. Read the README's "How tickets are stored" section on the branch, which shows `docs/dev/.gitignore` in the project tree and says what it ignores:

   ```
   /storage/development/lioneil/diskette/README.md
   ```

### Cleanup

1. Remove the scratch project:

   ```
   rm -rf "$HOME/diskette-ignore"
   ```
