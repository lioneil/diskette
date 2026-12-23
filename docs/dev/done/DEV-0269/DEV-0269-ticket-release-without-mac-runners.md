---
title: Release without Mac runners
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 3
created: 2026-12-24T00:32:27+08:00
updated: 2026-12-24T04:08:58+08:00
sprint: SPRINT-0011
rank: 18734
resolved: 2026-12-24T04:08:58+08:00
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

- [x] `diskette` builds for `darwin/amd64` and `darwin/arm64` on Linux with `CGO_ENABLED=0`, with its tray, and `go.mod` names a tag of the fork.
- [x] A `release.yml` run started by hand passes, and none of its jobs runs on a Mac.
- [x] The release still has seven files: the six archives, with both macOS ones, and `checksums.txt`.
- [x] A run of `ci.yml` started by hand tests on Linux and Windows, and on macOS as well when its macOS option is on.
- [x] The Linux job of a pull request fails when the macOS code does not compile, shown once on a throwaway branch.
- [x] The ported tray's memory levels off over 300 openings of its menu: the last 100 add at most 500 KB. When they add more, the cause is found before the tray ships. `scripts/tray-soak.sh` on the trial branch measures it once its count is raised from 60, in about 7 minutes on a Mac runner.
- [x] The two wiki pages describe the release and the tray as they are.

### Trial results

Run 51380045940 of the trial branch, on 2026-12-24, measured the memory on Intel (macOS 15.8.3) with `scripts/tray-soak.sh`, once for each tray:

| Tray | Before the first opening | After 10 | After 60 | Growth, 0 to 60 | Growth, 10 to 60 |
|---|---|---|---|---|---|
| `v0.2.0` | 28,536 KB | 32,676 KB | 33,376 KB | 4,840 KB | 700 KB |
| Ported | 30,096 KB | 34,468 KB | 35,496 KB | 5,400 KB | 1,028 KB |

The ported tray grew 560 KB more over the 60 openings. Both trays grow most in the first 10 openings and keep growing slowly after that, by about 14 KB an opening for `v0.2.0` and 21 KB for the ported tray. 60 openings are too few to tell whether the growth stops, so Done when asks for 300.

There is no memory result for Apple silicon. The step before it, `scripts/tray-trial.sh`, failed on the ported tray: it read the icon's position (`-1, 756`) before macOS had placed the icon in the menu bar, so its clicks missed. The pictures show the icon in place, and the tray's trace has no click. Before another run, make the script wait until the position is in the menu bar.

### Results

- **The fork.** The tag `v1.12.3-diskette.5` has the port. Review found that the prototype's event monitor also caught right clicks, which the Objective-C one never did, so the monitor now takes left clicks only. Work on the main thread also has an autorelease pool of its own.
- **The release.** Run 51417879013 of `release.yml`, started by hand, passed with no job on a Mac and made the six archives and `checksums.txt`. Its first attempt failed on Windows with the fault of DEV-0267.
- **The checks.** Run 51417886755 of `ci.yml`, with the `macos` option on, passed on Linux, Windows and macOS. Its first attempt failed on Windows in `TestServeHostBeyondLoopbackWarns`. Run 51418039130, on a throwaway branch with an undefined function in `internal/cli/login_darwin.go`, failed in the Linux job at the step Vet for macOS.
- **The clicks.** On Intel and on Apple silicon (run 51413589460) the menu of the final tray was on screen after each of 300 openings and gone after each close, and a right click opened it.

Memory over 300 openings, in runs 51412160232 and 51413589460. The prototype has the trace and lacks the two review fixes:

| Tray | Mac | Before the first opening | After 200 | After 300 | Last 100 |
|---|---|---|---|---|---|
| `v0.2.0` | Intel | 28,772 KB | 33,736 KB | 34,200 KB | 464 KB |
| Prototype | Intel | 30,208 KB | 38,384 KB | 38,888 KB | 504 KB |
| Final | Intel | 29,516 KB | 38,096 KB | 38,656 KB | 560 KB |
| `v0.2.0` | Apple silicon | 59,680 KB | 67,232 KB | 67,712 KB | 480 KB |
| Prototype | Apple silicon | 59,232 KB | 68,544 KB | 69,024 KB | 480 KB |
| Final | Apple silicon | 58,928 KB | 68,016 KB | 68,256 KB | 240 KB |

The final tray adds 560 KB on Intel, over the 500 KB limit. The cause is Go's heap, which fills with small temporary objects from the calls to Cocoa until the garbage collector runs. The prototype's trace shows it fall back to the same level each time: 975 KB and 976 KB on Intel, 972 KB and 967 KB on Apple silicon. The memory that Cocoa allocates is the same in both trays after 300 openings, 3,750 KB for `v0.2.0` and 3,742 KB for the final one. The ported tray therefore does not leak. After 300 openings it is about 4 MB above `v0.2.0` on Intel and 0.5 MB above it on Apple silicon.

### Out of Scope

- The Windows jobs, which start within seconds. DEV-0267 is the flaky Windows test.
- Signing the macOS binaries with an Apple developer account.
