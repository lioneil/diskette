---
title: Keep epics out of sprints and out of the Planning page's rows
type: feature
priority: Medium
reporter: lioneil
labels: [web, cli]
points: 3
parent: DEV-0017
sprint: SPRINT-0005
created: 2026-11-08T23:52:04+08:00
updated: 2026-11-15T16:29:21+08:00
rank: 18434
---

An epic never joins a sprint, and the Planning page lists no epic among its rows. Every way of putting a ticket in a sprint refuses an epic, so a sprint holds only the work it can finish, and the epic's size stays the sum of its tickets. Decided by the user on 2026-11-08.

### Need / Pain / Gain

Nothing stops an epic from joining a sprint today: `AddToSprint` and `joinable` in `internal/domain/sprints.go` check only the sprint's state, and `diskette new --sprint` and `diskette edit --sprint` take any type. An epic spans several sprints, so in a sprint it is never finished at the close, and points on it count its tickets' work twice. The Planning page shows epics as plain rows: DEV-0017, DEV-0069 and DEV-0094 are rows in the Backlog among the tickets they group.

### Business Value

A sprint's commitment and its burndown count only tickets that can be finished in it, and the Backlog lists only work that can be planned.

### User Story

As someone planning a sprint, I want epics kept out of sprints and out of the Planning rows, so that a sprint holds only work it can finish.

### Acceptance Criteria

1. [ ] `diskette sprint add SPRINT-0004 DEV-0094` refuses with "DEV-0094 is an epic" and the hint "put its tickets in the sprint instead"; the other codes in the same command are added.
2. [ ] `diskette new --type epic --sprint ...`, `diskette edit DEV-0094 --sprint ...`, the MCP `ticket_create`, `ticket_update` and sprint tools, and `POST` and `PATCH /api/v1/tickets` refuse the same way.
3. [ ] Changing the type of a ticket in a sprint to epic is refused with "DEV-0042 is in SPRINT-0004" and the hint "take it out of the sprint first".
4. [ ] The Planning page's sprint groups and Backlog list no epic, and their totals and match counts leave epics out.
5. [ ] `diskette check` reports an epic found in a sprint file or with a `sprint` field, and `diskette doctor --fix` takes it out.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

Unchanged: epics have no Planning row, so no row menu offers them.

#### Keyboard navigation

Unchanged: the Planning rows' Tab and arrow order skips nothing, since the epic rows are gone.

#### Accessibility

Unchanged.

#### Components and styling

No component change: the Planning page's row lists filter out `type: epic`.

#### Responsive layout

Unchanged.

#### Read-only board

Unchanged: a viewer sees the same rows as a writer.

#### Empty, loading and error states

A refused drag or menu move of an epic cannot happen on the page, since no epic row shows. The CLI, MCP and API refusals are in criteria 1 to 3.

#### Live updates

A ticket whose type changes to epic from the CLI, an agent or another browser leaves the Planning rows without a reload; the type change is refused while the ticket is in a sprint.

#### CLI, MCP and API parity

All through the domain: `AddToSprint`, `Create`, the ticket edit and the type change refuse an epic, so the CLI, MCP and `/api/v1` give the same message.

#### Bulk operations

`diskette sprint add` with several codes adds the tickets and reports each refused epic, as it reports other refusals.

#### Documentation

The `diskette sprint add` and `--sprint` help text say an epic cannot join a sprint.

### Out of Scope

- Where the Planning page shows epics instead: DEV-0146.
- Points on epics.

### Additional Information

- No epic is in a sprint today (`diskette list type=epic`: DEV-0001, DEV-0017, DEV-0069, DEV-0094, none with a sprint).
