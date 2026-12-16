---
title: Retake the README screenshots
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 2
sprint: SPRINT-0009
created: 2026-12-15T21:24:12+08:00
updated: 2026-12-16T09:30:13+08:00
links: {relates: [DEV-0233]}
rank: 215040
resolved: 2026-12-16T09:30:13+08:00
---

### Summary

Take the README's seven screenshots again, now that the board's user menu is in the app bar. Each one still shows the sidebar's old user row, and the app bar's Keyboard shortcuts button and Settings gear, which DEV-0233 removed.

### Impact

- A newcomer reading the README sees the board as it is: the round user menu button at the app bar's end, and the sidebar without a user row.
- The release page and the README show the same board on the day `v0.1.0` is published.

### Approach

- The screenshots show a demo project, Inkwell (key `INK`, the viewer `mara`, Mara Quinn), which no longer exists. Rebuild it from the seven images with the CLI from `make build`: the same team, sprints, epics and tickets, in the same lanes and order, with the same labels, priorities, points, assignees and comment counts.
- Commit the seed script in this ticket's folder, so the next retake starts from it.
- Capture each image at a 1440 by 900 viewport, device scale factor 1, in headless Chrome, with `diskette.theme` set in localStorage before the page loads: the four main shots in Retro Light, and one Board shot each in Light, Dark and Retro Dark. Each shows the same view and state as the old image, with the pointer off every control, no focus ring and every menu closed.
- Compare each new image with the old one. The intended differences are the user menu button, the two removed app bar buttons and the sidebar without its user row.

### Done when

- [x] `docs/assets/img/screenshots/` holds the seven images taken again at 1440 by 900: `board.png`, `ticket.png`, `planning.png` and `tickets.png` in Retro Light, and `board-light.png`, `board-dark.png` and `board-retro-dark.png`.
- [x] Each shows the same view as before, with the round user menu button at the app bar's end and no user row in the sidebar.
- [x] The Inkwell seed script is committed in this ticket's folder.

### Amendments

- 2026-12-16: the seed script, `inkwell-seed.sh`, takes the diskette binary and a target folder. Where the old images were silent it chose values that keep every visible count: sprint 1 "Kickoff" (Nov 30 to Dec 6), the names Theo Park and Ines Alvarez, `INK-0017` "Share a notebook by link" (5 points, SPRINT-0003, in the Sharing epic), the comment text and `INK-0003`'s full title. The capture pinned the board's today to 2026-12-09 so the sprint dates read as before. The drawer's "No epic" glyph in `ticket.png` is the current build's icon.

### Out of Scope

- New screenshots of views the README does not show today.
