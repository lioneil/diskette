# Release notes of v0.3.0

The text for the GitHub release page, from the next line on. The heading above and this line stay out of it.

## What's new in 0.3.0

This release puts your project's wiki on the board, keeps the tray running without a terminal and makes tickets easier to read.

**Your wiki, on the board**
- Pages in `docs/wiki/` now open from the Wiki link in the sidebar, with a list of pages and working links between pages and tickets. You still edit them as files.
- Agents and scripts can read them too, with `diskette wiki list` and `diskette wiki show`, over MCP and through the API.

**A tray that stays out of the way**
- `diskette tray` gives your terminal back right away, and closing the terminal leaves the tray running.
- On a Mac, click a running board's name in the menu to open it.

**A clearer board**
- During a sprint, the Board shows the sprint's name beside its title.
- Comments can be sorted newest or oldest first.
- Press `?` to search the keyboard shortcuts by name or by key.
- A small runner shows how far the sprint has come.
- Browser tabs start with the page or the ticket's code, so they are easier to tell apart.

**Better tables**
- A wide table scrolls in its own box, and its words no longer break in the middle.
- Tables with extra spacing in their columns now open in the visual editor.

**Fixes**
- Commands that run at the same moment wait for each other for up to 30 seconds. Before, some gave up after 5.
- On Windows, an upgrade no longer leaves old copies of Diskette behind.

**A new user guide:** installation, sprints, teams, AI agents and every command are now explained in the [wiki](https://github.com/lioneil/diskette/wiki).

**Updating from 0.2.0:** run `diskette self-update`. If a script or service of yours needs `diskette tray` to keep running in the terminal, add `--foreground`. Starting the tray when you log in needs no change.

[See every change](https://github.com/lioneil/diskette/compare/v0.2.0...v0.3.0)
