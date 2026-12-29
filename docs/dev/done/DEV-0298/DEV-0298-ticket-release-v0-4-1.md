---
title: Release v0.4.1
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 1
created: 2026-12-28T22:08:16+08:00
updated: 2026-12-29T11:06:39+08:00
sprint: SPRINT-0013
rank: 177984
resolved: 2026-12-29T11:06:39+08:00
---

### Summary

Cut `v0.4.1`, a patch release with fixes in the ticket drawer: text in a description can be selected with a double-click, the editor keeps the cursor and the undo history, Edit and Delete under a comment are icons, and a card's menu copies the ticket's code.

### Impact

- A `v0.4.0` user gets it with `diskette self-update`.
- It goes out before any v0.5.0 feature is merged, because a release is cut from `main`.

### Approach

1. Merge DEV-0295, DEV-0291, DEV-0296, DEV-0300 and DEV-0301 first.
2. Start the full checks on `main`, then rehearse the release:

   ```
   gh workflow run ci.yml --repo lioneil/diskette --ref main -f macos=true
   gh workflow run release.yml --repo lioneil/diskette --ref main
   ```

3. Write the release notes in the form of `v0.4.0`, as this ticket's notes document.
4. Tag the checked commit and push the tag, as "Cut a release" in `docs/wiki/work/releases.md` says. The tag push needs the user's go-ahead in the session.

### Done when

- [x] Every v0.4.1 ticket in the roadmap is done, and `main`'s checks and a rehearsal pass on the commit to tag.
- [x] The `v0.4.1` tag is pushed with the user's go-ahead, and its `release.yml` run passes, including the install jobs.
- [x] https://github.com/lioneil/diskette/releases/tag/v0.4.1 lists the six archives and `checksums.txt` as the latest release, with its release notes.
- [x] `diskette self-update` takes a downloaded copy of `v0.4.0` to `v0.4.1`, and `diskette --version` prints `diskette 0.4.1`.

### Out of Scope

- Any v0.5.0 feature.
