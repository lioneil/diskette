---
title: Roll serve to the next free port when its port is taken
type: feature
priority: Medium
reporter: lioneil
labels: [cli]
points: 2
created: 2026-11-06T01:17:05+08:00
updated: 2026-11-16T08:43:35+08:00
rank: 18423
sprint: SPRINT-0005
parent: DEV-0157
links: {blocks: [DEV-0158]}
resolved: 2026-11-16T08:43:35+08:00
---

When `diskette serve` finds port 7700 taken, it tries 7701, 7702 and on until one is free, and prints the address it took. Requested by the user on 2026-11-06.

### Need / Pain / Gain

`serve` in `internal/cli/serve.go` (the `net.Listen` call in `RunE`) fails with "address already in use" when another board or app holds 7700, and the user has to rerun it with `--port N`. Running a board for two projects at once always hits this. With rolling, the second board starts on 7701 with no flag.

### Business Value

Removes a failed first run for anyone with a second board open, and lets agents and scripts start a board without picking a port.

### User Story

As someone with a board already running, I want `diskette serve` in another project to start on the next free port so I do not have to find one myself.

### Acceptance Criteria

1. With 7700 taken and no `--port`, `serve` listens on the first free port from 7701 upward and prints the URL with that port.
2. It tries at most 20 ports (7700 to 7719); when all are taken it fails with the "address already in use" error and the hint to run `diskette serve --port N`.
3. An error other than the port being in use (a bad host, a permission error) fails at once, with no rolling.
4. `--port 0` still takes any free port the system picks.
5. `--open` opens the URL with the port that was taken.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

N/A

#### Accessibility

N/A

#### Components and styling

N/A

#### Responsive layout

N/A

#### Read-only board

Unchanged

#### Empty, loading and error states

The startup line names the port taken. When the port rolled, a second line says the default was in use: `serving Roll at http://localhost:7701`, then `port 7700 is in use, so the board took port 7701`.

#### Live updates

N/A

#### CLI, MCP and API parity

CLI only: the port is chosen at `serve` startup. The MCP `/mcp` endpoint and `/api/v1` follow the board to whichever port it took.

#### Bulk operations

N/A: one server per run.

#### Documentation

The `serve --help` text and the `--port` flag description say the default port rolls to the next free one.

### Out of Scope

- Remembering the last port a project used.
- Whether an explicit `--port N` rolls too, or fails as it does today: decide at design.

### Additional Information

- Where: `internal/cli/serve.go` (`RunE` in the serve command, the `net.Listen` call and its `fail.New` hint).
