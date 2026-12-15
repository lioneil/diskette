---
title: Draw the logo on diskette init and serve
type: feature
priority: Low
reporter: lioneil
labels: [cli]
points: 3
sprint: SPRINT-0008
created: 2026-12-10T16:52:55+08:00
updated: 2026-12-10T20:37:17+08:00
resolved: 2026-12-10T20:37:17+08:00
rank: 207872
---

### Goal

**As someone who starts a board from a terminal**, _I want `diskette init` and `diskette serve` to draw the Diskette logo above their output_, **so that** _the tool greets me with its own mark and I know it at a glance_.

### Need / Pain / Gain

`diskette init` prints one line, "initialised DEV in docs/dev" (`initCmd` in `internal/cli/init.go`), and `diskette serve` prints its INFO badges and the Ctrl+C hint (`announce` in `internal/cli/serve.go`). Nothing in either says Diskette. The logo now exists as `docs/assets/img/logo.png` (DEV-0203): a floppy disk with a rainbow label beside the word "diskette" in horizontal rainbow stripes.

### Business Value

The first thing a new user sees in their terminal carries the brand, before the repository goes public (DEV-0189).

### Feature checklist

#### Settings entry

None. The logo shows only when the command writes to a terminal with color, as `terminal` in `internal/cli/table.go` decides, which honours `NO_COLOR`. `NO_COLOR=1`, a pipe or `--json` leaves the logo out.

#### Keyboard shortcut

N/A: a terminal command.

#### Context menu entry

N/A: a terminal command.

#### Keyboard navigation

N/A: a terminal command.

#### Accessibility

The logo is decoration drawn above the existing lines, which keep their wording, so a terminal screen reader reads the same text after it. No color carries meaning.

#### Components and styling

The design decides how the logo is drawn, from a terminal preview of the candidates that the user picks from before the build. The colors are the logo's colors, one per row.

#### Responsive layout

A terminal narrower than the logo gets no logo.

#### Read-only board

N/A: `init` and `serve` run on the machine that holds the repository.

#### Empty, loading and error states

A command that fails, such as `init` in a folder that already has a board or `serve` with every port taken, prints its error and no logo.

#### Live updates

N/A: the logo is drawn once when the command starts its output.

#### CLI, MCP and API parity

CLI only: `init` and `serve` are terminal commands, and MCP and the API have no greeting.

#### Bulk operations

N/A: no tickets are involved.

#### Documentation

None: no `--help` text, README or wiki page quotes the output of `init` or `serve`.

### Out of Scope

- The logo on any other command.
- A flag to turn the logo off, beyond `NO_COLOR` and a pipe.
- The logo in the web app bar and the favicons (DEV-0203) and the tray icons (DEV-0204).

### Additional information

- Source: the user's request in chat on 2026-12-10.
- Design: a terminal preview of the candidate drawings, picked by the user before the build.
- Related: DEV-0203 (the logo).
- Open questions: none. The logo is the word "diskette" in FIGlet's standard font, 5 rows by 34 columns, one of the logo's colors per row and no floppy. The user first picked block letters with a floppy on 2026-12-10, found them rough in review, and chose the standard font from a terminal preview of FIGlet fonts.
