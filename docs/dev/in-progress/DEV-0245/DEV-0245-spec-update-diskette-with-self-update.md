# Update diskette with self-update

`diskette self-update` replaces the running diskette with the latest release, or with the release `--version` names, at the path it runs from. It finds the release the way `install.sh` does, checks the archive's SHA-256 against the release's `checksums.txt`, and swaps the binary atomically, on Windows too while diskette runs. A source build, a folder it cannot write to and a bad download are refused with the installed binary left as it was.

## Decisions

- **The version comes from the release's `checksums.txt`.** `releases/latest/download/checksums.txt`, or `releases/download/v<version>/checksums.txt` for `--version`, names this platform's archive, and the version is read from that name, as `install.sh` does. The GitHub REST API was rejected: it allows 60 requests an hour per address and would still need the same checksum step. Reading the redirect of `/releases/latest` was rejected: it depends on GitHub's redirect format and saves one small download.
- **Go's standard library does the work.** `net/http`, `crypto/sha256`, `archive/tar`, `compress/gzip` and `archive/zip` cover it, so no self-update library joins `go.mod`. Semver comparison comes from `golang.org/x/mod/semver`, which DEV-0246 also needs.
- **No downgrade without `--version`.** A running version newer than the latest release, such as a release candidate, is left as it is. `--version` installs any release, older ones included, which the release workflow uses to test the command.
- **Windows renames the running binary aside.** `diskette.exe` becomes `diskette.exe.old` before the new one takes its name, since Windows allows renaming a running executable and refuses overwriting it. Any later diskette run removes `diskette.exe.old` and ignores a failure.
- **Restarting running boards and the tray is DEV-0255.** This ticket prints a hint when boards or the tray run.
- **The release base URL is a package variable** that tests point at a local HTTP server.

## User Stories

**US-1. As a Diskette user**, _I want `diskette self-update` to install the latest release at the path I run it from_, **so that** _upgrading is one command_. Where: this ticket.

**US-2. As a user testing a release candidate**, _I want `diskette self-update --version 0.3.0-rc.1` to install that version, older ones included_, **so that** _I can try a release or go back to one_. Where: this ticket.

**US-3. As a user who is already current**, _I want it to say so and change nothing_, **so that** _running it is safe at any time_. Where: this ticket.

**US-4. As a user**, _I want a tampered or broken download refused with my binary left as it was_, **so that** _an update never leaves me with a broken install_. Where: this ticket.

**US-5. As a user with boards started by `up` or the tray's Start**, _I want them restarted on the new version at the same folder, address, port and write access_, **so that** _I do not stop and start each one_. Where: sibling: Restart boards and the tray after an update (DEV-0255).

**US-6. As a user with the tray running**, _I want the tray to restart on the new version by itself_, **so that** _its menu is current_. Where: sibling: Restart boards and the tray after an update (DEV-0255).

**US-7. As a user with boards or the tray running**, _I want to be told what still runs the old version_, **so that** _I know to restart it_. Where: this ticket.

**US-8. As a Windows user**, _I want the update to work while diskette runs_, **so that** _I do not close the tray and boards first_. Where: this ticket.

**US-9. As a user who built from source or installed into a folder I cannot write to**, _I want a clear refusal before anything downloads_, **so that** _I know what to do instead_. Where: this ticket.

## Acceptance Criteria

- AC-1: When `diskette self-update` runs on a release older than the latest, diskette shall install the latest release at the running binary's path, links resolved, print `Updated diskette <old> to <new>`, and `diskette --version` shall then print the new version. (US-1)
- AC-2: When `diskette self-update --version <v>` runs, with or without a leading `v`, diskette shall install release `<v>`, a release candidate or an older release included. (US-2)
- AC-3: When the running version equals the version asked for, or the latest release when none is asked for, diskette shall print `diskette <v> is already the latest release` (or `diskette <v> is already installed` with `--version`), download no archive and exit 0. When no version is asked for and the running version is newer than the latest release, it shall print `diskette <v> is newer than the latest release <latest>`, change nothing and exit 0. (US-3)
- AC-4: When the archive's SHA-256 does not match its line in `checksums.txt`, or the archive cannot be unpacked, diskette shall refuse with an `error:` and a `hint:` line and leave the installed binary unchanged. (US-4)
- AC-5: When boards are running or the tray runs, the success output shall end with a `hint:` line saying they keep the old version until they restart. (US-7)
- AC-6: While on Windows a diskette process runs from the binary being replaced, diskette shall rename it to `diskette.exe.old`, put the new binary in its place, and a later diskette run shall remove `diskette.exe.old` when nothing has it open. (US-8)
- AC-7: When the running build's version is `dev`, or the binary's folder cannot be written, diskette shall refuse with an `error:` and a `hint:` line before it downloads anything. (US-9)
- AC-8: When the release cannot be reached, the release does not exist, or it has no archive for this platform, diskette shall refuse with an `error:` and a `hint:` line, and the installed binary shall be unchanged. (US-1, US-2)
- AC-9: On Linux, macOS and Windows, on amd64 and arm64, the release workflow's install job shall run the newly installed release's `self-update --version 0.1.0` and check that the replaced binary prints `diskette 0.1.0`. (US-1, US-2, US-8)

