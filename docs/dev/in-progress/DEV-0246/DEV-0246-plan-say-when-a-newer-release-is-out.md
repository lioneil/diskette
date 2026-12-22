# Say when a newer release is out

**Goal:** diskette asks GitHub for the latest release at most once a day without delaying a command, and says so in `--version`, `serve` and the About modal while it is newer than the running one.

**Architecture:** a row in the per-user database holds the time of the last check and its answer. `Execute` claims a due check and starts a hidden `diskette release-check` detached, which reads the latest release's `checksums.txt` and stores its version. The notices only read the row.

**Tech stack:** Go, cobra, modernc sqlite, `golang.org/x/mod/semver`, Vue.

## Global constraints

- The notice is `diskette <latest> is out: run diskette self-update`, on stderr.
- One request per 24 hours, 30 seconds at most, and every failure is silent.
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
| US-3 | AC-4, AC-5, AC-6 | VP-2 | Task 1, Manual steps 1 to 3 |
| US-4 | AC-7 | VP-3 | Task 1, walkthrough step 5 |
| US-5 | AC-7, AC-8, AC-9 | VP-3 | Task 1, Manual step 4 |

## Phase 1: The check and its notices

### Task 1: The check, the command line and the API

**Kind:** peripheral (a notice around the commands)
**Breaking cases:** two commands started together must make one request; a recorded time in the future must not stop the checks.

- [ ] Add the table and its three functions to `userdb`.
- [ ] Add `releasecheck.go` and call it from `Execute` and `serve`.
- [ ] Add `newer_version` to the meta.

### Task 2: The About modal and the documentation

**Kind:** peripheral
**Breaking cases:** a failed meta fetch on open must leave the modal as it is.

- [ ] Show the line and fetch the meta on open.
- [ ] Describe the notice and `DISKETTE_NO_UPDATE_CHECK`.

### Testing

- [x] **Unit** · N/A: Testing effort adds no test here.
- [x] **Feature** · N/A: as above; the existing meta test takes the new field.
- [ ] **Verification** · Spec VP-1, VP-2 and VP-3.

##### Manual *(covers VP-2, VP-3)*

1. Serve a `checksums.txt` for release 9.9.9 from a local server that logs each request, and build diskette with that address and version 0.1.0.
2. Run ten commands in a terminal at the same time with a scratch `XDG_CONFIG_HOME`, and expect one request. Move the recorded time back 24 hours, run one more, and expect a second.
3. Build with an address that does not answer, and expect a command to take as long as with `DISKETTE_NO_UPDATE_CHECK=1`.
4. Run with `CI=1`, with `DISKETTE_NO_UPDATE_CHECK=1`, with a `dev` build, with stderr sent to a file and as `diskette mcp`, and expect no notice and no request.
