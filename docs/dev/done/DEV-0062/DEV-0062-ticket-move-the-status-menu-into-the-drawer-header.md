---
title: Move the status menu into the drawer header
type: feature
priority: Medium
reporter: lioneil
created: 2026-11-02T00:55:19+08:00
updated: 2026-11-10T10:37:29+08:00
points: 2
links: {relates: [DEV-0063]}
sprint: SPRINT-0004
rank: 20284
resolved: 2026-11-10T10:37:29+08:00
---

Move the status (column) menu from the drawer's fields (`.ticket-meta-fields` in `TicketMeta.vue`) into the drawer header, before the "Read the spec" button.

### Need / Pain / Gain

The status is the field changed most while working a ticket, yet it is the third chip in the fields (`TicketMeta.vue`), and its place shifts with the chips before it. In the header it has a fixed place next to the ticket's actions, the way issue trackers show the status beside the ticket's title bar.

### Business Value

Moving a ticket through its columns from the drawer is quicker, and the status reads at a glance from the header.

### User Story

As someone working a ticket in the drawer, I want its status in the header next to its actions, so that I can see and change it without looking through the fields.

### Acceptance Criteria

1. [ ] The drawer header shows the status (its status dot and column title, for example "In progress") as a menu button, placed before the "Read the spec" button, or before the more actions button when the ticket has no spec.
2. [ ] Clicking it opens the column menu the Column chip opens today, and picking a column moves the ticket and updates the button.
3. [ ] The Column chip is gone from `.ticket-meta-fields`.
4. [ ] `M` ("Move to another column") opens the menu in its new place.
5. [ ] **Given** a viewer without write access, **then** the status shows as plain text with its dot, and no menu opens.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

`M` keeps opening it; its row in the Keyboard shortcuts modal is unchanged.

#### Context menu entry

N/A

#### Keyboard navigation

The status button is in the header's Tab order after the code and its copy button (after the breadcrumbs once DEV-0061 adds them) and before "Read the spec". Enter, Space or the down arrow opens the menu; the arrows move, Enter picks, Escape closes and returns focus to the button. While closed, the arrows step the column without opening the menu, as the Column chip does today.

#### Accessibility

Accessible name "Status: In progress", tooltip "Status: In progress (M)", `aria-keyshortcuts="M"`, `aria-haspopup="menu"` and `aria-expanded`; the dot is `aria-hidden`. The move is announced through the toast's live region. Contrast of the label uses `--text` in both themes. No new motion.

#### Components and styling

New `TicketStatus.vue` in `web/src/components/ticket/`, a `FieldChip.vue` with `variant="ghost"` and the column items of `laneItems` in `useFieldMenus.js`. `FieldChip.vue` takes a `shortcut` prop that adds the key to its tooltip and sets `aria-keyshortcuts`. The pick and arrow-key step logic moves from `useTicketFields.js` into a `useFieldSave.js` composable, which the header's later menus (DEV-0060, DEV-0061) reuse. The button takes today's `ghost` look until DEV-0064 restyles that variant. The drawer layout mockup under DEV-0060's `progress/mockup/` covers this ticket and was approved on 2026-11-10.

#### Responsive layout

At 1440 px the button shows the dot and the title. At 390 px it shows the dot and the title cut with an ellipsis at 12 characters, and the menu stays inside the window. No sideways page scroll.

#### Read-only board

Plain status text with its dot; the server refuses a move from a viewer without write access, as today.

#### Empty, loading and error states

While the ticket loads, the header shows no status. Toasts are the move toasts of today.

#### Live updates

A move from the CLI, an agent or another browser updates the button on the next live update. A conflicting save shows the conflict notice the fields use today.

#### CLI, MCP and API parity

Unchanged

#### Documentation

N/A

### Out of Scope

- Changing the columns or the workflow.

### Additional Information

- Requested on 2026-11-02.
- Related: DEV-0060, DEV-0061, DEV-0063, DEV-0064.