## Design

### The command

`diskette self-update [--version V]` in `internal/cli/selfupdate.go`, registered in `root.go` beside the other commands. It is CLI only: no MCP tool and no `/api/v1` route. The steps, in order, stop at the first refusal:

1. Refuse a `dev` build: `error: this diskette was built from source`, `hint: run git pull and make build in its repository`.
2. Find the binary: `os.Executable`, then `filepath.EvalSymlinks`. Refuse a folder it cannot write to by creating and removing a temporary file there: `error: cannot write to <dir>`, `hint: run diskette self-update as a user who can write to <dir>, or install again with install.sh and DISKETTE_INSTALL_DIR`.
3. Read `checksums.txt` and pick the line whose name is `diskette_<version>_<GOOS>_<GOARCH>.tar.gz`, or `.zip` on Windows. The version comes from that name.
4. Compare versions as AC-3 says, with `golang.org/x/mod/semver` on `v`-prefixed strings.
5. Print `Downloading diskette <version> for <GOOS>/<GOARCH>`, download the archive into memory or a temporary file, and compare its SHA-256 with the line.
6. Unpack the member `diskette` (`diskette.exe` on Windows) into `<dir>/.diskette.new`, mode 0755.
7. Swap: on Unix, `os.Rename` of `.diskette.new` over the binary. On Windows, remove an old `diskette.exe.old`, rename the binary to `diskette.exe.old`, rename `.diskette.new` to the binary's name, and on a failure of the last rename put `diskette.exe.old` back.
8. Print `Updated diskette <old> to <new>`. When `liveBoards` lists a board or `tray.lock` is held, print `hint: running boards and the tray keep diskette <old> until they restart`.

A failure after step 5 removes `.diskette.new`. Every request has a 30-second timeout for the server's response.

### Errors

| Case | Kind | Message | Hint |
|---|---|---|---|
| `dev` build | Validation | `this diskette was built from source` | `run git pull and make build in its repository` |
| Folder not writable | Validation | `cannot write to <dir>` | as in step 2 |
| Network failure | Internal | `could not reach GitHub: <reason>` | `check the connection and run diskette self-update again` |
| No such release (404) | NotFound | `release <v> was not found` (`no release was found` without `--version`) | `see https://github.com/lioneil/diskette/releases` |
| No archive for this platform | NotFound | `release <v> has no archive for <GOOS>/<GOARCH>` | the releases page |
| Checksum mismatch | Internal | `checksum mismatch: expected <a>, got <b>` | `run diskette self-update again; the installed diskette is unchanged` |
| Cannot unpack or swap | Internal | `could not install the new diskette: <reason>` | `the installed diskette is unchanged` |

### Removing the old Windows binary

Every diskette run on Windows starts by removing `<binary>.old` beside the running binary when it exists, ignoring the error. The step runs before cobra parses the arguments, so `--version` and `--help` runs clean up too. On other systems the step is absent.

### Release workflow

The `install` job in `.github/workflows/release.yml` gains a step on all six platforms after the existing checks: run the installed binary's `self-update --version 0.1.0`, then check that `--version` prints `diskette 0.1.0`. On Windows that run swaps the binary of the running `self-update` process, so it proves the rename aside. The 0.1.0 binary has no cleanup step, so the removal of `diskette.exe.old` is proved by a Windows-only unit test, which the release workflow's `checks` job runs on `windows-latest`.

### Documentation

`self-update --help` (`Short` and `Long`), the README's Installation section (how to upgrade) and its Commands table, and `docs/wiki/work/releases.md`.

### Tests

