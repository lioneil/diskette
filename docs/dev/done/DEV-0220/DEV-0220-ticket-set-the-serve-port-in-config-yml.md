---
title: Set the serve port in config.yml
type: feature
priority: Medium
reporter: lioneil
labels: [cli]
points: 2
parent: DEV-0157
created: 2026-12-07T09:08:24+08:00
updated: 2026-12-07T09:32:55+08:00
resolved: 2026-12-07T09:32:55+08:00
rank: 201728
---

`diskette serve` without `--port` listens on the port `.diskette/config.yml` names, so each project's board keeps one address. Requested by the user on 2026-12-07.

### Goal

**As someone running boards for several projects**, _I want each project's config.yml to name the port its board listens on_, **so that** _each board has the same address every time I start it, with no flag to type_.

### Need / Pain / Gain

`RunE` of the serve command in `internal/cli/serve.go` starts every project at `defaultPort` (7700) and rolls to the next free port, so a project's board address depends on which other boards started first. A bookmark, a script or an agent that expects a project's board on one port finds another project's board there, and `--port N` has to be typed on every run to avoid it.

### Business Value

Each project gets a stable board address that git shares with the team, so bookmarks, scripts and agents reach the right board without a flag.

### Feature checklist

#### Settings entry

`serve.port` in `.diskette/config.yml`, a port from 1 to 65535. Without the key, the port is 7700. It is set by hand in the file. The board's Settings modal has no entry for it, because a running board cannot move to another port.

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

A missing key keeps 7700. A number outside 1 to 65535 fails every command with `config.yml serve.port: must be a port from 1 to 65535`, and a value that is not a number fails with YAML's decode error, as the other config.yml keys do. The startup line names the port the board took. When the configured port is in use, the board rolls to the next free port, and the in-use line and hint name the configured port in place of 7700.

#### Live updates

A change to `serve.port` takes effect at the next `diskette serve`. A running board keeps its port.

#### CLI, MCP and API parity

CLI only: the port is chosen when `serve` starts. `/mcp` and `/api/v1` answer on whichever port the board took.

#### Bulk operations

N/A: one server per run.

#### Documentation

The `serve --help` text and the `--port` flag description name `serve.port`. README's paragraph on `.diskette/config.yml` gains a sentence on the key.

### Out of Scope

- A port for one clone only, in `.diskette/local.yml`.
- A CLI command or MCP tool that writes `serve.port`.
- `diskette init` writing the key: a new project uses 7700 until someone adds it.
- The Vite dev server's proxy in `web/vite.config.js`, which targets 7700.

### Additional information

- Source: the user's request in chat on 2026-12-07.
- Design: N/A, no UI.
- Related: DEV-0126 (the default port rolls to the next free one), DEV-0157 (parent epic), DEV-0158 (boards in the background).
- Open questions: none. Decided at design on 2026-12-07: the key is `serve.port`, and a configured port that is in use rolls to the next free one, as 7700 does.
