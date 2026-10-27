---
title: Core: storage, index, ticket CRUD, sprints, roster and the importer
type: feature
priority: High
size: L
---

Child of DEV-0001 (spec: docs/specs/DEV-0001-diskette.md). Build the domain layer and CLI: ticket folders under status columns, the {CODE}-{kind}-{subject}.md naming, frontmatter fields, comment files, one-sided links, sprint files with committed snapshots and scope logs, the roster, the flock plus hash-checked atomic writes, the state.sqlite index with FTS5, doctor/check/reindex/renumber, the borderless list output, and diskette import from a tracker layout. Done when the spec's VP-1, VP-2 and VP-3 (CLI side) pass and Diskette tracks its own repo after importing it.

Split into four tickets, built in order: [DEV-0008](DEV-0008-core-foundation-go-layout-file-store-lock-index-and-ticket-c.md) (foundation), [DEV-0009](../backlog/DEV-0009-ticket-content-and-roster-comments-links-docs-and-handles.md) (content and roster), [DEV-0010](../backlog/DEV-0010-sprints-plan-start-scope-changes-and-complete.md) (sprints) and [DEV-0011](../backlog/DEV-0011-health-and-import-doctor-reindex-renumber-and-the-tracker-im.md) (health and import). This ticket closes when all four are done.
