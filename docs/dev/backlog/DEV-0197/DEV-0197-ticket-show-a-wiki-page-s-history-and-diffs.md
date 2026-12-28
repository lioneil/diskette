---
title: Show a wiki page's history and diffs
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 5
parent: DEV-0005
created: 2026-11-26T19:24:14+08:00
updated: 2026-12-28T22:08:22+08:00
rank: 181248
sprint: SPRINT-0013
---

### Goal

**As a teammate reading a wiki page**, _I want to see its history from git and the diff of each change_, **so that** _I can tell who changed a page, when and why, and what an earlier version said_.

### Need / Pain / Gain

A page's past is in git, but the board does not show it. `GitDates` in `internal/store/git.go` runs `git log --follow --format=%aI` for a ticket file to find its first and last commit dates, so the pattern for calling the local `git` binary exists, and the spec says "wiki history and diffs come from the local git binary". Nothing reads commit subjects, authors or diffs yet. DEV-0034 builds a different history for tickets (files in `.diskette/history/`) and says wiki history belongs to this epic.

### Business Value

Anyone can audit a page without leaving the board: who rewrote a guideline, when a decision was added. It is VP-5's "history lists real commits".

### Acceptance Criteria

1. [ ] **Given** a committed page, **when** the user opens its History tab, **then** it lists the commits that touched the page, newest first, following renames, each with the author's name, the date (`RelativeTime`), the subject and the short hash.
2. [ ] **Given** a page with changes not yet committed, **when** History opens, **then** the first row is "Uncommitted changes" and its diff is the working file against the last commit.
3. [ ] Choosing a commit shows its diff for that page: added lines, removed lines and hunk headers, with line numbers, in both themes.
4. [ ] A page that is new and not yet committed shows "No history yet, this page has not been committed", and a project that is not a git repository, or a machine with no `git` binary, shows "History needs git" and still shows the page.
5. [ ] History lists at most 50 commits and offers "Load more".
6. [ ] A page that was renamed shows the commits from before the rename, and marks the row where the name changed.
7. [ ] `diskette wiki history PAGE [--limit N]` and `diskette wiki diff PAGE SHA` print the same data, and the API and MCP return the same JSON.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

N/A: the page's tabs are reached with Tab and arrow keys, as the drawer's tabs are, and a bare letter would clash with the page keys of the edit and rename tickets.

#### Context menu entry

The wiki tree rows' menu and the page header's More actions menu gain History (history icon), after Copy file path. Menu or Shift+F10 opens it.

#### Keyboard navigation

The page has two tabs, Page and History, in a `tablist`: Left and Right move between them, Enter or Space selects. In History the commit list is one Tab stop: Up and Down move between commits, Enter shows the diff, and Escape returns to the list. Focus goes to the diff's heading when it opens and back to the commit row when it closes.

#### Accessibility

Tabs use the `tab`, `tablist` and `tabpanel` roles with `aria-selected`. The commit list is a `list`; each row's name reads "Author, date, subject". The diff is a `table` with a caption naming the page and commit. Added and removed lines are told apart by a plus or minus sign and by colour, so colour is never the only cue, and both pass 4.5:1 in light and dark. Loading announces through `useAnnounce`. No motion.

#### Components and styling

Reuses `RelativeTime`, `AvatarLabel` (`components/images`), `PlainTable`, `SkeletonLines`, `EmptyState`, `Banner`, `Button`, `CopyButton` (copy a commit hash), `List` and `ListItem`. New: `WikiHistory.vue`, `WikiDiff.vue`, `useWikiHistory`. The Page and History tabs use the drawer's tab pattern if one exists in `components/ticket/`, else a new `Tabs` atom is proposed in the plan and the user is asked first. In Go: `internal/store/git.go` gains `GitLog` and `GitDiff`, using `exec.Command("git", ...)` with a literal pathspec as `GitDates` does. The user approves a static mockup before the UI is built: the commit list, a diff, the uncommitted row and the no-git state, 1440 px and 390 px, both themes.

#### Responsive layout

At 1440 px the list and the diff are side by side. At 390 px the list fills the screen and a commit opens its diff on its own screen with a Back button. Long diff lines scroll inside the diff block. No sideways page scroll.

#### Read-only board

Unchanged: history is read-only, so a viewer without write access sees it, and the server refuses nothing.

#### Empty, loading and error states

Loading shows `SkeletonLines`. Empty: "No history yet, this page has not been committed". No git: "History needs git. Install git, or open this folder in a git repository." A failed `git` call shows the error text from git and Retry. No toasts.

#### Live updates

A commit made from the terminal changes no file, so no page event fires. The History tab refetches when the page's file changes (the page events) and when the tab regains focus, and shows "Refresh" for a commit made while it stays open. A page deleted while History is open keeps the history of its last commit with a "This page was deleted" banner.

#### CLI, MCP and API parity

All three ship here.

- CLI: `diskette wiki history PAGE [--limit N] [--json]` and `diskette wiki diff PAGE SHA`.
- API: `GET /api/v1/wiki/history?page=...&limit=...&before=SHA` and `GET /api/v1/wiki/diff?page=...&sha=...`.
- MCP: `wiki_history`, which takes a page and a limit, and returns commits and, when a sha is named, its diff.

#### Bulk operations

N/A: history belongs to one page.

#### Documentation

`--help` for `wiki history` and `wiki diff`, and a line in the wiki's own page about what History shows and why it needs git.

### Out of Scope

- Restoring or reverting to an old version.
- Comparing two arbitrary commits.
- Blame, and a diff between branches.
- History of a folder or of the whole wiki.
- A ticket's history (DEV-0034).

### Additional information

- Source: DEV-0005; DEV-0001 spec "Wiki" ("per-page history and diffs from git log") and "Architecture" ("Wiki history and diffs come from the local git binary").
- Where: `internal/store/git.go` (`GitDates`), `internal/domain/wiki.go`, `web/src/components/wiki/`.
- Design: mockup needed.
- Related: DEV-0034, which says wiki history is this epic's.
- Open questions: none. Uncommitted changes are shown, which the spec does not require, because a page just edited in the board has no commit yet.
- Checked against the code on 2026-12-28:
  - The drawer's tab pattern exists since DEV-0287: `TicketActivityTabs.vue` and `useTicketActivity.js`. The page's tabs follow it, and what the two share is taken out of it, so no question to the user is needed.
  - `internal/store/git.go` still has no function that reads commit subjects or diffs.
  - The first load of the board has about 260 bytes left of its 150 KB budget, so new code is loaded with the wiki page or when it is used.
