# Release notes of v0.3.0

The text for the GitHub release page, from the next heading on. The heading above and this line are not part of it.

## What's new in 0.3.0

Version 0.3.0 adds the project wiki to the board, runs the system tray in the background, and improves the board and its tables.

**Wiki**
- The board displays the pages in `docs/wiki/`, with a page list and links between pages and tickets. Pages are read-only on the board and are edited as files.
- The commands `diskette wiki list` and `diskette wiki show` read the same pages. They are also available through MCP and the API.

**System tray**
- `diskette tray` starts the tray in the background. The tray continues to run after the terminal is closed.
- On macOS, clicking the name of a running board opens it in the browser.

**Board**
- The Board header shows the active sprint.
- Comments can be sorted by newest or oldest first.
- The keyboard shortcuts dialog has a search by name or key, and arranges its groups in columns.
- The sprint progress bar marks the current progress with a runner.
- Browser tab titles begin with the page name or the ticket code.

**Tables**
- Wide tables scroll horizontally within the page, and words in table cells no longer break at arbitrary letters.
- Tables with padded columns open in the visual editor.

**Fixes**
- Commands that run at the same time wait up to 30 seconds for each other, increased from 5 seconds.
- Upgrades on Windows no longer leave old copies of Diskette behind.

**Documentation**
- A user guide is available in the [wiki](https://github.com/lioneil/diskette/wiki). It covers installation, sprints, teams, AI agents and every command.

**Upgrading from 0.2.0**
- The command `diskette self-update` installs this release.
- `diskette tray` no longer stays in the foreground. Scripts and services that depend on the previous behavior require the `--foreground` flag. Existing login entries need no change.

[Full list of changes](https://github.com/lioneil/diskette/compare/v0.2.0...v0.3.0)
