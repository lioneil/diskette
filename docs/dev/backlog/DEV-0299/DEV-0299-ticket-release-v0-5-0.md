---
title: Release v0.5.0
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 2
created: 2026-12-28T22:08:22+08:00
updated: 2026-12-28T22:08:22+08:00
sprint: SPRINT-0013
---

### Summary

Cut `v0.5.0`, the goal of SPRINT-0013. It has wiki pages that can be created, edited, linked, renamed and searched on the board, with their backlinks and history, a ticket's documents in the ticket's own pane, and a choice of layout for a ticket's fields.

### Impact

- A `v0.4.1` user gets it with `diskette self-update`.
- `diskette --version` and the About category of Settings show `0.5.0`.

### Approach

1. Cut it last, once every other v0.5.0 ticket in `docs/wiki/work/roadmap.md` is merged.
2. Start the full checks on `main`, then rehearse the release:

   ```
   gh workflow run ci.yml --repo lioneil/diskette --ref main -f macos=true
   gh workflow run release.yml --repo lioneil/diskette --ref main
   ```

3. Take the wiki editing out of the Planned section of `README.md`, which goes into the archives.
4. Write the release notes in the form of `v0.4.0`, as this ticket's notes document.
5. Tag the checked commit and push the tag, as "Cut a release" in `docs/wiki/work/releases.md` says. The tag push needs the user's go-ahead in the session.

### Done when

- [ ] Every v0.5.0 ticket in the roadmap is done, and `main`'s checks and a rehearsal pass on the commit to tag.
- [ ] The `v0.5.0` tag is pushed with the user's go-ahead, and its `release.yml` run passes, including the install jobs.
- [ ] https://github.com/lioneil/diskette/releases/tag/v0.5.0 lists the six archives and `checksums.txt` as the latest release, with its release notes.
- [ ] `diskette self-update` takes a downloaded copy of `v0.4.1` to `v0.5.0`, and `diskette --version` prints `diskette 0.5.0`.

### Out of Scope

- Publishing marked wiki pages to GitHub (DEV-0274), which is v0.6.0.
- Package manager formulas.
