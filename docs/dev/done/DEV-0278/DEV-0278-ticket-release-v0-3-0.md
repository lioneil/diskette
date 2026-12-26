---
title: Release v0.3.0
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 2
sprint: SPRINT-0011
created: 2026-12-26T10:43:59+08:00
updated: 2026-12-27T00:14:24+08:00
resolved: 2026-12-27T00:14:24+08:00
---

### Summary

Cut `v0.3.0` through the release pipeline, as `v0.2.0` was cut in DEV-0250. It has the work of SPRINT-0011: the wiki on the board and through the CLI, the API and MCP, the tray that runs in the background and, on a Mac, opens a board by its name, the comment sorter, the shortcuts search, and the fixes for Windows upgrades, command locks and Markdown tables. One change needs a word to users who upgrade: `diskette tray` no longer stays in the terminal, so a script or service that relies on that adds `--foreground`.

### Impact

- A `v0.2.0` user hears about the release within a day and gets it with `diskette self-update`.
- `diskette --version` and the board's About modal show `0.3.0`.
- It is the first published release built without Mac runners (DEV-0269). No job of the release runs on a Mac, so a fault that only macOS shows would reach users. The background tray (DEV-0254) was run on Linux only; for macOS and Windows it was compiled.

### Approach

1. Once the pull requests of DEV-0124, DEV-0232, DEV-0254 and DEV-0264 are merged, start the full checks on `main`, with macOS on because the tray changed:

   ```
   gh workflow run ci.yml --repo lioneil/diskette --ref main -f macos=true
   ```

2. Rehearse the release on `main`. It builds the six archives, smoke-tests the Linux and Windows ones and publishes nothing:

   ```
   gh workflow run release.yml --repo lioneil/diskette --ref main
   ```

3. Try the tray on a Mac, which needs the user: `diskette tray` gives the prompt back, closing the terminal leaves the tray running, and clicking a running board's name opens it. On Windows, if a machine is at hand, try the first two: a click on a name only opens its submenu there.
4. Write the release notes in the form of `v0.2.0`: what is new in plain words and a semi-formal style, grouped, with a link to every change. The draft is this ticket's notes document.
5. Tag the checked commit and push the tag, as "Cut a release" in `docs/wiki/work/releases.md` says. The tag push needs the user's go-ahead in the session. When a job fails, follow "When a run fails" on the same page.

DEV-0262 changes only how this repository handles Dependabot updates, so the release does not depend on it. It is planned for the same day, 2026-12-27, and goes first.

### Done when

- [x] `main`'s checks pass on Linux, macOS and Windows on the commit to tag, and a rehearsal of `release.yml` passes on it. Both passed on `d2fd2e0d` on 2026-12-26 (runs 51892607739 and 51892610767); a later commit that changes only `docs/` needs no new run. The tag is on `9f80bf50`, which adds only `docs/` and `.diskette/sequence`.
- [x] The background tray works on a Mac. Windows is tried too, or this ticket says that it was not. The Mac test passed on 2026-12-26 (see the comment). The tray was not tried by hand on Windows, which the user accepted the same day: the Go tests pass there and the rehearsal's Windows builds run, but neither opens the tray.
- [x] The `v0.3.0` tag is pushed with the user's go-ahead, and its `release.yml` run passes, including the four install jobs.
- [x] https://github.com/lioneil/diskette/releases/tag/v0.3.0 lists the six archives and `checksums.txt` as the latest release, with its release notes.
- [x] On this machine, `diskette self-update` takes an installed `v0.2.0` to `v0.3.0`, and `diskette --version` prints `diskette 0.3.0`. Run on 2026-12-27 on a downloaded copy of the `v0.2.0` archive, because the installed `diskette` is a source build, which `self-update` refuses.

### Out of Scope

- The rest of the `v1.0.0` list, such as burndown and velocity.
- Package manager formulas.
