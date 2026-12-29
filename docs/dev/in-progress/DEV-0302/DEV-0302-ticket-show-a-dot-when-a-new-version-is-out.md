---
title: Show a dot when a new version is out
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 2
created: 2026-12-29T10:55:12+08:00
updated: 2026-12-29T10:57:48+08:00
sprint: SPRINT-0013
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

Unchanged: the dot is on controls that are already reached with the keyboard, and takes no focus of its own.

#### Accessibility

The dot is hidden from a screen reader, and the control that has it says the same in its accessible name, such as "About, new version available". The dot has enough contrast in both themes.

#### Components and styling

- A dot on each step of the way: the user menu's button in the app bar, its Settings row, and the About row of the Settings sidebar. The user asked for the last one. The first two lead to it.
- `StatusDot.vue` draws the dot, and `newerVersion` in `useAboutDetails.js` says when to show it.
- The notice in `AboutDetails.vue` stays, with `diskette self-update` as code.
- A mockup comes first, with the dot's color, its place on each control, and these places for the notice to compare:
  - (a) The dot on the user menu's button, its Settings row and the About row.
  - (b) A "New version" row with a sparkle icon, shown only when a newer version is out, which opens the notice in About. It is in the Settings sidebar, and the mockup also tries it in the user menu.
  - (c) The green radio tower light in the app bar (`LiveStatus.vue`) as a button that opens the notice. The user's concern is that its green could then read as "connected to the internet", when it means that the board receives live updates from its server.
- The recommendation to start from is (b) with the dot on the user menu's button: the row says what the news is, and the radio tower light keeps its one meaning.

#### Responsive layout

At 390 px the dot is on the About row of the list of categories that Settings opens with. No sideways page scroll.

#### Read-only board

To decide in the design. A viewer without write access cannot update the server, so the default is no dot for them.

#### Empty, loading and error states

No dot while the version is loading, when the request fails, in a dev build, and when no newer version is known.

#### Live updates

- The board reads `newer_version` from `/api/v1/meta` when it loads and when About opens. A board left open for days needs another moment to read it, such as when its tab becomes visible.
- The dot disappears when the board reloads after the update and a restart of the server.

#### CLI, MCP and API parity

The CLI already prints the notice in `diskette --version` and `diskette serve`, and the API has `newer_version`. No new command, tool or route.

#### Bulk operations

N/A

#### Documentation

The README's paragraph on the release check names where the board shows the notice.

### Out of Scope

- An Update button on the board.
- Notifications outside the board, such as from the tray or the browser.

### Additional information

- Source: the user's request on 2026-12-29.
- Design: a mockup is needed before the build.
- Related: DEV-0246, which added the check and the notice in About.
- Open questions:
  - The release check starts only with a command in a terminal (`startReleaseCheck` in `internal/cli/releasecheck.go`). A board started at login or from the tray never starts one, so its dot depends on the user's other commands. Should the server check once a day by itself? That would raise the points.
  - Does the dot stay until the update, or disappear once About has been opened?
