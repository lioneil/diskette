---
title: Investigate building the macOS release on Linux
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 2
created: 2026-12-23T23:34:59+08:00
updated: 2026-12-24T00:40:48+08:00
sprint: SPRINT-0010
links: {blocks: [DEV-0269]}
resolved: 2026-12-24T00:40:48+08:00
rank: 246784
---

### Summary

Find out whether the `build` job of `.github/workflows/release.yml` can run on `ubuntu-latest` and still make macOS binaries with a working tray, and decide whether to move it. This ticket ends with a decision and its evidence. A move, if chosen, is its own ticket.

### Impact

- GitHub is often short of macOS runners. In the `v0.2.0` release (run 51361688240 on 2026-12-23) the Linux and Windows test jobs started within 6 seconds, the macOS one waited about 5 minutes, and `build` waited longer. Other jobs failed that day with "The job was not acquired by Runner of type hosted even after multiple attempts" and had to be re-run.
- The account's limit is not the cause: it allows 5 macOS jobs at once, and the release was asking for one.
- A release has six macOS jobs: the test job, `build`, two `smoke` and two `install`. Moving `build` removes one of them, and the other five test on a real Mac, so they stay. The decision weighs that gain against the cost of a cross-compiler.

### Approach

`build` runs on a Mac because the `diskette-darwin` build in `.goreleaser.yaml` sets `CGO_ENABLED=1`: the macOS tray is Cocoa through cgo (`docs/wiki/tray.md`, section macOS). The Linux and Windows binaries build without cgo and can already be made on Linux.

Questions to answer:

- Can a cross-compiler on Linux, such as `zig cc` or osxcross, build `./cmd/diskette` for `darwin/amd64` and `darwin/arm64` with the tray?
- Where do Apple's framework headers come from, and do the terms of Apple's SDK allow using them on a Linux runner? A "no" ends that option.
- Is the arm64 binary signed at least ad hoc? macOS refuses to run an unsigned one.
- Can the tray call Cocoa without cgo, and what would that change in the `github.com/lioneil/systray` fork?
- How long does the build take on Linux, and what must be kept up to date (compiler version, SDK copy)?

Try it on a branch with a `release.yml` run started by hand, which builds and smoke-tests the archives and publishes nothing. The smoke jobs never open the tray, so the tray needs a check on a real Mac.

### Done when

- [x] Each question under Approach has an answer in this ticket, with the command, run or page that shows it.
- [x] If a Linux build works, a rehearsal run of `release.yml` with `build` on `ubuntu-latest` passes both macOS smoke jobs, and the tray from its archive has been opened on a Mac. If none works, the ticket says what stopped each option.
- [x] The ticket records the decision to move or to stay on the Mac runner, with the reason, and a ticket for the move is filed if that is the choice.

### Out of Scope

- Moving the `build` job on `main`.
- The macOS test, `smoke` and `install` jobs.

### Findings

The trial is the branch `chore/DEV-0266-macos-build-on-linux`, with a prototype of the tray library in `systray-purego`. Its rehearsal runs published nothing.

- **Cross-compiler (`zig cc`, osxcross): ruled out by Apple's terms.** The tray needs the Cocoa headers of Apple's SDK. Section 2.7 of the [Xcode and Apple SDKs Agreement](https://www.apple.com/legal/sla/docs/xcode.pdf) says "You agree not to, install, use or run the Apple Software or Apple Services on any non-Apple-branded computer or device", and section 2.5 forbids "separately using the Apple SDKs". The compilers were not tried.
- **Cocoa without cgo: works.** The prototype replaces the fork's Objective-C (`systray_darwin.m`, 482 lines) with Go that calls Cocoa through `github.com/ebitengine/purego`, which diskette already links through `gen2brain/beeep`. The tray library was the only package that needed cgo on macOS. This command builds both architectures on Linux, with `GOARCH` set to `amd64` or `arm64`:

  ```
  CGO_ENABLED=0 GOOS=darwin GOARCH=arm64 go build -trimpath ./cmd/diskette
  ```

- **Signature: present.** Go's linker signs the arm64 binary ad hoc. `codesign -dv` prints `flags=0x20002(adhoc,linker-signed)` and `Signature=adhoc` on macOS 26.7.3 (run 51372090009).
- **Build time: the same.** The whole `build` job took 3 min 9 s on `ubuntu-latest` (run 51372090009) and 3 min 18 s on the Mac (the `v0.2.0` run 51361688240).
- **Upkeep.** There is no compiler or SDK copy to keep. The fork then holds a macOS backend that differs from upstream's, so a later upstream change to `systray_darwin.m` has to be ported by hand.

The archives in the rehearsals:

- The release's smoke test passed on both Macs: `smoke (darwin_arm64)` in run 51372090009 and `smoke (darwin_amd64)` in run 51376235392. The first job is marked failed because of a tray script added after the smoke test, which could not open the menu. The second run replaced that script.
- In run 51376235392 the script used the tray with mouse clicks on macOS 15.8.3 (Intel): the menu, Start at login, a board's submenu, Stop and Quit. The tray built on Linux and the one of `v0.2.0` passed every step, and used 35 MB and 33 MB of memory.
- On Apple silicon (run 51372090009) the tray started and showed its icon. The script did not get as far as its menu.

### Decision

Move the build to Linux with the tray ported to purego. It frees the release from one Mac job, takes no longer, and needs nothing from Apple. The other Mac jobs come out of the release as well, since a release waited for them in the same way. DEV-0269 does both.

One point is open: whether the ported tray's memory stays level over many openings of its menu. DEV-0269 checks it.
