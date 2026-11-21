---
title: Choose the drawer's fields layout in Settings, with a side pane
type: feature
priority: Medium
reporter: lioneil
points: 5
sprint: SPRINT-0004
created: 2026-11-11T11:50:30+08:00
updated: 2026-11-11T20:10:20+08:00
resolved: 2026-11-11T20:10:20+08:00
rank: 147456
---

Add a Fields choice to the Settings modal, "Wrapped in the description" (the default, DEV-0152) or "In a side pane", where the pane is a full-height column on the right of the drawer body that holds the ticket's fields. From option C of DEV-0063's placement mockup, approved on 2026-11-11.

### Need / Pain / Gain

The wrapped card suits reading, and it scrolls away with the description. Someone who works through a long ticket wants the fields in one fixed place for the whole ticket instead, and the description narrower in exchange.

### Business Value

Each person picks the drawer layout that suits how they read and edit tickets, remembered in their browser.

### User Story

As someone who keeps the drawer wide, I want to choose whether the fields wrap in the description or sit in a side pane, so that the drawer suits how I read and edit tickets.

### Acceptance Criteria

1. [x] The Settings modal has a "Ticket drawer" section after Board, with a Fields radio group: "Wrapped in the description" (the default) and "In a side pane". The choice applies at once and is remembered in this browser under `diskette.drawer.fields`.
2. [x] With "In a side pane" and the drawer 680 px or wider, the drawer body has two columns. The title, description, Links, Documents and Comments are on the left. On the right is a 248 px pane the full height of the body, with the `--surface-2` fill and a 1 px `--border` on its left, holding the fields and the dates as rows with no card border. The fields stay in view while the body scrolls.
3. [x] With "In a side pane" and the drawer narrower than 680 px, or on a phone, the card runs across under the title, as in the wrapped layout's narrow form.
4. [x] While the description is being edited in the pane layout, the pane stays, and the editor takes the left column's width.
5. [x] Menus and popovers open from the pane's chips as they do from the card's, and an open popover follows its chip as the body scrolls.

### Feature checklist

#### Settings entry

A "Ticket drawer" section in the Settings modal, after Board, with a Fields radio group: "Wrapped in the description" (the default) and "In a side pane". Kept in this browser's storage under `diskette.drawer.fields`, added to `PREFERENCES` in `preferences.js`.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

The Fields radio group moves with the arrow keys, as the Done column group does. In the drawer, the pane comes first in the DOM, so Tab reaches the fields before the description, as in the other layouts.

#### Accessibility

The radio group is labelled "Fields". The pane is a group named "Ticket fields". The pane's fill and border are told apart from the body in both themes, and the text on the fill passes 4.5:1. No new motion.

#### Components and styling

`PageBody` gains `placement: 'pane'`: a two-column body whose aside is the full-height pane. Reuses `SettingsSection`, `RadioGroup` and `RadioOption` in `SettingsModal.vue`. The mockup is DEV-0063's `progress/mockup-card-placement/`, option C.

#### Responsive layout

From 680 px the pane; below 680 px the card under the title, two pairs per row from 460 px and one at 390 px. No sideways page scroll.

#### Read-only board

The same layout, from the viewer's own setting, with the values as plain text.

#### Empty, loading and error states

Unchanged. The setting has no error state: a stored value it does not know falls back to the default.

#### Live updates

The setting is kept per browser. Another tab picks it up when it next loads.

#### CLI, MCP and API parity

N/A: a viewing preference in the browser only.

#### Bulk operations

N/A: the layout shows one ticket.

#### Documentation

The section's text in the Settings modal.

### Out of Scope

- A third layout.
- A project-wide default in `.diskette/config.yml`.

### Additional Information

- Design: DEV-0063's `progress/mockup-card-placement/index.html`, option C, approved with the user on 2026-11-11.
- Related: DEV-0152 blocks this ticket, since the pane is a third `placement` of the `PageBody` it changes. DEV-0063 built the card.
- Open questions: none.
