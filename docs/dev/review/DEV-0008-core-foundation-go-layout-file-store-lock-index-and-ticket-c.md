---
title: Core foundation: Go layout, file store, lock, index and ticket CRUD
type: feature
priority: High
size: L
---

Child of DEV-0002. Replace the Laravel app with the Go code layout from the DEV-0001 spec, then build config loading and diskette init, the ticket file store (frontmatter, {CODE}-{kind}-{subject}.md names, atomic writes, content hashes), the repo-wide lock, the state.sqlite index with FTS5 and mtime rescan, the ticket CLI (new, show, edit, move, find, list with its query language, delete and delete --hard) with --json, and build/check for the generated board. Done when twenty parallel diskette new calls yield twenty unique codes and a ticket created, edited, moved and archived through the CLI shows each change as a markdown file change and in diskette list.
