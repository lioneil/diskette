# DEVELOPMENT — work tracker

> **This file is GENERATED.** Don't edit it by hand. The source of truth is **one
> Markdown file per work item** under [`dev/`](./dev/), where the item's **column
> folder is its status**. Regenerate this index with `tracker build`. Edit this
> preamble in [`dev/_index_header.md`](./dev/_index_header.md) and per-column notes
> in `dev/_<column>_note.md`.

The single work tracker for this project. Rich design detail for each item lives in
its spec/plan (see [specs/](./specs/) and [plan/](./plan/), filenames
`DEV-<code>-<slug>.md`) and in git history; the tables below are the glanceable
scoreboard.

**How it works**

- Each work item is a file `dev/<column>/DEV-<code>-<slug>.md` with `key: value`
  frontmatter (`title`/`priority`/`size`/optional `type`/`order`) and a body holding
  its rich detail. Its **status is the folder it lives in**; its **code** is the
  filename's `DEV-####` prefix (`DEV-0042`, numbered in order by `tracker new`;
  older items keep their `DEV-YYYYMMDD-HHMMSS` codes, which stay valid), a stable
  handle that never changes as the file moves between columns.
- **Add an item:** `tracker new "Title" [--type feature|bug] [--brief "sentence"] [--column …] [--priority …] [--size …]` — `--brief` writes the sentence as the whole body (state what done looks like in the prose); bare `--brief` scaffolds a minimal hint + `**Done when:**` line instead of the full sections.
- **Move an item:** `tracker move <code> <column>` (a `git mv`).
- **Find an item:** `tracker find <code>` prints its `<column>	<path>` — resolve a stable code back to the file to open.
- **Columns:** Backlog (captured) · Todo (prioritized, next up) · In Progress (implementation + AI verification) · Review (awaiting human Browser/Manual Review) · Done · Archived (parked / won't-do). Done and Archived are pruned manually.

**Status** renders as an entity: &#9744; open · &#9745; done · &#9746; archived.
**Priority** is High / Medium / Low. **Size** is XS / S / M / L (or `~` when unsized).
**Link, don't quote, paths** — reference every spec/plan/source file as a relative
Markdown link from the item file (`../../specs/<code>-<slug>.md`) so the item body
stays navigable in the docs viewer.

---

## Backlog

| Code | Status | Item | Priority | Size |
|---|---|---|---|---|
| DEV-0010 | &#9744; | Sprints: plan, start, scope changes and complete | High | M |
| DEV-0004 | &#9744; | Web board: kanban, backlog, sprint planning, burndown and browser CRUD | Medium | L |
| DEV-0011 | &#9744; | Health and import: doctor, reindex, renumber and the tracker importer | High | M |
| DEV-0003 | &#9744; | MCP server with identity and hash-checked writes | High | M |
| DEV-0006 | &#9744; | Distribution and agent-kit cutover | Medium | M |
| DEV-0005 | &#9744; | Wiki: GitHub-style pages with links, history, backlinks and search | Medium | M |
| DEV-0007 | &#9744; | AI chat with bring-your-own key | Low | M |

---

## Todo

_None._

---

## In Progress

| Code | Status | Item | Priority | Size |
|---|---|---|---|---|
| DEV-0002 | &#9744; | Core: storage, index, ticket CRUD, sprints, team and the importer | High | L |
| DEV-0001 | &#9744; | Diskette: standalone file-based issue tracker with sprints, MCP and BYOK chat | High | L |

---

## Review

| Code | Status | Item | Priority | Size |
|---|---|---|---|---|
| DEV-0009 | &#9744; | Ticket content and team: comments, links, docs and handles | High | M |

---

## Done

_Recently completed. Pruned manually._

| Code | Status | Item | Priority | Size |
|---|---|---|---|---|
| DEV-0008 | &#9745; | Core foundation: Go layout, file store, lock, index and ticket CRUD | High | L |

---

## Archived

_Long-term parked / abandoned. Pruned manually._
