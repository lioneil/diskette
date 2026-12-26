---
title: Record each ticket's history and show it in a History tab
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
created: 2026-10-29T23:14:38+08:00
updated: 2026-12-26T11:35:44+08:00
rank: 50176
labels: [v1]
---

Append an entry to a per-ticket activity log for every change to a ticket, and show the log as a History tab in the ticket drawer, as Jira does.

### Need / Pain / Gain

Nothing records who changed a ticket, what changed or when. The ticket file holds only `created`, `updated` and `reporter`. A move renames the ticket's folder, and git sees it only once committed, under the committer's name and folded together with whatever else went into that commit. The sprint file's `added` and `removed` log is the one who-and-when record, and it covers sprint membership only. Once the board can edit tickets (DEV-0016), changes come from the CLI, agents over MCP and the browser, and there is no way to tell them apart afterwards.

### Business Value

Anyone reading a ticket can see how it got to where it is: who moved it, who reassigned it, when its priority changed, and whether a person or an agent did it. That trail is what a team relies on in review and when a ticket goes wrong.

### User Story

As someone reading a ticket, I want a History tab listing every change made to it with who made it and when, so that I can follow how the ticket reached its current state.

### Acceptance Criteria

1. [ ] **Given** a ticket is created, edited, moved, linked or unlinked, added to or removed from a sprint, archived or given a document, **when** the change is written through the CLI, MCP or the browser, **then** one entry is appended to the ticket's log with the acting handle, the time, the kind of change, and for a field change its old and new value.
2. [ ] The log is a file in the ticket's folder, committed with the ticket, so a fresh clone shows the full history and a renumber or move keeps it.
3. [ ] **Given** a ticket file is edited by hand, **when** the next diskette command or the server's refresh sees the change, **then** one entry records the changed fields with no known author, and seeing the same file again adds nothing.
4. [ ] **Given** a ticket is open in the drawer, **when** the user opens the History tab, **then** the entries show newest first, each with the person's avatar or the agent's handle, the time and a one-line description of the change, and the tab updates live.
5. [ ] `diskette show CODE` and its `--json` include the log, and an MCP tool or the ticket resource returns it.
6. [ ] A git merge of two clones that both changed the same ticket keeps both clones' entries.

### Out of Scope

- Reverting a ticket to an earlier state from its history.
- History for sprints, the team or wiki pages (DEV-0005 has the wiki's own history from git).
- Backfilling entries for changes made before the log exists, beyond the ticket's creation.

### Additional Information

- Related: DEV-0016, DEV-0010, DEV-0003, DEV-0005
- Open questions: the log's file format and name (one file per entry, as comments are, merges more cleanly than one appended file); whether a comment counts as a history entry or stays in the Comments tab only.
