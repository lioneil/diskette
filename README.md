# Diskette

A local-first issue tracker that keeps its tickets as markdown files in your git repo. It has sprints, a kanban board, a backlog, a wiki, an MCP server for AI agents and a bring-your-own-key AI chat, and it ships as one binary per platform.

Diskette is in early development and written in Go. The web board is a Vue 3 single-page app embedded in the binary.

On the web board, with a sprint active, the board shows only that sprint's tickets and its Done column shows every ticket done in the sprint. With no active sprint, the board shows every ticket, its Done column shows the last 14 days, and Show all done at its foot shows the rest.

## Configuration

A project's shared settings are in `.diskette/config.yml`, which git shares with the team. `sprints: false` turns sprints off for everyone: `diskette sprint off` and `diskette sprint on` change it, as do the Use sprints switch in the board's Settings and the MCP tool `settings_update`. Without the key, sprints are on. `serve.port` sets the port `diskette serve` starts from, 7700 without the key, and `--port` overrides it for one run.

While sprints are off, the web board hides its sprint UI: the Planning page with its sidebar row, G then P and the command palette's Go to Planning, the app bar's sprint chip, the Tickets page's Sprint filter, column and sort, the sprint code on cards, and the ticket's Sprint field. The Done column then shows the last 14 days. A `/planning` address opens the board. Sprints, their files and the sprint commands are unchanged, and turning sprints back on shows every part again.

## Teams

In a git repository with a remote, diskette reserves each new ticket code on the remote before it writes the ticket, so two clones never give out the same code, whichever branch each is on. The counter is a hidden ref, `refs/diskette/sequence`, which a plain `git fetch` leaves alone. Diskette picks the current branch's upstream remote, then `origin`, then the only remote. `sequence.remote` in `.diskette/config.yml` names another remote, or `off` turns reservation off.

When the remote cannot be reached, diskette files the ticket from the local counter in `.diskette/sequence` and warns that the code is not reserved. If a teammate took the same code in the meantime, `diskette doctor` reports the duplicate after the merge, and `diskette doctor --fix` gives one of the two tickets a new code.

Run `diskette doctor --fix` once in each clone. It sets up the merge driver that resolves `.diskette/sequence` to the larger counter of each key, so a merge or a rebase in a clone resolves the file. `diskette init` and `diskette import` set it up in a new project.

A merge done on the server, such as GitHub's merge button, runs no merge driver, so a pull request can still show a conflict on `.diskette/sequence`. Merging the base branch into the branch locally resolves it.

Every teammate needs a diskette with this feature, since an older one mints codes without reserving them. The merge driver runs `diskette` from the PATH of the program that runs git, so a GUI client or an IDE without `diskette` on its PATH still shows the conflict. The commits of the hidden ref show in `git log --all` and in clients that list every ref.

## Building

```bash
go test ./...
go build -o dist/ ./cmd/diskette
```

The web board is linted with `npm --prefix web run lint`. Run `make hooks` once per clone to lint before every push.

## Why Go

Diskette was prototyped twice, as a Laravel app packaged with FrankenPHP and as a Go program, and both were measured on the same runners. The Go binary was about 12 MB against 124 to 144 MB, and listed tickets in single-digit milliseconds against 156 to 210 ms. The numbers are in [the Go spike results](docs/wiki/go-static-binary-spike.md).
