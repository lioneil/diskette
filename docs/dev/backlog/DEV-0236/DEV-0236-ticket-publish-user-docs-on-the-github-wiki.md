---
title: Publish user docs on the GitHub wiki
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 5
parent: DEV-0173
created: 2026-12-15T09:44:22+08:00
updated: 2026-12-24T01:13:38+08:00
links: {relates: [DEV-0084]}
rank: 19255
sprint: SPRINT-0011
---

### Summary

Write the user documentation on the repository's GitHub wiki, which is enabled and empty. The README covers install and first steps; everything past it (every command and flag, the ticket file format, the configuration keys, sprints, teams and the MCP tools) can be read today only in the source.

### Impact

- A newcomer who outgrows the README finds each topic on its own page, linked from the README and the wiki sidebar.
- A person or an agent setting up MCP finds both transports and every tool in one place.
- The README stays short, because the detail goes to the wiki.

### Approach

- Keep the pages in the main repository under `docs/github-wiki/`, one Markdown file per page, so a change to a command updates its page in the same pull request and the pages are reviewed with the code. `docs/wiki/` stays the contributors' wiki (coding guides, work process, brand).
- A workflow, `.github/workflows/wiki.yml`, runs on a push to `main` that changes `docs/github-wiki/`, and on `workflow_dispatch`. It replaces the content of the wiki repository, `https://github.com/lioneil/diskette.wiki.git`, with the folder's files in one commit. Planning checks with a run that `GITHUB_TOKEN` with `contents: write` can push to the wiki repository; when it cannot, the workflow takes a fine-grained token from a repository secret that the user creates.
- The pages, named as the wiki shows them:
  - `Home.md`: what Diskette is in two sentences, and the list of pages.
  - `Installation.md`: the source build today, and the install script once it ships.
  - `Getting-started.md`: start a project, file a ticket, move it, open the board.
  - `Commands.md`: every command and flag, matching the binary's `--help`. Planning decides whether a small generator writes it from the commands' help text.
  - `Ticket-files.md`: the folder layout, every front matter key, the columns, the codes and the sequence ref.
  - `Configuration.md`: every key of `.diskette/config.yml` and `.diskette/local.yml`, with its default.
  - `Sprints.md`: create, start, close and carry over.
  - `Teams.md`: members, agents, `whoami` and tokens.
  - `AI-agents-and-MCP.md`: stdio and HTTP setup for Claude Code and other clients, the token, and every MCP tool with its arguments.
  - `Troubleshooting.md`: the errors a newcomer meets and their fixes.
  - `_Sidebar.md` with the page list, and `_Footer.md` saying the pages are edited through pull requests to `docs/github-wiki/`.
- Each fact on a page is checked against the code or a run of the built binary, and each command shown runs as written in a scratch project.
- The README's nav gets a link to the wiki, and its sections link to the matching pages.
- Open question, settled when this ticket starts: whether the contributor wiki, `docs/wiki/`, is published too. Its 36 pages would need the sync to give each a unique name (four `README.md`, two `jsdoc.md` and two `linting.md` collide once folders are dropped), rewrite its 228 relative links to wiki links, and handle its links into the code, which have no wiki page. GitHub already renders `docs/wiki/` in the repository with every link working. Publishing it adds about 2 points.
- Needs the user, once: save a first page of the wiki in the browser, because GitHub creates the wiki's git repository only then; and tick Restrict editing to collaborators only in Settings, General, Features, so the sync never overwrites an outside edit.

### Done when

- [ ] `docs/github-wiki/` holds the pages above, and each command shown runs as written against the built binary.
- [ ] The workflow publishes the folder on a push to `main`, and https://github.com/lioneil/diskette/wiki shows the pages with the sidebar.
- [ ] Wiki editing is restricted to collaborators.
- [ ] The README links to the wiki.

### Out of Scope

- Diskette's own wiki feature for projects, planned for v1.
