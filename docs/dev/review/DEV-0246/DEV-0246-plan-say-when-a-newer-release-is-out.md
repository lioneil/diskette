# Say when a newer release is out

**Goal:** diskette asks GitHub for the latest release at most once a day without delaying a command, and says so in `--version`, `serve` and the About modal while it is newer than the running one.

**Architecture:** a row in the per-user database holds the time of the last check and its answer. `Execute` claims a due check and starts a hidden `diskette release-check` detached, which reads the latest release's `checksums.txt` and stores its version. The notices only read the row.

**Tech stack:** Go, cobra, modernc sqlite, `golang.org/x/mod/semver`, Vue.

## Global constraints

- The notice is `diskette <latest> is out: run diskette self-update`, on stderr.
- One request per 24 hours, 10 seconds at most, and every failure is silent.
- Nothing happens for a `dev` build, with `CI` or `DISKETTE_NO_UPDATE_CHECK` set, for `diskette mcp`, or in the terminal output when stderr is not a terminal.
- No test is added: the notice is not critical business logic. The existing meta tests take the new field.

## Code grounding

- Create: `internal/cli/releasecheck.go`: the check, the hidden command and the notice.
  - Reuse: `fetch`, `findRelease`, `validRelease` and `releasesURL` in `internal/cli/selfupdate.go`; `startDetached` in `detach_unix.go` and `detach_windows.go`, called as `startTray` in `up.go` does; `boardsDBPath` in `boards.go`; the hidden command mirrors `sequenceCmd` in `sequence.go`.
  - Layers: the CLI, the API and the web board change. MCP does not: an agent cannot act on the notice.
- Modify: `internal/userdb/userdb.go`: the `release_check` table, `ClaimReleaseCheck`, `SetLatestRelease` and `LatestRelease`, mirroring `AddFolder` and `Handle`.
- Modify: `internal/cli/root.go`: `Execute` starts the check and prints the notice after `--version`.
- Modify: `internal/cli/serve.go`: `announce` prints the notice, and the server gets the function that reads the newer release.
  - Shared defaults: `announce` has one caller.
- Modify: `internal/cli/table.go`: `isTerminal` takes a reader or a writer.
  - Shared defaults: its caller in `reindex.go` passes a reader and is unchanged.
- Modify: `internal/api/api.go`, `internal/httpserver/server.go`, `internal/httpserver/api.go`: `newer_version` in the meta, set through `SetNewerVersion` beside `SetVersion`.
- Modify: `web/src/api/meta.js`: the `newer_version` property.
- Modify: `web/src/composables/useAboutModal.js`: `open` fetches the meta again with `loadMeta(true)` from `useMeta.js`.
- Modify: `web/src/components/about/AboutModal.vue`: one line of text under the version.
  - Reuse and composition: `Block`, already imported, inside the version's `DescriptionDetails`. No new class or component.
- Modify: `README.md`, `docs/wiki/work/releases.md`.
- Test: `internal/httpserver/server_test.go`: the expected meta takes the new field.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-4, AC-10 | VP-1, VP-2 | Task 1, walkthrough steps 1 to 3 |
| US-2 | AC-3 | VP-1 | Task 2, walkthrough step 4 |
| US-3 | AC-4, AC-5, AC-6, AC-11 | VP-2 | Task 1, Manual steps 1 to 3 |
| US-4 | AC-7 | VP-3 | Task 1, walkthrough step 5 |
| US-5 | AC-7, AC-8, AC-9 | VP-3 | Task 1, Manual step 4 |

## Phase 1: The check and its notices

### Task 1: The check, the command line and the API

**Kind:** peripheral (a notice around the commands)
**Breaking cases:** two commands started together must make one request; a recorded time in the future must not stop the checks.

- [x] Add the table and its three functions to `userdb`.
- [x] Add `releasecheck.go` and call it from `Execute` and `serve`.
- [x] Add `newer_version` to the meta.

### Task 2: The About modal and the documentation

**Kind:** peripheral
**Breaking cases:** a failed meta fetch on open must leave the modal as it is.

- [x] Show the line and fetch the meta on open.
- [x] Describe the notice and `DISKETTE_NO_UPDATE_CHECK`.

### Testing

- [x] **Unit** · N/A: Testing effort adds no test here.
- [x] **Feature** · N/A: as above; the existing meta test takes the new field.
- [x] **Verification** · Spec VP-1, VP-2 and VP-3.

##### Manual *(covers VP-2, VP-3)*

1. Serve a `checksums.txt` for release 9.9.9 from a local server that logs each request, and build diskette with that address and version 0.1.0.
2. Run ten commands in a terminal at the same time with a scratch `XDG_CONFIG_HOME`, and expect one request. Move the recorded time back 24 hours, run one more, and expect a second.
3. Build with an address that does not answer, and expect a command to take as long as with `DISKETTE_NO_UPDATE_CHECK=1`.
4. Run with `CI=1`, with `DISKETTE_NO_UPDATE_CHECK=1`, with a `dev` build, with stderr sent to a file and as `diskette mcp`, and expect no notice and no request.

## User Testing Guide

*Rehearsed 2026-12-22: driven once, 0 steps corrected and re-driven.*
*Needs you: nothing. Setup is already run.*

### Setup

1. Build diskette as version 0.0.9, so that the published 0.1.0 is newer, and make a scratch project with its own config folder:

   ```
   cd /storage/development/lioneil/diskette
   mkdir -p /tmp/newer-release/config /tmp/newer-release/project
   go build -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.0.9" -o /tmp/newer-release/diskette ./cmd/diskette
   cd /tmp/newer-release/project
   XDG_CONFIG_HOME=/tmp/newer-release/config ../diskette init --key ST --name Scratch
   ```

### Walkthrough *(covers VP-1, VP-3)*

1. In a terminal, use the scratch config folder and project:

   ```
   export XDG_CONFIG_HOME=/tmp/newer-release/config
   cd /tmp/newer-release/project
   ```

2. Ask for the version. The first run starts the check in the background and prints only the version:

   ```
   ../diskette --version
   ```

3. Wait 5 seconds and run it again. Expect a second line:

   ```
   diskette 0.0.9
   diskette 0.1.0 is out: run diskette self-update
   ```

4. Start the board. Expect the notice under its address:

   ```
   ../diskette serve --port 17788
   ```

5. Open http://localhost:17788, open the user menu at the top right and choose About. Expect `Diskette 0.1.0 is out: run diskette self-update` under the version. Stop the board with Ctrl+C.

6. Turn the check off for one run. Expect only `diskette 0.0.9`:

   ```
   DISKETTE_NO_UPDATE_CHECK=1 ../diskette --version
   ```

### Cleanup

1. Leave the folder, drop the setting and delete the scratch files:

   ```
   cd ~
   unset XDG_CONFIG_HOME
   rm -r /tmp/newer-release
   ```
