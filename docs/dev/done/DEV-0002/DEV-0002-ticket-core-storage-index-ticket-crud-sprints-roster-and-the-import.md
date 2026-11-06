---
title: 'Core: storage, index, ticket CRUD, sprints, team and the importer'
type: feature
priority: High
size: L
created: 2026-10-27T15:08:53+08:00
updated: 2026-11-01T15:06:06+08:00
resolved: 2026-10-28T08:29:28Z
parent: DEV-0001
rank: 131072
---

Child of DEV-0001 (spec: docs/specs/DEV-0001-diskette.md). Build the domain layer and CLI: ticket folders under status columns, the {CODE}-{kind}-{subject}.md naming, frontmatter fields, comment files, one-sided links, sprint files with committed snapshots and scope logs, the team, the flock plus hash-checked atomic writes, the state.sqlite index with FTS5, doctor/check/reindex/renumber, the borderless list output, and diskette import from a tracker layout. Done when the spec's VP-1, VP-2 and VP-3 (CLI side) pass and Diskette tracks its own repo after importing it.

Split into four tickets, built in order: [DEV-0008](../../done/DEV-0008/DEV-0008-ticket-core-foundation-go-layout-file-store-lock-index-and-ticket-c.md) (foundation), [DEV-0009](../../done/DEV-0009/DEV-0009-ticket-ticket-content-and-roster-comments-links-docs-and-handles.md) (content and team), [DEV-0010](../../done/DEV-0010/DEV-0010-ticket-sprints-plan-start-scope-changes-and-complete.md) (sprints) and [DEV-0011](../../done/DEV-0011/DEV-0011-ticket-health-and-import-doctor-reindex-renumber-and-the-tracker-im.md) (health and import). This ticket closes when all four are done.
