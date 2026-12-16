---
title: Release v0.1.0
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 2
sprint: SPRINT-0009
created: 2026-12-15T21:24:18+08:00
updated: 2026-12-16T09:48:29+08:00
links: {relates: [DEV-0190, DEV-0191]}
rank: 216064
resolved: 2026-12-16T09:48:29+08:00
---

### Summary

Cut Diskette's first release, `v0.1.0`, which is the goal of SPRINT-0009. It goes through the release pipeline DEV-0190 built and the install scripts DEV-0191 added, and it is checked on the platforms the README's install command names.

### Impact

- A newcomer installs Diskette with the README's one-line command, which prints "No release was found" until a release is published.
- `diskette --version` and the board's About modal show `0.1.0`.
- Each later release follows the same steps in `docs/wiki/work/releases.md`.

### Approach

- Cut it last in the sprint, once every other SPRINT-0009 ticket is merged and `main`'s checks pass.
- Tag `v0.1.0` on `main` and push the tag, as "Cut a release" in `docs/wiki/work/releases.md` says. The tag push needs the user's go-ahead in the session.
- Watch the `release.yml` run through its six smoke jobs, `publish` and its six install jobs. When a job fails, follow "When a run fails" on the same page.

### Done when

- [x] Every other SPRINT-0009 ticket is done, and `main`'s checks pass on the commit to tag.
- [x] The `v0.1.0` tag is pushed with the user's go-ahead, and its `release.yml` run passes: the six smoke jobs, `publish` and the six install jobs.
- [x] https://github.com/lioneil/diskette/releases/tag/v0.1.0 lists the six archives and `checksums.txt` as the latest release.
- [x] The README's install command, run on this machine, installs a `diskette` that prints `diskette 0.1.0` for `--version`.

### Amendments

- 2026-12-16: `ci.yml` run 49693423493 passed on `3f42f8d2` on Linux, macOS and Windows, and `v0.1.0` was tagged on that commit. Release run 49694232668 passed all 18 jobs: the four checks, `build`, the six smoke jobs, `publish` and the six install jobs. The install script was saved from the README's URL and run with `sh`, and it installed `~/.local/bin/diskette`, which prints `diskette 0.1.0`. The user turned immutable releases off before the release, and `docs/wiki/work/releases.md` says so.

### Out of Scope

- Self-update from the CLI (DEV-0006).