Under the project's testing effort, the update path is critical logic. `internal/cli/selfupdate_test.go` runs the command against an `httptest` server serving a fake release built in the test (a `tar.gz` or `zip` holding a small `diskette` file and its `checksums.txt`), with the binary path pointed at a temporary folder: a good update replaces the file, a wrong checksum leaves it unchanged, an equal version downloads no archive, a missing platform archive and a 404 refuse. A Windows-only test swaps a file in a temporary folder while it is open and checks that the cleanup step removes the `.old` file once it is closed. The six platforms are covered by AC-9's workflow step.

## Verification Plan

### VP-1: Update and version selection (covers AC-1, AC-2, AC-3)

- **Preconditions:** a fake release served locally; a local build stamped with a release version (`-ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.2.0-local"`) copied into a scratch folder; GitHub's real `v0.1.0` release.
- **Expectations:** the binary at the resolved path is replaced by the requested or latest release; an equal version is left alone with no archive request; a newer running version is left alone without `--version`.
- **Verified when:** the unit tests pass, and the scratch copy run with `self-update --version 0.1.0` then prints `diskette 0.1.0`. The six-platform run of AC-9 happens at the first release-candidate tag, in DEV-0250, since the install job runs only on a tag.

### VP-2: Refusals leave the binary unchanged (covers AC-4, AC-7, AC-8)

- **Preconditions:** a fake release with a wrong checksum, one with no archive for the platform, a 404, a `dev` build and a read-only folder.
- **Expectations:** each refuses with its `error:` and `hint:` lines and its exit code; the `dev` build and the read-only folder make no request.
- **Verified when:** the unit tests pass, the binary's bytes are unchanged after each, and a run of the repo's `dev` binary prints the source-build refusal.

### VP-3: Running processes and Windows (covers AC-5, AC-6, AC-9)

- **Preconditions:** a board started with `diskette up` and the tray running; a Windows runner in the release workflow.
- **Expectations:** the success output ends with the restart hint; on Windows the swap succeeds while the binary runs and a later run removes `diskette.exe.old`.
- **Verified when:** the hint line appears in a scratch run with a board up, and the Windows-only unit test passes in a run of `ci.yml` started by hand on the branch, which runs the Go checks on Windows. The Windows install jobs' self-update step runs at the first release-candidate tag, in DEV-0250.

## Amendments

2026-12-16, from planning against the code:

- The restart hint needs a `hint:` line after an INFO message, which `writeBadge` in `internal/cli/badge.go` prints only for warnings and errors. A new `infoHint(message, hint)` prints the plain `hint:` line, and the badged form shows the hint under the message as it does for the others; `info` keeps its output.
- Without `--version`, a release with no archive for this platform has no version to name, so the message is `the latest release has no archive for <GOOS>/<GOARCH>`, as `install.sh` says it.
- The restart hint's check skips when the board registry file does not exist, so an update never creates the user's registry or `tray.lock`.
- The Windows unit test holds the binary open by running a copy of the test binary as `diskette.exe`, since Go's `os.Open` does not allow a rename of the open file on Windows and only a running executable does.

2026-12-16, from the whole-ticket review and a Windows CI run:

- Each Windows rename in the swap retries every 100 ms for up to 10 seconds on a sharing violation or access denied. A CI run failed once on such an error, and a probe on a Windows runner renamed running and freshly written executables on the first try, so the error is a brief handle from another process, as Go's own toolchain retries for (`cmd/go/internal/robustio`).
- The running binary is renamed aside to the first free name of `diskette.exe.old`, `diskette.exe.old.1`, `diskette.exe.old.2` and so on, since a process from an earlier update can still run the previous `.old`; the cleanup removes every `.old` and `.old.<n>` file it can.
- The new binary is staged in a temporary file named `.diskette.new-*` in the binary's folder, so two updates at once cannot write the same file.
- Downloads are capped at 1 MiB for `checksums.txt` and 512 MiB for the archive, and a whole request may take at most 10 minutes.
- `--version` must be a release version with three numbers, such as `0.2.0` or `0.2.0-rc.1`; any other value is refused with `<value> is not a release version` and the hint `give a version such as 0.2.0 or 0.2.0-rc.1`, before any request.
- When the Windows swap fails and putting the old binary back fails too, the hint names the aside file and says to rename it back or install again with `install.ps1`.
- The restart hint has no unit test, since the project's testing effort covers critical logic and negative paths that matter; the Manual and the User Testing Guide check it.
