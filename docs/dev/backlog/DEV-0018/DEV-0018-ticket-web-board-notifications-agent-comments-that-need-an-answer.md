---
title: 'Web board notifications: agent comments that need an answer, and moved cards'
type: feature
priority: Medium
created: 2026-10-28T20:19:01+08:00
updated: 2026-10-28T20:19:21+08:00
---

Child of [DEV-0001](../../in-progress/DEV-0001/DEV-0001-ticket-diskette-standalone-file-based-issue-tracker-with-sprints-mc.md), built on the board from [DEV-0004](../../in-progress/DEV-0004/DEV-0004-ticket-web-board-kanban-backlog-sprint-planning-burndown-and-browse.md). Add a notifications bell to the board's app bar: a red dot while anything is unread, and a popover that lists what other people and agents did, newest first. The design is in DEV-0004's mockup (`progress/mockup/`, the bell next to Settings).

### Need / Pain / Gain

Agents comment on tickets, often to ask the person who owns the work a question, and move cards as they finish work. Today the only way to notice is to watch the board or read `git log`, so a question from an agent can wait for hours.

### Business Value

Questions from agents get answered while the agent is still working, and the person sees what changed on the board since they last looked without scanning every column.

### User Story

As the person a project's agents work for, I want the board to collect agent comments and moved cards in one place and flag the comments that need my answer, so that I can reply before the agent stalls and catch up on moves at a glance.

### Acceptance Criteria

1. [ ] **Given** an agent adds a comment to a ticket, **when** the board is open, **then** the bell shows a red dot and the popover lists the comment with the agent, the ticket code and the start of the text, marked as needing an answer.
2. [ ] **Given** someone other than `whoami`, or an agent, moves a ticket, **when** the popover opens, **then** it lists the move with the ticket code, title, and the column it left and entered; the person's own moves are not listed.
3. [ ] Choosing a notification opens that ticket, scrolls to and highlights the comment or the card, and marks the notification read; "Mark all as read" clears the dot.
4. [ ] Read state survives a reload and a server restart, and is kept per person, not per browser tab.
5. [ ] The Settings modal has a switch for agent comments and one for moved cards, and turning one off removes those notifications from the bell.
6. [ ] With nothing unread the bell has no dot, and an empty popover says what will show up there.

### Out of Scope

- Desktop or system notifications, email, and sounds.
- Notifications for edits other than comments and moves (fields, bodies, documents).
- Mentions with `@handle` parsing.

### Additional Information

- Design: DEV-0004's mockup, `docs/dev/in-progress/DEV-0004/progress/mockup/index.html` (local only, the `progress/` folder is not in git).
- Related: DEV-0004 (the board, its SSE live updates), DEV-0016 (comments in the browser), DEV-0003 (agent identity through MCP).
- Open questions: where read state is kept (a local file under `.diskette/`, ignored by git, is the likely answer); how an agent comment is told apart from a person's (the team member's `kind: agent` is the likely answer); whether "needs an answer" is every agent comment or only ones the agent marks as a question.
