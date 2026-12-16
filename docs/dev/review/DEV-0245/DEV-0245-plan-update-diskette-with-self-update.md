# Update diskette with self-update

**Goal:** `diskette self-update [--version V]` replaces the running diskette with the latest release, or the release `--version` names, at the path it runs from, checks the archive's SHA-256 first, swaps atomically on every system including Windows while diskette runs, and refuses a source build, an unwritable folder and a bad download with the installed binary unchanged.

**Architecture:** one file, `internal/cli/selfupdate.go`, holds the command and its small functions (read `checksums.txt`, pick this platform's archive, download, verify, unpack to `.diskette.new`); two package variables (`releasesURL`, `selfPath`) are the seams a test points at an `httptest` server and a temporary folder. The one OS-specific step, the swap, and the Windows cleanup of `diskette.exe.old` live in `selfupdate_unix.go` and `selfupdate_windows.go`, the repo's per-OS pattern. `Execute` calls the cleanup before cobra parses arguments, so `--version` runs clean up too.

**Tech stack:** Go, cobra, `net/http`, `crypto/sha256`, `archive/tar`, `compress/gzip`, `archive/zip`, `golang.org/x/mod/semver`, GitHub Actions.

## Global constraints

- The command is CLI only: no MCP tool and no `/api/v1` route.
- The release base URL defaults to `https://github.com/lioneil/diskette/releases`. `checksums.txt` is `releases/latest/download/checksums.txt`, or `releases/download/v<version>/checksums.txt` with `--version`; the archive is `releases/download/v<version>/<archive>`.
- The archive name is `diskette_<version>_<GOOS>_<GOARCH>.tar.gz`, or `.zip` when GOOS is `windows`. The version is read from that name in the `checksums.txt` line. A `--version` value may start with `v`, which is removed.
- The archive member is `diskette`, or `diskette.exe` on Windows, at the archive root. The new binary is staged as `<dir>/.diskette.new` with mode 0755, where `<dir>` is the folder of the resolved binary.
- Windows keeps the old binary as `diskette.exe.old` beside the binary. A failure of the last rename puts `diskette.exe.old` back. Every diskette run on Windows starts by removing `<binary>.old` when it exists, ignoring the error, before cobra parses the arguments. Other systems have no such step.
- Every request waits at most 30 seconds for the server's response.
- Steps stop at the first refusal, in this order: a `dev` build; the binary's folder; `checksums.txt` and the platform's line; the version comparison; the download and its checksum; the unpack; the swap. A failure after the download removes `.diskette.new`.
- Success output: `Downloading diskette <version> for <GOOS>/<GOARCH>`, then `Updated diskette <old> to <new>`. When `liveBoards` lists a board or `tray.lock` is held, a final `hint: running boards and the tray keep diskette <old> until they restart`.
- Equal versions print `diskette <v> is already the latest release`, or `diskette <v> is already installed` with `--version`, download no archive and exit 0. A running version newer than the latest release, with no `--version`, prints `diskette <v> is newer than the latest release <latest>`, changes nothing and exits 0. Versions compare with `golang.org/x/mod/semver` on `v`-prefixed strings.
- Errors, each with an `error:` line and a `hint:` line:

  | Case | Kind | Message | Hint |
  |---|---|---|---|
  | `dev` build | Validation | `this diskette was built from source` | `run git pull and make build in its repository` |
  | Folder not writable (a temporary file cannot be created and removed there) | Validation | `cannot write to <dir>` | `run diskette self-update as a user who can write to <dir>, or install again with install.sh and DISKETTE_INSTALL_DIR` |
  | Network failure | Internal | `could not reach GitHub: <reason>` | `check the connection and run diskette self-update again` |
  | No such release (HTTP 404) | NotFound | `release <v> was not found`, or `no release was found` without `--version` | `see https://github.com/lioneil/diskette/releases` |
  | No archive for this platform | NotFound | `release <v> has no archive for <GOOS>/<GOARCH>`, or `the latest release has no archive for <GOOS>/<GOARCH>` without `--version` | `see https://github.com/lioneil/diskette/releases` |
  | Checksum mismatch | Internal | `checksum mismatch: expected <a>, got <b>` | `run diskette self-update again; the installed diskette is unchanged` |
  | Cannot unpack or swap | Internal | `could not install the new diskette: <reason>` | `the installed diskette is unchanged` |

- Exit codes follow `fail.ExitCode`: Validation and NotFound exit 2, Internal exits 1.
- The release workflow's `install` job runs the installed binary's `self-update --version 0.1.0` on all six platforms and checks that `--version` then prints `diskette 0.1.0`.
- Safety rule for every Manual and guide step: self-update runs only on a copy of a binary in a scratch folder under `/tmp`, never on the diskette in `~/.local/bin` or the repo binary; every step that starts boards or the tray uses scratch `HOME` and `XDG_CONFIG_HOME` values; nothing touches the real autostart or the real user database.
- No ticket codes, phase or task words, or "the spec" in source, tests, comments or commit messages. Conventional Commits, subject only, no attribution of any kind.

## Code grounding

- Create: `internal/cli/selfupdate.go`: the `self-update` command, the two test seams, and the functions that read `checksums.txt`, download, verify and unpack.
  - Reuse: the command shape mirrors `upCmd` in `internal/cli/up.go` (`cobra.Command` with `Use`, `Short`, `Long`, `Args: args(0, ...)`, `c.Flags()` for the flag). Errors go through `fail.New` as `startBoard` in `up.go` does. The checksum parsing, the archive naming and the `.diskette.new` staging mirror `install.sh` (lines 248 to 304: `checksums.txt` lines are `<hash> <name>`, the version is the archive name without `diskette_` and `_<os>_<arch>.tar.gz`). The check that boards or the tray run mirrors `up.go`: `openBoards` and `liveBoards` (`internal/cli/boards.go`) for boards, and `lock.TryAcquire(filepath.Join(dir, "tray.lock"))` from `startTray`, where a failed acquire means a tray holds the lock; the new code releases the lock it gets at once, as `startTray` does. A new file is needed since no code downloads or unpacks anything yet.
  - Shared defaults: none changed.
  - Tests: `internal/cli/selfupdate_test.go`, core. It mirrors `errors_test.go`: the `run(t, args...)` helper runs `Execute` in process with buffers.
  - Layers: CLI only. The server (`internal/`), the API, the MCP tools and the web board do not change: updating the binary is a local file operation that no board reads. No existing function does it.
- Create: `internal/cli/selfupdate_unix.go` (`//go:build !windows`): `swapBinary` renames the staged file over the binary; `cleanAfterUpdate` does nothing.
  - Reuse: per-OS file pair mirrors `detach_unix.go` and `detach_windows.go` (`startDetached`). The rename mirrors `mv -f "$dir/.diskette.new" "$dir/diskette"` in `install.sh` line 301.
  - Tests: covered by the good-update case in `selfupdate_test.go`.
  - Layers: CLI only.
- Create: `internal/cli/selfupdate_windows.go` (`//go:build windows`): `swapBinary` renames the running binary to `diskette.exe.old` and puts the staged file in its place; `cleanAfterUpdate` removes `<binary>.old`.
  - Reuse: mirrors `detach_windows.go` for the build tag. The staging and the swap mirror `install.ps1` line 129 (`$exe.new`), which the install script swaps over the binary.
  - Tests: `internal/cli/selfupdate_windows_test.go`, core: the swap while a copy of the test binary runs, and the cleanup after it exits.
  - Layers: CLI only.
- Modify: `internal/cli/root.go`: `Execute` calls `cleanAfterUpdate()` as its first statement, and `root.AddCommand(...)` gains `a.selfUpdateCmd()` after `a.sequenceCmd()`.
  - Shared defaults: `Execute` has callers `cmd/diskette/main.go` and the in-process `run` helper of `errors_test.go`; neither passes a value the change reads. On Linux and macOS the call does nothing; on Windows a test binary removes `<test binary>.old`, which does not exist.
  - Layers: CLI only; the single registration line is the whole change.
- Modify: `internal/cli/badge.go`: `writeBadge` prints a `hint: ` line under a plain INFO message when a hint is given, and `infoHint(message, hint string)` is added beside `info`.
  - Reuse: the plain `badgeWarn` branch of `writeBadge` already prints `hint: `; the colored branch already prints the hint of any kind. `info` is the sibling.
  - Shared defaults: `writeBadge` and `badge` with `badgeInfo` have one caller, `info`, which passes no hint (grep for `badgeInfo` in `internal/`), so no output changes. `badge_test.go` gains one row.
  - Tests: `internal/cli/badge_test.go`, one table row `plain info with a hint`.
- Modify: `go.mod` and `go.sum`: `golang.org/x/mod` joins the requirements with `go get golang.org/x/mod`.
- Modify: `.github/workflows/release.yml`: the `install` job gains `Self-update (Unix)` and `Self-update (Windows)` steps after the install steps; the header comment names the new check.
  - Reuse: mirrors the `Install (Unix)` and `Install (Windows)` steps (`$RUNNER_TEMP/bin` as the install folder, `shell: bash` and `shell: powershell`, `if: runner.os` conditions).
- Modify: `README.md` (Installation section after the sentence that ends `Run it again to upgrade.`, and the Commands table), `docs/wiki/work/releases.md` (the paragraph that starts `After publish, six install jobs`).
- Test: `internal/cli/selfupdate_test.go`, `internal/cli/selfupdate_windows_test.go` (`//go:build windows`), `internal/cli/badge_test.go`.

Confidence: high for the files and the flow, which mirror `install.sh`. Untested at plan time: the plan was not run, so every signature, the `semver` calls, the Windows rename of a running copy of the test binary, and the PowerShell step are unchecked until the tasks run.

Confidence notes:

- Version and archive from `checksums.txt`: mirrors `install.sh` (lines 248 to 295); the GitHub REST API was rejected for its 60 requests an hour, and reading the `/releases/latest` redirect for depending on its format.
- Standard library for download, checksum and unpacking: no self-update library; `golang.org/x/mod/semver` only for the comparison.
- Two package variables (`releasesURL`, `selfPath`) as test seams: mirrors `boardsDBPath` and `upWait` in `internal/cli`, which tests replace; building a fake `http.Client` transport was rejected since a real `httptest` server also covers URL building.
- Per-OS swap files: mirrors `detach_unix.go` and `detach_windows.go`; a `runtime.GOOS` branch in one file was rejected because the Windows file compiles only there and its test needs the build tag anyway.
- Windows test of the swap runs a copy of the test binary as the running program: a file opened with `os.Open` cannot be renamed on Windows (Go does not pass `FILE_SHARE_DELETE`), so an open file would not model a running executable; a Windows API call for a share-delete handle was rejected as more code.
- The restart hint through a new `infoHint`: `writeBadge` prints no `hint:` line under an INFO message today; printing the hint as a warning was rejected since an update that worked is not a warning.
- Untested: the plan was not run, so none of the code, the Windows rename test and the PowerShell step has been executed.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-8 | VP-1, VP-2 | Task 1; `selfupdate_test.go` `TestSelfUpdateReplacesTheBinary`; Task 3 |
| US-2 | AC-2 | VP-1 | Task 1; `TestSelfUpdateKeepsANewerVersion`, `TestSelfUpdateReplacesTheBinary` (`--version`); Phase 1 Manual |
| US-3 | AC-3 | VP-1 | Task 1; `TestSelfUpdateSkipsAnEqualVersion` |
| US-4 | AC-4, AC-8 | VP-2 | Task 1; `TestSelfUpdateRefusesAWrongChecksum`, `TestSelfUpdateRefusesAMissingPlatform`, `TestSelfUpdateRefusesAMissingRelease` |
| US-7 | AC-5 | VP-3 | Task 1; `TestSelfUpdateHintsWhenTheTrayRuns`; Phase 1 Manual |
| US-8 | AC-6, AC-9 | VP-3 | Task 2; `selfupdate_windows_test.go`; Task 3 |
| US-9 | AC-7 | VP-2 | Task 1; `TestSelfUpdateRefusesADevBuild`; Phase 1 Manual |

## Phase 1: The command, the swap and the cleanup

The command works end to end on Linux and macOS and on Windows, with its tests. It ships on its own: nothing else calls it, and the release workflow and the docs follow in Phase 2.

### Task 1: The update flow and the Unix swap

**Kind:** core (it downloads a program and replaces the running binary)
**Breaking cases:** a wrong checksum must leave the target's bytes and mode unchanged and leave no `.diskette.new` (a failure after the download, targets a half-installed binary); an equal version must make no archive request at all (targets a download before the comparison); a running `0.3.0-rc.1` against a latest `0.2.0` must change nothing without `--version` and downgrade with it (targets a comparison that mishandles a prerelease suffix).

**Files:**

- Create: `internal/cli/selfupdate.go`, `internal/cli/selfupdate_unix.go`
- Modify: `internal/cli/root.go`, `internal/cli/badge.go`, `go.mod`, `go.sum`
- Test: `internal/cli/selfupdate_test.go`, `internal/cli/badge_test.go`

**Interfaces:**

- Consumes: `func fail.New(kind Kind, message, hint string) *Error` with `fail.Validation`, `fail.NotFound`, `fail.Internal`; `func (a *app) info(message string)`; `func openBoards() (*userdb.DB, string, error)` and `func liveBoards(db *userdb.DB) ([]runningBoard, error)` (`internal/cli/boards.go`); `func lock.TryAcquire(path string) (*Lock, bool, error)` and `func (l *Lock) Release() error`; `var Version` (`internal/cli/root.go`); `func run(t *testing.T, args ...string) (int, string, string)` (`internal/cli/errors_test.go`); `semver.Compare(v, w string) int`.
- Produces, in `selfupdate.go`:

  ```go
  // releasesPage is the project's releases page, which the hints of a missing release point to.
  const releasesPage = "https://github.com/lioneil/diskette/releases"

  // releasesURL is the base of the release downloads. A test points it at a local server.
  var releasesURL = releasesPage

  // selfPath is the path of the running diskette with links resolved. A test points it at a copy in a temporary folder.
  var selfPath = func() (string, error) {
  	exe, err := os.Executable()
  	if err != nil {
  		return "", err
  	}
  	return filepath.EvalSymlinks(exe)
  }

  // updateResponseWait is how long a request waits for the server's response.
  const updateResponseWait = 30 * time.Second

  // release is this platform's archive of one release: its version, the archive's file name and its SHA-256 in hex.
  type release struct {
  	version, archive, sum string
  }

  // errNoRelease is the error fetch returns for an HTTP 404.
  var errNoRelease = errors.New("not found")

  // selfUpdateCmd is diskette self-update [--version V].
  func (a *app) selfUpdateCmd() *cobra.Command

  // selfUpdate runs the update steps for the version requested, or the latest release when requested is empty.
  func (a *app) selfUpdate(requested string) error

  // newUpdateClient is an HTTP client whose requests wait at most updateResponseWait for the server's response.
  func newUpdateClient() *http.Client

  // fetch returns the body of url, errNoRelease for an HTTP 404, and another error for any other failure.
  func fetch(client *http.Client, url string) ([]byte, error)

  // findRelease returns the line of checksums for goos and goarch, and false when it has none.
  func findRelease(checksums []byte, goos, goarch string) (release, bool)

  // archiveSuffix is the end of the archive name for goos and goarch: _<goos>_<goarch>.tar.gz, or .zip on windows.
  func archiveSuffix(goos, goarch string) string

  // verifyArchive returns an error naming both sums when the SHA-256 of data is not want.
  func verifyArchive(data []byte, want string) error

  // unpackBinary writes the diskette member of the archive in data (a zip on windows, a tar.gz elsewhere) to staged with mode 0755.
  func unpackBinary(data []byte, goos, staged string) error

  // writableFolder returns an error when a temporary file cannot be created and removed in dir.
  func writableFolder(dir string) error

  // oldVersionRuns reports whether a recorded board is running or a tray holds tray.lock. A failure to look says false.
  func oldVersionRuns() bool
  ```

  in `selfupdate_unix.go`:

  ```go
  // swapBinary renames the staged file over target.
  func swapBinary(staged, target string) error

  // cleanAfterUpdate does nothing: only Windows keeps the old binary.
  func cleanAfterUpdate()
  ```

  in `badge.go`:

  ```go
  // infoHint prints a status line on stdout with a hint under it.
  func (a *app) infoHint(message, hint string)
  ```

- [x] **Step 1: Add the dependency.** In `/storage/development/lioneil/diskette`, run:

  ```
  go -C /storage/development/lioneil/diskette get golang.org/x/mod
  ```

  `go.mod` then lists `golang.org/x/mod` as a direct requirement once `selfupdate.go` imports `golang.org/x/mod/semver`; run `go -C /storage/development/lioneil/diskette mod tidy` after Step 4 and keep only the `go.mod` and `go.sum` lines for `golang.org/x/mod`.
- [x] **Step 2: Write the tests** in `internal/cli/selfupdate_test.go`. Helpers first:
  - `type fakeRelease struct{ latest string; wrongSum, noPlatform, missing bool; archiveRequests atomic.Int32; requests atomic.Int32 }` and `func serveRelease(t *testing.T, r *fakeRelease, binary string) string`, which starts an `httptest.NewServer` and returns its URL. The handler counts every request in `requests`. It serves `/latest/download/checksums.txt` and `/download/v<latest>/checksums.txt` as `<sha256 hex>  diskette_<latest>_<runtime.GOOS>_<runtime.GOARCH>.<ext>` (plus a line for another platform, `diskette_<latest>_plan9_amd64.tar.gz`), `/download/v<latest>/<archive>` as the archive (counting `archiveRequests`), and answers 404 for every checksums request when `missing` is set. With `wrongSum` the line holds the sum of other bytes; with `noPlatform` the platform line is left out. A request for another version's `checksums.txt` answers 404.
  - `func buildArchive(t *testing.T, binary string) []byte` returns a `tar.gz` holding a file `diskette` with the content `binary` (mode 0755) and a file `README.md`, or a `zip` holding `diskette.exe` and `README.md` when `runtime.GOOS` is `windows`.
  - `func setupUpdate(t *testing.T, running, url string) string`: sets `Version = running`, `releasesURL = url` and `selfPath` to return `<dir>/diskette` where `dir := t.TempDir()` holds that file with the content `old binary` (mode 0755), sets `t.Setenv` for `HOME`, `XDG_CONFIG_HOME` and `AppData` to a second temporary folder (the board registry the hint check opens), restores the three package variables with `t.Cleanup`, and returns the path.
  - `TestSelfUpdateReplacesTheBinary`: running `0.1.0`, latest `0.2.0`; `run(t, "self-update")` exits 0, stdout holds `Updated diskette 0.1.0 to 0.2.0`, the file's content is `new binary`, its mode has the executable bits, and `.diskette.new` is gone. A second subtest sets running `0.3.0` and runs `self-update --version 0.2.0`, which downgrades: stdout holds `Updated diskette 0.3.0 to 0.2.0` and the file's content is `new binary`.
  - `TestSelfUpdateRefusesAWrongChecksum`: `wrongSum`; exit 1, stderr holds `error: checksum mismatch: expected ` and `hint: run diskette self-update again; the installed diskette is unchanged`; the file's content is still `old binary`; `.diskette.new` is absent.
  - `TestSelfUpdateSkipsAnEqualVersion`: running `0.2.0`, latest `0.2.0`; exit 0, stdout holds `diskette 0.2.0 is already the latest release`, `archiveRequests` is 0, the file is unchanged. A second run with `self-update --version v0.2.0` prints `diskette 0.2.0 is already installed` and `archiveRequests` is still 0.
  - `TestSelfUpdateKeepsANewerVersion`: running `0.3.0-rc.1`, latest `0.2.0`; exit 0, stdout holds `diskette 0.3.0-rc.1 is newer than the latest release 0.2.0`, `archiveRequests` is 0, the file is unchanged.
  - `TestSelfUpdateRefusesAMissingPlatform`: `noPlatform`; exit 2, stderr holds `the latest release has no archive for ` plus `runtime.GOOS + "/" + runtime.GOARCH` and the `hint: see https://github.com/lioneil/diskette/releases` line; the file is unchanged. With `--version 0.2.0` stderr holds `release 0.2.0 has no archive for `.
  - `TestSelfUpdateRefusesAMissingRelease`: `missing`; exit 2, stderr holds `error: no release was found`; the file is unchanged. With `--version 9.9.9` stderr holds `error: release 9.9.9 was not found`.
  - `TestSelfUpdateRefusesADevBuild`: running `dev`; exit 2, stderr holds `error: this diskette was built from source` and `hint: run git pull and make build in its repository`; `requests` is 0 (no request of any kind).
  - `TestSelfUpdateHintsWhenTheTrayRuns`: a good update with `tray.lock` held: the test first calls `openBoards()` and closes the database, so the registry file exists; `userdb.Path()` gives the registry path; `lock.TryAcquire(filepath.Join(filepath.Dir(path), "tray.lock"))` returns the lock for the test to hold, released with `t.Cleanup`. Stdout then ends with the line `hint: running boards and the tray keep diskette 0.1.0 until they restart`. A run with no lock held prints no `hint:` line.
  - In `internal/cli/badge_test.go`, one row of the table: `{"plain info with a hint", false, true, badgeInfo, "Updated diskette 0.1.0 to 0.2.0", "restart the boards", "Updated diskette 0.1.0 to 0.2.0\nhint: restart the boards\n"}`, with the columns the neighboring rows use.
- [x] **Step 3: Implement `badge.go`.** In `writeBadge`'s plain `badgeInfo` branch, after printing the message, print `hint: ` and the hint when the hint is not empty. Add `infoHint` beside `info`, calling `a.badge(a.stdout, badgeInfo, message, hint)`.
- [x] **Step 4: Implement `selfupdate.go`.** `selfUpdateCmd` has `Use: "self-update"`, `Short: "Replace diskette with the latest release"`, a `Long` that says it installs the latest release, or the release `--version` names (older ones and release candidates included), at the path it runs from; checks the archive's SHA-256 against the release's `checksums.txt`; refuses a source build, a folder it cannot write to and a bad download with the installed diskette left as it was; and says running boards and the tray keep the old version until they restart. `Args: args(0, "self-update [--version V]")`, the flag `c.Flags().StringVar(&requested, "version", "", "install this version, such as 0.3.0-rc.1, in place of the latest release")`, and `RunE` calls `a.selfUpdate(strings.TrimPrefix(requested, "v"))`. `selfUpdate` runs these steps in order and returns the first error:
  1. `Version == "dev"`: `fail.New(fail.Validation, "this diskette was built from source", "run git pull and make build in its repository")`.
  2. `path, err := selfPath()`, an error is `fail.Internal` with `could not find the diskette program: <reason>` and the hint `run diskette self-update from the installed diskette`. `dir := filepath.Dir(path)`; `writableFolder(dir)` failing returns the folder error of the Global constraints. `writableFolder` makes the file with `os.CreateTemp(dir, ".diskette-write-*")`, closes it and removes it.
  3. `client := newUpdateClient()`. The URL is `releasesURL + "/latest/download/checksums.txt"`, or `releasesURL + "/download/v" + requested + "/checksums.txt"`. `fetch` returning `errNoRelease` gives the NotFound error (`release <requested> was not found`, or `no release was found`); any other error gives the Internal network error. `findRelease(sums, runtime.GOOS, runtime.GOARCH)` returning false gives the NotFound no-archive error.
  4. Compare `semver.Compare("v"+Version, "v"+rel.version)`: zero prints `diskette <Version> is already installed` with `--version`, or `diskette <Version> is already the latest release` without; a positive result without `--version` prints `diskette <Version> is newer than the latest release <rel.version>`; both through `a.info` and return nil. A positive result with `--version` goes on.
  5. `a.info("Downloading diskette " + rel.version + " for " + runtime.GOOS + "/" + runtime.GOARCH)`; `fetch(client, releasesURL+"/download/v"+rel.version+"/"+rel.archive)` (an error maps as in step 3); `verifyArchive(data, rel.sum)` mismatch is the Internal checksum error.
  6. `staged := filepath.Join(dir, ".diskette.new")`, `defer os.Remove(staged)` (a no-op after a successful rename); `unpackBinary(data, runtime.GOOS, staged)` and `swapBinary(staged, path)` errors are the Internal `could not install the new diskette: <reason>` with hint `the installed diskette is unchanged`.
  7. `message := "Updated diskette " + Version + " to " + rel.version`; when `oldVersionRuns()` is true, `a.infoHint(message, "running boards and the tray keep diskette "+Version+" until they restart")`, otherwise `a.info(message)`.

  `newUpdateClient` clones `http.DefaultTransport.(*http.Transport)` and sets `ResponseHeaderTimeout = updateResponseWait`. `fetch` uses `client.Get`, returns `errNoRelease` for status 404, `fmt.Errorf("HTTP %d", status)` for any other status that is not 200, and `io.ReadAll(resp.Body)` otherwise. `findRelease` reads each line with `strings.Fields`, takes lines of two fields whose name starts with `diskette_` and ends with `archiveSuffix(goos, goarch)`, and the version is the name without the prefix and the suffix, as `install.sh` computes it. `verifyArchive` compares the lower-case hex of `sha256.Sum256(data)` with `strings.EqualFold`. `unpackBinary` reads the member named `diskette` (`diskette.exe` for `windows`) with `archive/tar` over `gzip.NewReader`, or `archive/zip` over `zip.NewReader(bytes.NewReader(data), int64(len(data)))`, writes it with `os.OpenFile(staged, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, 0o755)`, calls `os.Chmod(staged, 0o755)` so a umask does not narrow the mode, and returns `errors.New("the archive has no " + member)` when the member is missing. `oldVersionRuns` first calls `boardsDBPath()` and returns false when that file does not exist (`os.Stat` fails), so an update never creates the user's board registry or `tray.lock`; a tray or a board always creates the registry before it runs. Otherwise it opens `openBoards()`, returns true when `liveBoards(db)` lists a board, and otherwise returns true when `lock.TryAcquire(filepath.Join(filepath.Dir(dbPath), "tray.lock"))` returns `got` false with no error (calling `Release` when it got the lock); any error says false.
- [x] **Step 5: Implement `selfupdate_unix.go`** (`//go:build !windows`): `swapBinary` is `return os.Rename(staged, target)`; `cleanAfterUpdate` is empty. In `root.go`, add `a.selfUpdateCmd()` to `root.AddCommand(...)` after `a.sequenceCmd()`.
- [x] **Step 6: Run the tests.**

  ```
  go -C /storage/development/lioneil/diskette test ./internal/cli -run 'TestSelfUpdate|TestWriteBadge' -count=1
  ```

  Then format and vet:

  ```
  gofmt -l /storage/development/lioneil/diskette/internal/cli
  ```

  ```
  go -C /storage/development/lioneil/diskette vet ./internal/cli
  ```

- [x] **Step 7: Commit.** `feat: add self-update to replace diskette with a release`

### Task 2: The Windows swap and cleanup

**Kind:** core (it replaces a running executable, which Windows refuses to overwrite)
**Breaking cases:** the swap while the binary is running must succeed and leave the new content under the old name (targets a plain overwrite, which Windows refuses); a failed last rename must put `diskette.exe.old` back (targets a lost binary); the cleanup while the old binary still runs must leave `.old` and report nothing, and remove it once the process has exited (targets a cleanup that fails the run or never retries).

**Files:**

- Create: `internal/cli/selfupdate_windows.go`
- Modify: `internal/cli/root.go` (`Execute`)
- Test: `internal/cli/selfupdate_windows_test.go`

**Interfaces:**

- Consumes: `var selfPath func() (string, error)` (Task 1); `os.Rename`, `os.Remove`.
- Produces, in `selfupdate_windows.go`:

  ```go
  // swapBinary removes an old target.old, renames target to target.old, which Windows allows while target runs, and
  // renames the staged file to target. When the last rename fails it puts target.old back.
  func swapBinary(staged, target string) error

  // cleanAfterUpdate removes the .old file beside the running binary, ignoring any error.
  func cleanAfterUpdate()
  ```

- [x] **Step 1: Write the test** in `internal/cli/selfupdate_windows_test.go` (`//go:build windows`):
  - `TestHoldProcess`: when the environment variable `DISKETTE_TEST_HOLD` is empty it calls `t.Skip`; otherwise it reads standard input until it closes (`io.Copy(io.Discard, os.Stdin)`). It is the program the next test starts.
  - `TestSwapWhileRunning`: `dir := t.TempDir()`; copy `os.Args[0]` to `filepath.Join(dir, "diskette.exe")`; start that copy with `exec.Command(target, "-test.run=^TestHoldProcess$")`, the environment `DISKETTE_TEST_HOLD=1`, and a pipe from `cmd.StdinPipe()`; write `new binary` to `filepath.Join(dir, ".diskette.new")`; `swapBinary(staged, target)` returns nil while the copy runs; reading `target` gives `new binary`; `target + ".old"` exists. Set `selfPath` to return `target` (restore it with `t.Cleanup`). `cleanAfterUpdate()` while the copy runs leaves `target + ".old"` in place. Close the pipe, `cmd.Wait()`, then poll for up to 5 seconds, calling `cleanAfterUpdate()` each 100 ms, until `target + ".old"` no longer exists; failing the poll is `t.Fatal`.
  - `TestSwapPutsTheOldBinaryBack`: a `staged` path that does not exist and a `target` file holding `old binary`; `swapBinary` returns an error, `target` holds `old binary` again, and `target + ".old"` is gone.
- [x] **Step 2: Implement `selfupdate_windows.go`.** `swapBinary`: `old := target + ".old"`; `os.Remove(old)` ignoring its error (a missing file is the usual case; one that is still open stays, and the rename after it then fails with the error returned); `os.Rename(target, old)`, an error is returned; `os.Rename(staged, target)`, and on an error `os.Rename(old, target)` and return the first error. `cleanAfterUpdate`: `path, err := selfPath()`, return on an error, then `os.Remove(path + ".old")` ignoring the result.
- [x] **Step 3: Call the cleanup first.** In `Execute` in `internal/cli/root.go`, add `cleanAfterUpdate()` as the first statement, with the comment `// A Windows update leaves the old binary beside the new one; remove it before anything else runs, --version and --help included.`
- [x] **Step 4: Check the build on each system.**

  ```
  go -C /storage/development/lioneil/diskette build ./...
  ```

  ```
  env GOOS=windows go -C /storage/development/lioneil/diskette vet ./internal/cli
  ```

  ```
  env GOOS=darwin CGO_ENABLED=0 go -C /storage/development/lioneil/diskette vet ./internal/cli
  ```

  The Windows test itself runs on the `windows-latest` job of `ci.yml`, started by hand on the branch (Testing, Verification).
- [x] **Step 5: Commit.** `feat: swap the binary aside on Windows while diskette runs`

### Testing

- [x] **Unit** · `internal/cli/selfupdate_test.go`: good update and downgrade with `--version`, wrong checksum, equal version with no archive request, newer running version, missing platform, 404, `dev` build with no request, an archive with no binary, `--version latest` refused with no request (the restart hint's tests were removed after review, since Testing effort does not cover an informational line); `internal/cli/selfupdate_windows_test.go` (Windows runner): swap while the copy of the test binary runs, cleanup after it exits, rollback.
- [x] **Feature** · N/A: the unit cases run the command through `Execute` against a local server; the Manual below runs the built binary against the real release.
- [x] **Verification** · Spec VP-1, VP-2 and VP-3 (the Linux parts and the Windows unit test): tick when the Manual below holds, the unit tests pass on Linux, and `ci.yml` started by hand on the branch passes its `test (windows-latest)` job. The six-platform install step runs at the first release-candidate tag. Held 2026-12-16: Manual 1 to 10 on Linux against the real v0.1.0, `go test ./...` passed, and `ci.yml` run 49818697905 passed on ubuntu, macos and windows.

##### Manual *(covers VP-1, VP-2, VP-3)*

Every run uses a copy in `/tmp/claude-1000/s/755205061312/scratchpad/selfupdate` and scratch `HOME` and `XDG_CONFIG_HOME` folders `home` and `config` beside it. The real latest release is `v0.1.0`.

1. Build a copy stamped as a newer release candidate than the latest release, and one stamped older, plus the repo's own `dev` build:

   ```
   go -C /storage/development/lioneil/diskette build -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.2.0-local" -o /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/new/diskette ./cmd/diskette
   ```

   ```
   go -C /storage/development/lioneil/diskette build -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.0.9-local" -o /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/old/diskette ./cmd/diskette
   ```

   ```
   go -C /storage/development/lioneil/diskette build -o /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/dev/diskette ./cmd/diskette
   ```

2. Run the `dev` copy and expect `error: this diskette was built from source` with the hint `run git pull and make build in its repository`, exit code 2:

   ```
   env HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/home XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/config /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/dev/diskette self-update
   ```

3. Run the older copy and expect `Downloading diskette 0.1.0 for linux/amd64` and `Updated diskette 0.0.9-local to 0.1.0`:

   ```
   env HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/home XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/config /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/old/diskette self-update
   ```

   Then run it again with `--version` and expect `diskette 0.1.0`:

   ```
   /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/old/diskette --version
   ```

4. Build a copy stamped as the latest release (the updated older copy is now GitHub's real `0.1.0`, which has no `self-update`), run it, and expect `diskette 0.1.0 is already the latest release`; with `--version 0.1.0` expect `diskette 0.1.0 is already installed`:

   ```
   go -C /storage/development/lioneil/diskette build -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.1.0" -o /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/same/diskette ./cmd/diskette
   ```

   ```
   env HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/home XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/config /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/same/diskette self-update
   ```

5. Run the `0.2.0-local` copy and expect `diskette 0.2.0-local is newer than the latest release 0.1.0`, and its `--version` still `diskette 0.2.0-local`:

   ```
   env HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/home XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/config /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/new/diskette self-update
   ```

6. Downgrade the `0.2.0-local` copy and expect `Updated diskette 0.2.0-local to 0.1.0`:

   ```
   env HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/home XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/config /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/new/diskette self-update --version v0.1.0
   ```

7. Ask for a release that does not exist and expect `error: release 9.9.9 was not found` with `hint: see https://github.com/lioneil/diskette/releases`, exit code 2, and the copy unchanged:

   ```
   env HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/home XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/config /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/new/diskette self-update --version 9.9.9
   ```

8. Refuse a folder that cannot be written. Build the `0.2.0-local` copy again with step 1's first command, writing it to `/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/ro/diskette`, make its folder read-only, run it, and expect `error: cannot write to /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/ro` with its hint and no request made:

   ```
   chmod 555 /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/ro
   ```

   ```
   env HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/home XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/config /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/ro/diskette self-update --version 0.1.0
   ```

9. Start a board with a stamped copy and expect the restart hint after an update. Make a project and start its board with the `dev` copy, in a scratch project folder:

   ```
   mkdir -p /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/project
   ```

   ```
   env HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/home XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/config /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/dev/diskette init --key ST --name Scratch
   ```

   ```
   env HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/home XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/config /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/dev/diskette up --no-tray --port 0
   ```

   The two commands run in `/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/project`. Then run a fresh `0.2.0-local` copy (rebuilt with step 1's first command into `/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/hint/diskette`) with `self-update --version 0.1.0` and the same scratch `HOME` and `XDG_CONFIG_HOME`, and expect the last line `hint: running boards and the tray keep diskette 0.2.0-local until they restart`.
10. Stop the board and clean up:

    ```
    env HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/home XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/selfupdate/config /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/dev/diskette down --all
    ```

    ```
    chmod 755 /tmp/claude-1000/s/755205061312/scratchpad/selfupdate/ro
    ```

    ```
    rm -rf /tmp/claude-1000/s/755205061312/scratchpad/selfupdate
    ```

    Check with `pgrep -af "diskette serve"` that no board of this run is left.

## Phase 2: The release workflow step and the docs

The release workflow proves the swap on all six platforms at the next tag, and the docs describe the command. It follows Phase 1 because the step runs the installed release's `self-update`.

### Task 3: Self-update step in the install job

**Kind:** peripheral (workflow YAML; the install job runs only on a tag)
**Breaking cases:** N/A: the step cannot run before a tag; Windows PowerShell must read the native exit code (`$LASTEXITCODE`), since a failing native command alone does not stop the script.

**Files:**

- Modify: `.github/workflows/release.yml`

**Interfaces:**

- Consumes: the installed binary at `$RUNNER_TEMP/bin/diskette` (`diskette.exe` on Windows), which the `Install` steps leave.
- Produces: two steps in the `install` job.

- [x] **Step 1: Add the Unix step** after `Install (Unix)`:

  ```yaml
        - name: Self-update (Unix)
          if: runner.os != 'Windows'
          shell: bash
          run: |
            bin="$RUNNER_TEMP/bin/diskette"
            "$bin" self-update --version 0.1.0
            test "$("$bin" --version)" = "diskette 0.1.0"
  ```

  The indentation is the one of the neighboring steps (six spaces before `- name`).
- [x] **Step 2: Add the Windows step** after `Install (Windows)`:

  ```yaml
        - name: Self-update (Windows)
          if: runner.os == 'Windows'
          shell: powershell
          run: |
            $exe = Join-Path (Join-Path $env:RUNNER_TEMP 'bin') 'diskette.exe'
            & $exe self-update --version 0.1.0
            if ($LASTEXITCODE -ne 0) { throw "self-update failed" }
            $out = & $exe --version
            if ($out -ne 'diskette 0.1.0') { throw "expected diskette 0.1.0, got $out" }
  ```

  On Windows the running `self-update` process is the binary being replaced, so this step proves the rename aside; the next run of `--version` also runs the cleanup.
- [x] **Step 3: Update the header comment** of `release.yml`: after `The install jobs then run the install scripts against the published release on the same six platforms.` add ` Each install job then runs the installed diskette's self-update to version 0.1.0 and checks the version it prints.`
- [x] **Step 4: Check the YAML.** Run `actionlint` when it is installed:

  ```
  actionlint /storage/development/lioneil/diskette/.github/workflows/release.yml
  ```

  When it is not installed, read the two steps against the `Install (Unix)` and `Install (Windows)` steps above them for indentation and the `if` conditions.
- [x] **Step 5: Commit.** `ci: run self-update in the install jobs`

### Task 4: Docs

**Kind:** peripheral (docs)
**Breaking cases:** N/A: text only.

**Files:**

- Modify: `README.md`, `docs/wiki/work/releases.md`

- [x] **Step 1: README Installation.** After the sentence `Run it again to upgrade.` in the paragraph that starts `The script downloads the latest release`, add a paragraph: `Once diskette is installed, it upgrades itself:` followed by a fenced `bash` block holding `diskette self-update`, then `It installs the latest release at the path you run it from, after checking the archive against the release's checksums.txt, and leaves the old diskette in place when anything fails. diskette self-update --version 0.3.0-rc.1 installs that release, an older one included. Boards and the tray that run keep the old version until you restart them.` Put the command in its own fenced block and the second command name in a single-name inline span only where it is a name.
- [x] **Step 2: README Commands table.** Add the row `| \`self-update\` | Replace diskette with the latest release, or the release \`--version\` names |` after the `reindex` row.
- [x] **Step 3: Releases wiki.** In `docs/wiki/work/releases.md`, in the paragraph that starts `After \`publish\`, six \`install\` jobs`, add after the sentence on the second run: `Each job then runs the installed diskette's self-update to version 0.1.0 and checks that it prints diskette 0.1.0; on Windows that swaps the binary of the running process, so it proves the rename aside, and the removal of diskette.exe.old is proved by a unit test the checks job runs on windows-latest.`
- [x] **Step 4: Prose pass** over the three changes and over the `Short` and `Long` of the command: no em or en dashes, no negative parallelisms, no dead spatial metaphors, no hard wraps.
- [x] **Step 5: Commit.** `docs: describe self-update`

### Testing

- [x] **Unit** · N/A: workflow YAML and docs have no unit tests.
- [x] **Feature** · N/A: the install job runs only on a tag; the first release-candidate tag runs it on six platforms.
- [x] **Verification** · Spec VP-3 (the workflow part of AC-9): tick when the Manual below holds; the six-platform run is the first release-candidate tag's. Held 2026-12-16: both workflow steps read, and the README and wiki agree with `diskette self-update --help`.

##### Manual *(covers VP-3)*

1. Read the two new steps in `/storage/development/lioneil/diskette/.github/workflows/release.yml` and expect each to run `self-update --version 0.1.0` and check that `--version` prints `diskette 0.1.0`, with `if` conditions that cover Unix and Windows between them.
2. Read the README Installation section and Commands table, and the paragraph in `/storage/development/lioneil/diskette/docs/wiki/work/releases.md`; expect the command, its `--version` flag and the restart note to agree with `diskette self-update --help`:

   ```
   go -C /storage/development/lioneil/diskette run ./cmd/diskette self-update --help
   ```

## User Testing Guide

*Rehearsed 2026-12-16: driven once, 4 steps corrected and re-driven.*
*Needs you: nothing.*

The guide runs self-update only on copies of diskette in `/tmp/selfupdate-demo`, with a scratch `HOME` and `XDG_CONFIG_HOME` in the same folder on every command, so your installed diskette, your boards and your autostart entry are not touched. It needs the network: the copies download GitHub's real `v0.1.0` release, the latest one. US-5 and US-6 (restarting boards and the tray on the new version) belong to the sibling ticket DEV-0255 and cannot be run yet: after an update the boards and the tray keep the old version, and step 9 shows the hint that says so. US-8 (Windows while diskette runs) is covered by a unit test on `windows-latest` in `ci.yml` and by the install job at the next release-candidate tag; it cannot be run from this guide.

### Setup

1. Make the scratch folders:

   ```bash
   mkdir -p /tmp/selfupdate-demo/home /tmp/selfupdate-demo/config /tmp/selfupdate-demo/project
   ```

2. In `/storage/development/lioneil/diskette`, build five copies, one command at a time. The `dev` build has no version stamp:

   ```bash
   go -C /storage/development/lioneil/diskette build -o /tmp/selfupdate-demo/dev/diskette ./cmd/diskette
   ```

   A copy older than the latest release:

   ```bash
   go -C /storage/development/lioneil/diskette build -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.0.9-local" -o /tmp/selfupdate-demo/old/diskette ./cmd/diskette
   ```

   A copy stamped as the latest release:

   ```bash
   go -C /storage/development/lioneil/diskette build -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.1.0" -o /tmp/selfupdate-demo/same/diskette ./cmd/diskette
   ```

   A copy newer than the latest release:

   ```bash
   go -C /storage/development/lioneil/diskette build -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.2.0-local" -o /tmp/selfupdate-demo/new/diskette ./cmd/diskette
   ```

   A release candidate of a later version:

   ```bash
   go -C /storage/development/lioneil/diskette build -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.3.0-rc.1" -o /tmp/selfupdate-demo/rc/diskette ./cmd/diskette
   ```

3. Copy the `0.2.0-local` build twice more, for the read-only folder and the restart hint:

   ```bash
   mkdir -p /tmp/selfupdate-demo/ro /tmp/selfupdate-demo/hint
   ```

   ```bash
   cp /tmp/selfupdate-demo/new/diskette /tmp/selfupdate-demo/ro/diskette
   ```

   ```bash
   cp /tmp/selfupdate-demo/new/diskette /tmp/selfupdate-demo/hint/diskette
   ```

### Walkthrough *(covers VP-1, VP-2, VP-3)*

Every command below starts with `env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config`, which keeps the board registry in scratch.

1. US-1: update the older copy to the latest release. Run in any folder:

   ```bash
   env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/old/diskette self-update
   ```

   Expect `Downloading diskette 0.1.0 for linux/amd64` and `Updated diskette 0.0.9-local to 0.1.0`.
2. US-1: check the version the replaced copy prints:

   ```bash
   /tmp/selfupdate-demo/old/diskette --version
   ```

   Expect `diskette 0.1.0`.
3. US-2: install an older release over the newer copy. Run in any folder:

   ```bash
   env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/new/diskette self-update --version v0.1.0
   ```

   Expect `Updated diskette 0.2.0-local to 0.1.0`, and then:

   ```bash
   /tmp/selfupdate-demo/new/diskette --version
   ```

   Expect `diskette 0.1.0`.
4. US-3: a copy stamped as the latest release. Run in any folder:

   ```bash
   env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/same/diskette self-update
   ```

   Expect `diskette 0.1.0 is already the latest release`. Check the exit code, and expect `0`:

   ```bash
   echo $?
   ```

5. US-3: the same copy with the version named:

   ```bash
   env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/same/diskette self-update --version 0.1.0
   ```

   Expect `diskette 0.1.0 is already installed`.
6. US-3: a release candidate newer than the latest release:

   ```bash
   env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/rc/diskette self-update
   ```

   Expect `diskette 0.3.0-rc.1 is newer than the latest release 0.1.0`, and `/tmp/selfupdate-demo/rc/diskette --version` still `diskette 0.3.0-rc.1`.
7. US-4: a release that does not exist leaves the copy as it was:

   ```bash
   env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/rc/diskette self-update --version 9.9.9
   ```

   Expect `error: release 9.9.9 was not found` with `hint: see https://github.com/lioneil/diskette/releases`. Check the exit code, and expect `2`:

   ```bash
   echo $?
   ```

   Then check that `--version` of the copy is unchanged:

   ```bash
   /tmp/selfupdate-demo/rc/diskette --version
   ```

   Expect `diskette 0.3.0-rc.1`. A tampered download cannot be made from GitHub's release, so a wrong checksum is covered by the unit test `TestSelfUpdateRefusesAWrongChecksum`.
8. US-4: `latest` is not a version to give with `--version`; leave the flag out for the latest release:

   ```bash
   env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/rc/diskette self-update --version latest
   ```

   Expect `error: latest is not a release version` with `hint: give a version such as 0.2.0 or 0.2.0-rc.1`. Check the exit code, and expect `2`:

   ```bash
   echo $?
   ```
9. US-7: update while a board runs. In `/tmp/selfupdate-demo/project`, make a project and start its board with the `dev` copy:

   ```bash
   env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/dev/diskette init --key ST --name Scratch
   ```

   ```bash
   env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/dev/diskette up --no-tray --port 0
   ```

   Then, in any folder, update the `hint` copy:

   ```bash
   env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/hint/diskette self-update --version 0.1.0
   ```

   Expect `Updated diskette 0.2.0-local to 0.1.0` and the last line `hint: running boards and the tray keep diskette 0.2.0-local until they restart`. The board keeps running the `dev` build; restarting it on the new version is DEV-0255's work (US-5 and US-6).
10. US-9: a source build refuses before it downloads anything. Run in any folder:

    ```bash
    env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/dev/diskette self-update
    ```

    Expect `error: this diskette was built from source` with `hint: run git pull and make build in its repository`. Check the exit code, and expect `2`:

    ```bash
    echo $?
    ```
11. US-9: a folder that cannot be written. Make the folder read-only:

    ```bash
    chmod 555 /tmp/selfupdate-demo/ro
    ```

    Run the copy in it:

    ```bash
    env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/ro/diskette self-update --version 0.1.0
    ```

    Expect `error: cannot write to /tmp/selfupdate-demo/ro` with the hint that names `DISKETTE_INSTALL_DIR`, and `/tmp/selfupdate-demo/ro/diskette --version` still `diskette 0.2.0-local`.

### Cleanup

1. Stop the board of step 9, with the `dev` copy and the scratch folders:

   ```bash
   env HOME=/tmp/selfupdate-demo/home XDG_CONFIG_HOME=/tmp/selfupdate-demo/config /tmp/selfupdate-demo/dev/diskette down --all
   ```

2. Make the read-only folder writable again:

   ```bash
   chmod 755 /tmp/selfupdate-demo/ro
   ```

3. Remove the scratch folder:

   ```bash
   rm -rf /tmp/selfupdate-demo
   ```
