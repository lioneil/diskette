---
title: Publish marked wiki pages to GitHub
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 5
parent: DEV-0005
created: 2026-12-25T13:36:59+08:00
updated: 2026-12-26T02:09:43+08:00
---

### Goal

**As a maintainer who keeps a project's wiki in `docs/wiki/`**, _I want one command that publishes the pages I marked to the repository's GitHub wiki_, **so that** _readers see them there without me keeping a second copy_.

### Need / Pain / Gain

A project's wiki can be read on the board, in an editor and in the repository. The GitHub wiki is a separate git repository with other rules: it ignores folders in page addresses, shows the file name as the title and names its special pages `Home`, `_Sidebar` and `_Footer`. Copying the files by hand breaks their links. DEV-0236 added a program that does this for Diskette's own wiki, `scripts/wikipublish`, with the repository's address written into it, so no other project can use it.

### Business Value

Any project that uses Diskette can have a public wiki from the files it already keeps, and only the marked pages leave the repository.

### Acceptance Criteria

1. [ ] `diskette wiki publish` pushes every page whose front matter has `publish: true` to the GitHub wiki of the project's remote, in one commit. A page without the key, or with any other value, is never published.
2. [ ] Links between published pages open the wiki page, and links to any other file in the repository open that file on GitHub.
3. [ ] `diskette wiki publish --out FOLDER` writes the published copy to a folder and pushes nothing.
4. [ ] The command lists the pages it will add, change and remove, and asks before it pushes. `--yes` skips the question.
5. [ ] A page on the GitHub wiki that Diskette did not publish is reported, and is removed only with a flag that says so.
6. [ ] When nothing changed, the command says so and makes no commit.
7. [ ] Diskette's own workflow (`.github/workflows/wiki.yml`) and the wiki step in `.github/workflows/ci.yml` use this command, and `scripts/wikipublish` is gone.

### Feature checklist

#### Settings entry

N/A: which pages are published is in each page, and the destination comes from the git remote.

#### Keyboard shortcut

N/A: the command line only.

#### Context menu entry

N/A: the command line only.

#### Keyboard navigation

N/A: the command line only.

#### Accessibility

N/A: the command line only. Its output follows the CLI's color rules, and `--no-color` applies.

#### Components and styling

N/A: no UI.

#### Responsive layout

N/A: no UI.

#### Read-only board

Unchanged.

#### Empty, loading and error states

Each refusal has a hint: no page is marked, the remote is not on GitHub, the wiki has no first page yet (GitHub creates its repository only after one is saved in the browser), the push was refused, two pages share a title, a page has no title, and a link points at a missing file.

#### Live updates

N/A: it reads the files once.

#### CLI, MCP and API parity

CLI only. Publishing changes something outside the project and uses the caller's git credentials, so an agent gets no MCP tool for it, and the board no route.

#### Bulk operations

It publishes every marked page at once.

#### Documentation

`--help`, the generated commands page, and a wiki page on publishing with an example GitHub Actions workflow.

### Out of Scope

- GitLab, Gitea and other hosts.
- A static site.
- A control on the board that sets `publish: true` (it needs DEV-0194 first).

### Additional information

- Source: the discussion of DEV-0236 on 2026-12-25.
- Design: N/A, no UI.
- Starting point: `build` in `scripts/wikipublish/main.go` already picks the marked pages, names them, rewrites their links and refuses a broken link, a missing title and two pages with one name. New here are the command, the address from the git remote, the push, the list of changes with its question, and criterion 5: today's workflow replaces the whole wiki, so a page edited there by hand is lost.
- Related: DEV-0236 (the first version of the conversion), DEV-0192 and DEV-0193 (reading the wiki), DEV-0195 (`[[links]]`, which the conversion has to handle once they exist).
- Open questions: whether a project can name another wiki repository in `.diskette/config.yml`.
