---
title: 'Wiki: GitHub-style pages with links, history, backlinks and search'
type: epic
priority: Medium
size: M
created: 2026-10-27T15:08:53+08:00
updated: 2026-11-18T17:27:17+08:00
rank: 39936
labels: [v1]
---

Child of DEV-0001 (spec: docs/specs/DEV-0001-diskette.md). Pages under docs/wiki/ with reserved home, sidebar and footer, [[Page]] and [[DEV-0001]] links with red links for missing pages, browser create/edit/rename/delete, per-page history from git log, FTS5 search, a backlinks panel, and the wiki MCP tools. Done when the wiki half of the spec's VP-5 passes.

The wiki also keeps Obsidian-style `[[name]]`, `[[name|label]]`, `[[name#heading]]` and `![[name]]` links working: `import`, `renumber` and `doctor --fix` rewrite a name whose file was renamed, `check` reports a `[[name]]` that matches no Markdown file and no ticket code, and `move` needs nothing because the name does not change. Path-form `[[folder/name]]` links are left alone, since Obsidian reads them from the vault root. Markdown links stay the portable form, since GitHub and VS Code show `[[...]]` as plain text.
