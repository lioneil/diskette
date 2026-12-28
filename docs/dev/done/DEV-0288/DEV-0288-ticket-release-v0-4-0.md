---
title: Release v0.4.0
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 2
created: 2026-12-26T14:45:57+08:00
updated: 2026-12-28T21:47:39+08:00
sprint: SPRINT-0012
resolved: 2026-12-28T21:47:39+08:00
---

### Summary

Cut `v0.4.0`, the goal of SPRINT-0012, through the release pipeline, as `v0.3.0` is cut in DEV-0278. It has comments and images from the board, each ticket's history, due dates on cards, the drag of several cards and the Settings sidebar.

### Impact

- A `v0.3.0` user gets it with `diskette self-update`.
- `diskette --version` and the board's About modal show `0.4.0`.

### Approach

1. Cut it last, once every other v0.4.0 ticket in `docs/wiki/work/roadmap.md` is merged.
2. Start the full checks on `main`, then rehearse the release:

   ```
   gh workflow run ci.yml --repo lioneil/diskette --ref main -f macos=true
   gh workflow run release.yml --repo lioneil/diskette --ref main
   ```

3. Write the release notes in the form of `v0.3.0`, as this ticket's notes document.
4. Tag the checked commit and push the tag, as "Cut a release" in `docs/wiki/work/releases.md` says. The tag push needs the user's go-ahead in the session.

### Done when

- [x] Every v0.4.0 ticket in the roadmap is done, and `main`'s checks and a rehearsal pass on the commit to tag. Both ran on `5d1b1a20` on 2026-12-28 (runs 52303233883 and 52303238758). The tag is on `a860dcc2`, which adds only the release notes and removes one line of `README.md`. The macOS job got no runner at first and was re-run while the release was built; it passed.
- [x] The `v0.4.0` tag is pushed with the user's go-ahead, and its `release.yml` run passes, including the install jobs. Run 52306347963.
- [x] https://github.com/lioneil/diskette/releases/tag/v0.4.0 lists the six archives and `checksums.txt` as the latest release, with its release notes.
- [x] On this machine, `diskette self-update` takes an installed `v0.3.0` to `v0.4.0`, and `diskette --version` prints `diskette 0.4.0`. Run on 2026-12-28 on a downloaded copy of the `v0.3.0` archive, because the installed `diskette` is a source build.

### Out of Scope

- The wiki editing tickets, which are v0.5.0.
- Package manager formulas.
