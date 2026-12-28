# Show the commit in a dev build's version

**Goal:** `diskette -v` in a build from source names the commit it was built from, that commit's date, and uncommitted changes.

**Architecture:** Go records the git data in the binary. A new function in `root.go` reads it and adds a note to the version template. `Version` stays `dev`, so `self-update`, the release check and the API do not change.

## Code grounding

- Modify: `internal/cli/root.go`, the new `buildNote` and the version template in `Execute`.
  - **Reuse:** `debug.ReadBuildInfo` from Go's standard library. No existing code reads it. The date format is the one `internal/cli/wiki.go` prints.
  - **Tests:** none, under Testing effort. `TestVersionFlagPrintsTheVersion` in `root_test.go` still expects `diskette dev`, because Go records no git data in a test binary by default.
  - **Layers:** the CLI only. `api.Meta` and the MCP server keep sending `Version`.
- Modify: `docs/wiki/work/releases.md`, "Build one locally", which shows the new line.

## Phase 1: the version line

### Task 1: buildNote

**Kind:** peripheral

**Breaking cases:** a release build, which `release.yml` compares with `diskette $version` exactly; a build with no git data, which must not print empty parentheses.

- [x] A dev build prints the first eight characters of the commit and its date in local time, then `uncommitted changes` when there were any.
- [x] A release build and a build without git data print the same line as before.
- [x] Commit: `feat(cli): show the commit in a dev build's version`

### Testing

- [x] **Unit** · N/A: no test is added. The existing suite runs after sign-off.
- [x] **Feature** · N/A: no test is added.
- [x] **Verification** · the ticket's Done when, with five builds: with changes, clean, with the flags of `make install`, as release 0.4.1, and from an archive without git. `-v` and `--version` print the same line in each.

##### Manual

N/A: the User Testing Guide covers the whole change.

## User Testing Guide

*Rehearsed 2026-12-29: driven once, 1 step corrected and re-driven.*
*Needs you: nothing.*

### Setup

1. The builds are already made, in `/tmp/claude-1000/s/804230398688/scratchpad/dev-version/`, from a copy of the repository in `clone/`. Go there:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/dev-version
   ```

### Walkthrough

1. Print the version of a build from source, and the last commit of the copy it was built from:

   ```
   ./clean -v
   git -C clone log -1 --abbrev=8 --format='%h %ci'
   ```

   Expect the logo, then `diskette dev` with a commit and a date in parentheses. Git prints the same commit, date, hour and minute.
2. Add a file to the copy, build again and print the version:

   ```
   touch clone/note.txt
   (cd clone && go build -o ../changed ./cmd/diskette)
   ./changed -v
   ```

   Expect the same line with `uncommitted changes` after the date, inside the parentheses.
3. Print the version of a build made as release 0.4.1:

   ```
   ./release -v
   ```

   Expect the logo, then `diskette 0.4.1` and nothing in parentheses. A line that a newer release exists may follow.
4. Print the version of a build made without git:

   ```
   ./nogit -v
   ```

   Expect the logo, then `diskette dev` and nothing in parentheses.

### Cleanup

1. Remove the added file:

   ```
   rm clone/note.txt changed
   ```
