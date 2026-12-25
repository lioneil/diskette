---
title: Publish user docs on the GitHub wiki
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 8
parent: DEV-0173
created: 2026-12-15T09:44:22+08:00
updated: 2026-12-25T14:22:57+08:00
links: {blocks: [DEV-0274], relates: [DEV-0084]}
rank: 19255
sprint: SPRINT-0011
resolved: 2026-12-25T14:22:57+08:00
---

### Summary

Write the user documentation as pages of the project's own wiki, `docs/wiki/`, and publish the marked ones on the repository's GitHub wiki, which is enabled and empty. The README covers install and first steps; everything past it (every command and flag, the ticket file format, the configuration keys, sprints, teams and the MCP tools) can be read today only in the source.

### Impact

- A newcomer who outgrows the README finds each topic on its own page, linked from the README and the wiki sidebar.
- A person or an agent setting up MCP finds both transports and every tool in one place.
- The same files are read on Diskette's own board and on GitHub, so no page is written twice.

### Approach

- `docs/wiki/` is the one source. A page is published only when its front matter has `publish: true`. A page without the key, or with any other value, stays off the GitHub wiki, so a forgotten mark never publishes an internal note, and the installed coding guides need no edit. This settles whether the contributor wiki is published: only its marked pages are, and none is marked today.
- The user pages are in `docs/wiki/guide/`:
  - `installation.md`: the install script, updating, and building from source.
  - `getting-started.md`: start a project, file a ticket, move it, open the board.
  - `boards-and-tray.md`: `serve`, `up`, `down`, the system tray, and sharing a board safely. `docs/wiki/tray.md` describes the internals for contributors and stays unpublished.
  - `commands.md`: every command and flag, written by a generator from the commands' own help text. CI fails when it is out of date.
  - `ticket-files.md`: the folder layout, every front matter key, the columns, the codes and the sequence ref.
  - `configuration.md`: every key of `.diskette/config.yml` and `.diskette/local.yml`, with its default.
  - `sprints.md`: create, start, close and carry over.
  - `teams.md`: members, agents, `whoami` and tokens.
  - `ai-agents-and-mcp.md`: stdio and HTTP setup for Claude Code and other clients, the token, and every MCP tool with its arguments.
  - `troubleshooting.md`: the errors a newcomer meets and their fixes.
- `docs/wiki/home.md`, `sidebar.md` and `footer.md` are marked too. The board already shows them as the wiki's home, sidebar and footer, and they are published as `Home.md`, `_Sidebar.md` and `_Footer.md`.
- A Go program under `scripts/` builds the published copy in a folder:
  - A page is named after its first heading, because GitHub shows the file name as the title and ignores folders in addresses. The heading itself and the front matter are left out of the copy.
  - A link to a published page becomes that page's wiki address, with its anchor kept. A link to anything else in the repository becomes a link to that file on `main`, and an image its raw address.
  - Two pages with the same title, a page with no title, or a link to a missing file stops the build with an error that names the page.
- `.github/workflows/wiki.yml` runs on a push to `main` that changes `docs/wiki/`, the program or the workflow, and on `workflow_dispatch`. It replaces the content of `https://github.com/lioneil/diskette.wiki.git` with the built folder in one commit, and makes no commit when nothing changed. It uses `GITHUB_TOKEN` with `contents: write`; if that cannot push to the wiki, it takes a fine-grained token from a repository secret the user creates.
- Each fact on a page is checked against the code or a run of the built binary, and each command shown runs as written in a scratch project.
- The README's nav gets a link to the wiki, and its sections link to the matching pages. The two documentation links in `site/index.html` point at the wiki.
- Needs the user, once: save a first page of the wiki in the browser, because GitHub creates the wiki's git repository only then; and tick Restrict editing to collaborators only in Settings, General, Features, so the sync never overwrites an outside edit.

### Done when

- [x] `docs/wiki/guide/` holds the pages above, and each command shown runs as written against the built binary.
- [x] Only pages with `publish: true` are in the published copy, and every link in it opens a wiki page or a file in the repository.
- [x] The workflow publishes on a push to `main`, and https://github.com/lioneil/diskette/wiki shows the pages with the sidebar.
- [x] CI fails when `commands.md` does not match the commands' help text.
- [x] Wiki editing is restricted to collaborators.
- [x] The README and the project site link to the wiki.

### Out of Scope

- A command that publishes any project's wiki (DEV-0274). It reads the same `publish: true` key.
- A control on the board that sets the key.
