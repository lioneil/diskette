---
title: Release v0.2.0
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 2
created: 2026-12-16T10:07:29+08:00
updated: 2026-12-24T00:13:00+08:00
sprint: SPRINT-0010
resolved: 2026-12-24T00:13:00+08:00
rank: 231424
---

### Summary

Cut `v0.2.0`, the goal of SPRINT-0010, through the release pipeline, as `v0.1.0` was cut in DEV-0242. It is the first release a user of `v0.1.0` can reach with `diskette self-update`, and the first that says when a newer one is out.

### Impact

- A `v0.1.0` user installs it with the README's command, and later releases with `diskette self-update`.
- `diskette --version` and the board's About modal show `0.2.0`.

### Approach

- Cut it last in the sprint, once every other SPRINT-0010 ticket is merged.
- Start `ci.yml` by hand on `main` and wait for Linux, macOS and Windows to pass, then tag that commit `v0.2.0` and push the tag, as "Cut a release" in `docs/wiki/work/releases.md` says. The tag push needs the user's go-ahead in the session.
- Watch the `release.yml` run through its checks, six smoke jobs, `publish` and six install jobs. When a job fails, follow "When a run fails" on the same page.

### Done when

- [x] Every other SPRINT-0010 ticket is done (DEV-0266, an investigation, joined the sprint after the tag and is not part of the release), and `main`'s checks pass on Linux, macOS and Windows on the commit to tag.
- [x] The `v0.2.0` tag is pushed with the user's go-ahead, and its `release.yml` run passes, including the install job's self-update step on all six platforms, which proves DEV-0245's AC-9 and the Windows swap of a running binary.
- [x] https://github.com/lioneil/diskette/releases/tag/v0.2.0 lists the six archives and `checksums.txt` as the latest release.
- [x] The README's install command, run on this machine, installs a `diskette` that prints `diskette 0.2.0` for `--version`, and `diskette self-update` then reports that `0.2.0` is already the latest release. (`v0.1.0` has no `self-update`, so it cannot be the starting point.)

### Out of Scope

- Package manager formulas.
