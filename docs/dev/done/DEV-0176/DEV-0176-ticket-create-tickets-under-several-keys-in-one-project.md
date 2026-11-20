---
title: Create tickets under several keys in one project
type: feature
priority: High
reporter: lioneil
labels: [cli, web]
points: 8
sprint: SPRINT-0005
created: 2026-11-20T13:26:05+08:00
updated: 2026-11-20T15:49:39+08:00
rank: 18401
links: {relates: [DEV-0157]}
resolved: 2026-11-20T15:49:39+08:00
---

### Goal

**As someone keeping several areas, or tickets from another tracker, in one project**, _I want to create tickets under more than one key, such as DEV-1234 and ABC-5678_, **so that** _each keeps its own codes on one board and one sprint plan_.

### Need / Pain / Gain

A project has one key: `project.key` in `.diskette/config.yml`, checked by `keyPattern` in `internal/config/config.go`. `mint` in `internal/domain/create.go` builds every new code from that key and the one `.diskette/sequence` counter, so `diskette new`, the MCP `ticket_create` tool, `POST /api/v1/tickets` and the board's New ticket modal (`NewTicketModal.vue`) can only create codes with it.

Tickets with another key are read already. `CodePattern` in `internal/store/ticket.go` accepts any key, and in a scratch project with the key DEV, a hand-written ABC-5678 ticket was listed, shown, linked and moved, and `diskette check` printed `no problems`. Nothing can create one, though: `Run` in `internal/importer/importer.go` refuses a tracker whose codes use another key, and `sequence` and `highest` in `internal/health/health.go` count only the project key's codes. `diskette renumber` turns a foreign code into the project key's next one, and lists the other files that still name the old code for a hand edit.

### Business Value

One project holds several products or areas, or tickets brought from another tracker with their codes, on one board with one sprint plan, without a second project or a renumber.

### Feature checklist

#### Settings entry

Proposed: `.diskette/config.yml` lists the project's keys, with one of them the default that `diskette new` uses when no key is given. The Settings modal shows the keys and the default; whether they can be edited there is settled at design.

#### Keyboard shortcut

None new: C opens the New ticket modal as today, and its key field is reached by Tab.

#### Context menu entry

N/A: a key is picked when a ticket is created, and creating has no context menu. Moving a ticket to another key is out of scope.

#### Keyboard navigation

The New ticket modal gains a Key dropdown, shown only when the project has more than one key; its place in the Tab order follows its row in the approved mockup. Up and Down change its value without opening it, like a native select; Alt+Down, Enter or Space open it; Escape closes the menu and keeps focus on the field.

#### Accessibility

The Key dropdown is labelled "Key" and announces its value as a select does. The created ticket's toast names its code, as today. Focus rings and contrast use the board's tokens in both themes; no motion is added.

#### Components and styling

Reuses `SelectField`, which the New ticket modal already uses for Type, Priority, Lane, Assignee, Sprint and Epic through its `rows` list in `NewTicketModal.vue`; the Key field joins that list, and no new component is expected. A mockup of the modal with the Key field, at 1440 px and 390 px in both themes, is approved before the UI is built.

#### Responsive layout

At 1440 px the Key field takes the row the mockup gives it among the modal's paired fields. At 390 px the modal's fields stack as today, with no sideways page scroll.

#### Read-only board

A viewer without write access (`can_write` false) cannot open the New ticket modal, as today, and the server refuses a create.

#### Empty, loading and error states

A key that is not one of the project's keys is refused by every create path, with a message and a hint naming the config key to add it to. With one key, the modal shows no Key field and nothing changes. The create toast is unchanged.

#### Live updates

A ticket created under any key from the CLI, an agent or another browser appears on the board and the Planning page without a reload, as today.

#### CLI, MCP and API parity

Proposed: a `--key` flag on `diskette new`, a `key` field on the MCP `ticket_create` tool and on `POST /api/v1/tickets`, all through `Create` in `internal/domain/create.go`. `diskette import` accepts a tracker whose codes use any of the project's keys, and `diskette check` checks the counter of every key.

#### Bulk operations

N/A: a key is picked once, when a ticket is created. Changing the key of several tickets is out of scope.

#### Documentation

The `diskette new` and `diskette init` help, the MCP `ticket_create` description and field text, and the README's config section.

### Out of Scope

- Moving an existing ticket to another key, from the board or with `diskette renumber`.
- Columns, workflows or boards per key.
- Sprint codes, which keep the SPRINT- prefix.

### Additional information

- Source: the user's question on 2026-11-20, "Do we support multiple code in a single project? E.g. DEV-1234, ABC-5678", and the scratch run that answered it.
- Design: a mockup of the New ticket modal with the Key field, approved before the UI is built.
- Related: DEV-0157 (several projects from one machine, each with its own key).
- Open questions:
  - What a second key is for: an area of the product, a ticket type, or tickets imported from another tracker. The answer decides whether the key is picked per ticket or follows the type.
  - One counter per key (ABC-0001 and DEV-0001 both exist) or one shared counter (DEV-0176, then ABC-0177).
  - Whether the board, `diskette list` and the Planning page filter by key.
  - Whether `renumber` later gains a way to move a ticket to another key.
