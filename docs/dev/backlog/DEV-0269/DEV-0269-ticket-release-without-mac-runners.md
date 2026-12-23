---
title: Release without Mac runners
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 3
created: 2026-12-24T00:32:27+08:00
updated: 2026-12-24T00:32:27+08:00
---

### Summary

Build the macOS binaries on Linux and take every Mac job out of a release, so a release never waits for a Mac runner. Windows keeps its jobs. DEV-0266 is the investigation behind this ticket.

### Impact

- GitHub is short of Mac runners. The `v0.2.0` release (run 51361688240 on 2026-12-23) had to be started again because its `build` job, and later an Apple silicon smoke job, never got one.
- A release has six Mac jobs. Four of them hold up publishing: the Go tests, `build` and two `smoke` jobs. The two `install` jobs run after it.
- The smoke jobs have caught one real problem, the wrong version in the first `v0.2.0` run (51304539126). It failed on all six platforms, so Linux and Windows would have caught it.
- The cost: a fault that only macOS shows can be published, and `diskette self-update` then offers it to Mac users.

### Approach

- **The tray without cgo.** Port the macOS backend of the fork `github.com/lioneil/systray` from Objective-C to Go with `github.com/ebitengine/purego`, which diskette already links through `gen2brain/beeep`. The prototype is the folder `systray-purego` on the branch `chore/DEV-0266-macos-build-on-linux`. Leave out its trace (`trace_darwin.go`), tag the fork `v1.12.3-diskette.5`, and name that tag in `go.mod`.
- **The build.** In `.goreleaser.yaml`, build all six binaries with `CGO_ENABLED=0`, so one build entry is enough. In `release.yml`, run `build` on `ubuntu-latest`. `scripts/notices.sh` and the `CGO` variable of the `Makefile` no longer need their macOS case.
- **The jobs.** Remove the macOS entries from the `smoke` and `install` matrices of `release.yml`. In `ci.yml`, which `release.yml` calls for its Go tests, macOS becomes an option of a run started by hand, off by default. A release never turns it on. It is there for a change to macOS code, such as the tray or Start at login.
- **A check on Linux.** Pull requests run on Linux only, so add `go vet` for `darwin/amd64` and `darwin/arm64` to the Linux job. It fails on macOS code that does not compile.
- **The wiki.** Update `docs/wiki/work/releases.md`, whose steps before a tag start `ci.yml` by hand to see macOS and Windows, and `docs/wiki/tray.md` (the macOS section and the fork's list of changes).

### Done when

- [ ] `diskette` builds for `darwin/amd64` and `darwin/arm64` on Linux with `CGO_ENABLED=0`, with its tray, and `go.mod` names a tag of the fork.
- [ ] A `release.yml` run started by hand passes, and none of its jobs runs on a Mac.
- [ ] The release still has seven files: the six archives, with both macOS ones, and `checksums.txt`.
- [ ] A run of `ci.yml` started by hand tests on Linux and Windows, and on macOS as well when its macOS option is on.
- [ ] The Linux job of a pull request fails when the macOS code does not compile, shown once on a throwaway branch.
- [ ] After 60 openings of its menu, the ported tray's memory has grown no more than the `v0.2.0` tray's. `scripts/tray-soak.sh` on the trial branch measures both.
- [ ] The two wiki pages describe the release and the tray as they are.

### Out of Scope

- The Windows jobs, which start within seconds. DEV-0267 is the flaky Windows test.
- Signing the macOS binaries with an Apple developer account.
