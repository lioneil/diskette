---
title: Import from GitHub Issues, Jira or CSV
type: epic
priority: Medium
reporter: lioneil
labels: [cli]
created: 2026-12-26T11:35:44+08:00
updated: 2026-12-26T11:35:44+08:00
---

### Goal

**As a team that moves to Diskette**, _I want to bring my issues from GitHub, Jira or a CSV file_, **so that** _I start with my own backlog and its history in place_.

### Need / Pain / Gain

`diskette import` reads one source, the older tracker's folder layout. Anyone else starts with an empty board or files their tickets again by hand.

### Business Value

Trying Diskette on a real backlog takes minutes, which is when people decide whether to keep a tracker.

### Work order

Three sources are too large for one ticket, so this epic is split when it is scheduled:

1. The shared part and CSV: how source fields map to ticket fields, a dry run that lists what would be made, and a second run that adds nothing twice. Any tracker that exports CSV is covered from here on, Jira among them.
2. GitHub Issues: titles, text, labels, assignees, comments, open and closed state, and images.
3. Jira: issue types, priorities, sprints, epics and links, from its export or its API.

### Done when

- Each source above imports a real project of at least 100 issues, with nothing lost without a line in the report that says so.
- An imported ticket keeps the address and number of its source.
- A second run adds only what is new.

### Out of Scope

- Keeping the two trackers in step after the import.
- Export to other trackers.
