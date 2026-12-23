---
title: Feature the Light theme in the README
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 3
sprint: SPRINT-0010
created: 2026-12-23T12:18:54+08:00
updated: 2026-12-23T15:21:33+08:00
links: {relates: [DEV-0237]}
resolved: 2026-12-23T15:21:33+08:00
rank: 243712
---

### Summary

The README shows the Board, an open ticket, the Planning page and the Tickets page in the default Light theme. The other themes move to the smaller row under them, with one Board picture each. The README's text is touched up in the same pass.

### Impact

- The four large pictures are in Retro Light today, a theme a user has to pick in Settings. A newcomer on a light system sees the Light theme on the first run, so the README should show that one.
- The pictures date from 2026-12-16 and the board has changed since: cards hide the sprint label during an active sprint (DEV-0252), and each lane has its own sorting (DEV-0182) and menu (DEV-0092).
- v0.2.0 is announced with this README, so this ticket ships before the release (DEV-0250).

### Approach

- Screenshots, all in `docs/assets/img/screenshots/` at 1440 by 900:
  - `board.png`, `ticket.png`, `planning.png` and `tickets.png` in Light.
  - The theme row shows the Board in Dark, Retro Light and Retro Dark: `board-dark.png`, a new `board-retro-light.png`, and `board-retro-dark.png`. `board-light.png` would repeat `board.png`, so it is removed.
- No picture shows the sidebar's Coming Soon label. Reports, Wiki and Chat are ordinary sidebar links in all of them, as if every feature is present. The four Board pictures were taken again this way on 2026-12-23 with DEV-0237; `ticket.png`, `planning.png` and `tickets.png` still show the label.
- Build the Inkwell demo project with `docs/dev/done/DEV-0241/inkwell-seed.sh` and a current `make build`, and extend `capture-board.mjs` in DEV-0237's folder, which takes the Board pictures: it sets the theme before the page loads, pins today to 2026-12-09 in the browser and in the server's answer, and edits the sidebar. No focus ring, and every menu closed.
- The project site (DEV-0237) uses the same files. `site/build.sh` and the `SHOTS` list in `site/site.js` follow the new names, and so does the picture `site/index.html` loads first, so Retro Light on the site still shows a Retro Light board.
- README text: reread the whole file against the current build, correct what is out of date, shorten what is long, and update the captions and `alt` texts of the pictures. Show the user the proposed text changes before committing them. The Dependabot paragraph under Development belongs to DEV-0262.

### Done when

- [x] The README's four large pictures show the Board, an open ticket, Planning and Tickets in the Light theme, taken from the current build.
- [x] No picture shows Coming Soon, and Reports, Wiki and Chat are ordinary sidebar links in each.
- [x] The theme row shows the Board in Dark, Retro Light and Retro Dark, each with a caption that names its theme.
- [x] Every command and claim in the README matches the current build, and the user has approved the text changes.
- [x] The project site shows the matching picture for each of its four themes.

### Amendments

- 2026-12-23: the README warns against hosting the board on the internet, in a new Sharing the board section that also gives the two commands for sharing it on a local network.
- 2026-12-23: the whole text is rewritten in the user's voice, semi-formal and without non-essential clauses. Details that few readers need are in sections that open with a click. The user approved the text.

### Out of Scope

- The social preview image, which stays in Retro Light.
- Pictures of views the README does not show today.
