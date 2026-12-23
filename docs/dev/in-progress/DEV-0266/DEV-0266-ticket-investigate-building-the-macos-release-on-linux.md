---
title: Investigate building the macOS release on Linux
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 2
created: 2026-12-23T23:34:59+08:00
updated: 2026-12-24T00:32:40+08:00
sprint: SPRINT-0010
links: {blocks: [DEV-0269]}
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

- [ ] Each question under Approach has an answer in this ticket, with the command, run or page that shows it.
- [ ] If a Linux build works, a rehearsal run of `release.yml` with `build` on `ubuntu-latest` passes both macOS smoke jobs, and the tray from its archive has been opened on a Mac. If none works, the ticket says what stopped each option.
- [ ] The ticket records the decision to move or to stay on the Mac runner, with the reason, and a ticket for the move is filed if that is the choice.

### Out of Scope

- Moving the `build` job on `main`.
- The macOS test, `smoke` and `install` jobs.
