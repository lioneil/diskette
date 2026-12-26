---
title: 'Wiki: GitHub-style pages with links, history, backlinks and search'
type: epic
priority: Medium
size: M
created: 2026-10-27T15:08:53+08:00
updated: 2026-12-26T02:09:43+08:00
rank: 39936
labels: [v1]
---

Child of DEV-0001 (spec: docs/specs/DEV-0001-diskette.md). Pages under docs/wiki/ with reserved home, sidebar and footer, [[Page]] and [[DEV-0001]] links with red links for missing pages, browser create/edit/rename/delete, per-page history from git log, FTS5 search, a backlinks panel, and the wiki MCP tools. Done when the wiki half of the spec's VP-5 passes.

Support for Obsidian's links was dropped on 2026-12-26, and its two tickets (DEV-0200 and DEV-0201) are archived. `[[Page]]` and `[[DEV-0001]]` links inside the wiki stay (DEV-0195). Markdown links stay the portable form, since GitHub and VS Code show `[[...]]` as plain text.

### Work order

Split into ten tickets on 2026-11-26, 54 points, in build order. DEV-0274 joined on 2026-12-25. The first two are done, and DEV-0200 and DEV-0201 were dropped on 2026-12-26, which leaves seven tickets and 36 points. Each ships with its CLI, MCP and API parity, and each with a UI waits for the user's approval of a static mockup.

1. DEV-0192: Read wiki pages through CLI, API and MCP (5), done 2026-12-24
2. DEV-0193: Read the wiki on the board (8), done 2026-12-24
3. DEV-0194: Create, edit and delete wiki pages (8), ready to start
4. DEV-0195: Link pages and tickets with double brackets (5), blocked by DEV-0194
5. DEV-0196: Rename a wiki page and rewrite its links (5), blocked by DEV-0195
6. DEV-0197: Show a wiki page's history and diffs (5), ready to start
7. DEV-0198: Search wiki pages with full-text search (5), ready to start
8. DEV-0199: Show the backlinks of a wiki page (3), blocked by DEV-0195
9. DEV-0274: Publish marked wiki pages to GitHub (5), ready to start

Decisions made at the split: a page is its path under `docs/wiki/` without `.md`; a bare `[[name]]` resolves to the match in the linking page's folder, then the one with the fewest folders, then path order; a folder's `README.md` is that folder's page, and `docs/wiki/README.md` stands in for a missing `home.md` (changed from the project's `README.md` on 2026-12-24); label links are `[[name|label]]` only, which amends the DEV-0001 spec's `[[label|Page Name]]`.
