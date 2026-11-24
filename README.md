# Diskette

A local-first issue tracker that keeps its tickets as markdown files in your git repo. It has sprints, a kanban board, a backlog, a wiki, an MCP server for AI agents and a bring-your-own-key AI chat, and it ships as one binary per platform.

Diskette is in early development and written in Go. The web board is a Vue 3 single-page app embedded in the binary.

On the web board, with a sprint active, the board shows only that sprint's tickets and its Done column shows every ticket done in the sprint. With no active sprint, the board shows every ticket under a No active sprint banner, its Done column shows the last 14 days, and Show all done at its foot shows the rest.

## Configuration

A project's shared settings are in `.diskette/config.yml`, which git shares with the team. `sprints: false` turns sprints off for everyone: `diskette sprint off` and `diskette sprint on` change it, as do the Use sprints switch in the board's Settings and the MCP tool `settings_update`. Without the key, sprints are on.

While sprints are off, the web board hides its sprint UI: the Planning page with its sidebar row, G then P and the command palette's Go to Planning, the app bar's sprint chip, the No active sprint banner, the sprint code on cards, and the ticket's Sprint field. The Done column then shows the last 14 days. The Tickets page keeps its Sprint filter, column and sort. A `/planning` address opens the board. Sprints, their files and the sprint commands are unchanged, and turning sprints back on shows every part again.

## Building

```bash
go test ./...
go build -o dist/ ./cmd/diskette
```

The web board is linted with `npm --prefix web run lint`. Run `make hooks` once per clone to lint before every push.

## Why Go

Diskette was prototyped twice, as a Laravel app packaged with FrankenPHP and as a Go program, and both were measured on the same runners. The Go binary was about 12 MB against 124 to 144 MB, and listed tickets in single-digit milliseconds against 156 to 210 ms. The numbers are in [the Go spike results](docs/wiki/go-static-binary-spike.md).
