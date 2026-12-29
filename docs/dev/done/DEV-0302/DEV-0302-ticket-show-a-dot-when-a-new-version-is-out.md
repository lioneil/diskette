---
title: Show a dot when a new version is out
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-12-29T10:55:12+08:00
updated: 2026-12-29T13:12:58+08:00
sprint: SPRINT-0013
resolved: 2026-12-29T13:12:58+08:00
---

### Goal

**As a developer using the web board**, _I want a dot that leads me to the news of a new version_, **so that** _I know to run `diskette self-update` without opening About to look_.

### Need / Pain / Gain

Settings > About and the About dialog already say "Diskette 0.4.1 is out: run diskette self-update" (`AboutDetails.vue`). Nothing on the board points there, so a user who works only in the browser finds it by chance.

### Business Value

Users move to a new release sooner, and fixes reach them.

### Feature checklist

#### Settings entry

No new setting. `DISKETTE_NO_UPDATE_CHECK` turns the release check off, and the dot with it.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

The dot takes no focus of its own. The New version row of the user menu and the New version category of Settings are reached with the arrow keys, Home and End like the rows beside them, and Enter opens them.

#### Accessibility

The dot is hidden from a screen reader. The user menu's button says "new version available" at the end of its accessible name, and the rows say "New version". The dot has enough contrast in both themes.

#### Components and styling

- A blue dot on the user menu's button in the app bar.
- A New version row with a sparkles icon at the top of the user menu, and a New version category after About in Settings. Both end with the dot until the news has been opened, and both stay until the update.
- The category shows the update command with a copy button, and a link to the release notes.
- `StatusDot.vue` draws the dot and `CopyButton.vue` copies the command. The sparkles icon is new.
- The notice in `AboutDetails.vue` stays as it is.

#### Responsive layout

At 390 px the New version row is in the list of categories that Settings opens with, with the dot before its chevron. The row of the user menu opens the category directly. No sideways page scroll.

#### Read-only board

A viewer without write access cannot update the server, so they see no dot, no row and no category. About still names the newer version.

#### Empty, loading and error states

No dot and no row while the version is loading, when the first request fails, in a dev build, and when no newer version is known. Copying the command shows the toast "Command copied".

#### Live updates

- A running board checks for a new release once a day by itself.
- An open page asks its server for the newer version every hour while it is visible.
- The dot disappears once the news has been opened in that browser, and returns for a later version. The rows disappear when the page reads the description from the updated server.

#### CLI, MCP and API parity

The CLI already prints the notice in `diskette --version` and `diskette serve`, and the API has `newer_version`. No new command, tool or route.

#### Bulk operations

N/A

#### Documentation

The README's paragraph on the release check, `docs/wiki/guide/installation.md` and `docs/wiki/work/releases.md` say that a running board checks too, and where the board shows the news.

### Out of Scope

- An Update button on the board.
- Notifications outside the board, such as from the tray or the browser.

### Additional information

- Source: the user's request on 2026-12-29.
- Design: the user chose from the mockup on 2026-12-29. The spec beside this ticket records the choices.
- Points: raised from 2 to 5 on 2026-12-29, when the server's daily check and the New version category joined the work.
- Related: DEV-0246, which added the check and the notice in About.
- Open questions: none.
