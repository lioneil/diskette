---
title: Show every field in the drawer in a fixed order, assignee first
type: feature
priority: Medium
reporter: lioneil
created: 2026-11-02T00:55:19+08:00
updated: 2026-11-12T12:11:43+08:00
points: 8
sprint: SPRINT-0004
rank: 20387
resolved: 2026-11-12T12:11:43+08:00
---

Show every field left in the drawer's fields (`.ticket-meta-fields` in `TicketMeta.vue`) in one fixed order, Assignee first, whether set or empty, and remove the Add menu, so each field has the same place on every ticket.

### Need / Pain / Gain

Four fields always show and the rest appear once set (`OPTIONAL` in `useTicketFields.js`), so a field's place changes from ticket to ticket and when a value is set or cleared, and the Add menu hides the empty ones. With Type, Status, Sprint and Parent moved to the header (DEV-0060, DEV-0061, DEV-0062), five fields remain: few enough to show all of them, always in the same order.

### Business Value

The eye and the Tab key find each field in the same place on every ticket, and setting a field no longer needs the Add menu.

### User Story

As someone working tickets in the drawer, I want every field in the same place on every ticket, so that I can read and change them without searching.

### Acceptance Criteria

1. [x] The fields show in this order on every ticket: Type, Status, Priority, Assignee, Points, Due date, Labels.
2. [x] An empty field shows its slot with a dim placeholder: "Unassigned", "No priority", "No points", "No due date", "No labels". An empty Points and an empty Labels show no glyph, and an empty Priority shows no priority mark.
3. [x] Setting or clearing a field changes its value in place; no field appears, disappears or moves. Points can be cleared from the drawer, the CLI, MCP and the API.
4. [x] The Add menu ("Add a field") is removed, with the code that only it used (`lateItems`, `pickLate`, `ADD_LABEL`, `ADD_ICON` and the `late` menu in `useTicketFields.js` and `TicketMeta.vue`).
5. [x] Points, Due date and Labels open their popovers from their chips whether set or empty, as they do today once set.
6. [x] `A`, `P` and `L` open the Assignee, Priority and Labels fields as today.
7. [x] The fields and the stamps (who opened the ticket, when it last changed) show as label and value rows. When the drawer is 680 px or wider, they are in a 248 px side pane the full height of the drawer body, which stays in view while the body scrolls. Narrower, or on a phone, they are a full width card under the title, with two label and value pairs per row from 460 px and one below that or on a phone. Links, Documents and Comments stay full width below the description.
8. [x] The description no longer wraps round the fields, and the Settings modal has no "Ticket drawer" Fields choice: the side pane is the only wide layout. The code only those used is removed.
9. [x] The Status dropdown is in the fields, in the side pane or the card, and no longer in the drawer header. `M` opens its menu there, and a viewer without write access sees the status as plain text in its row.

### Feature checklist

#### Settings entry

None. The "Ticket drawer" section and its Fields choice are removed from the Settings modal, with the `diskette.drawer.fields` key.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Tab moves through the fields in the order above, from the title, before the description, whether the fields are in the side pane or under the title. The drawer header holds the breadcrumbs, the spec button, the menu and the close button; Status is reached in the fields, and `M` opens its menu there, scrolled into view. Each field keeps its keys: Enter, Space or the down arrow opens its menu or popover, Escape closes and returns focus to the chip, and the arrows step a closed menu as today.

#### Accessibility

Each chip keeps its accessible name ("Assignee: lioneil", "Points: 3"), with no key in it. The `title` of each dropdown ends with its shortcut in parentheses: "Assignee: lioneil (A)", "Priority: High (P)", "Labels: ui, drawer (L)", "Status: Review (M)", and `aria-keyshortcuts` carries `A`, `P`, `L` and `M`. Type, Points and Due date have no shortcut, so their titles have no key. The card and the pane are a group named "Ticket fields", and each row has a visible label (a `dt`) beside its chip. The placeholders and labels use `--text-dim`, which passes 4.5:1 in both themes. No new motion.

#### Components and styling

Changes `TicketMeta.vue` and `useTicketFields.js`; reuses `FieldChip.vue` (`.field-chip`). The drawer layout mockup under DEV-0060's `progress/mockup/` covers this ticket and was approved on 2026-11-10. The side card mockup under this ticket's `progress/mockup-side-card/` was approved on 2026-11-11. New: `PageBody` (containers: main content with an `#aside` slot beside or above it), `DescriptionItem` (containers: one term and its details), `TicketStamps` (ticket: who opened it and when), `TicketMetaList` (ticket: the card's list of rows, shared by the fields and the stamps), `useTicketBodyLayout` (the layout from the drawer's width). `DescriptionList` gains `size` and `align`, and `FieldChip` gains `flush` (its content starts at the row's edge) and `block` (it fills its cell). The card is a `Sheet` with a border and `--radius-sm` corners. `PageBody` keeps two placements, `top` and `pane`; its `wrap` placement, `useFieldsLayout` and the three pair row of `TicketMetaList` are removed. The side pane is option C of `progress/mockup-card-placement/`. `TicketStatus` moves from the drawer header into the fields as their Status row, a flush, full width chip like the others.

#### Responsive layout

With the drawer at 680 px or wider, the fields are in the side pane. At the 480 px default they are a card under the title with two pairs per row, and at 390 px a card under the title with one pair per row. No sideways page scroll.

#### Read-only board

A viewer without write access sees the same pane or card, rows and placeholders, with the values, the status among them, as plain text.

#### Empty, loading and error states

While the ticket loads, the skeleton shows as today. Placeholders as in criterion 2. Toasts are those of today's field changes.

#### Live updates

A field changed from the CLI, an agent or another browser updates in place on the next live update. A conflicting save shows the conflict notice of today.

#### CLI, MCP and API parity

Clearing points: `diskette edit CODE --points ""`, `"points": null` in `PATCH /api/v1/tickets/{code}`, and `clear_points: true` in the MCP `ticket_update` tool. The order and placeholders are browser only.

#### Bulk operations

N/A: the fields edit the one open ticket; the Planning page edits a selection.

#### Documentation

The `diskette edit --help` text for `--points`: "story points, or empty to clear".

### Out of Scope

- New fields.
- The look of the chips (DEV-0064).

### Additional Information

- Reopened again on 2026-11-12, decided with the user: the Status dropdown moves from the header into the fields, and the order becomes Type, Status, Priority, Assignee, Points, Due date, Labels. About 2 points of rework.
- Reopened on 2026-11-12, decided with the user: the wrapped card (DEV-0152) and the Settings choice (DEV-0153) are removed, and the side pane is the only wide layout. The description's focus ring goes back to the accent outline it had before the wrap. About 3 points of rework, kept within the ticket's 8.
- The card, beside the description in a wide drawer, was added on 2026-11-11, decided with the user from the side card mockup; points 5 to 8.
- Clearing points was added on 2026-11-10, when the browser check found no way back to "No points" in any layer; decided with the user.
- Requested on 2026-11-02. Decided with the user: every field always shows, and the Add menu goes.
- Blocked by DEV-0061, which takes Sprint and Parent out of the fields. Related: DEV-0060, DEV-0062, DEV-0064.
