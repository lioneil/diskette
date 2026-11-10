---
title: Show every field in the drawer in a fixed order, assignee first
type: feature
priority: Medium
reporter: lioneil
created: 2026-11-02T00:55:19+08:00
updated: 2026-11-10T18:10:08+08:00
points: 5
sprint: SPRINT-0004
rank: 19121
---

Show every field left in the drawer's fields (`.ticket-meta-fields` in `TicketMeta.vue`) in one fixed order, Assignee first, whether set or empty, and remove the Add menu, so each field has the same place on every ticket.

### Need / Pain / Gain

Four fields always show and the rest appear once set (`OPTIONAL` in `useTicketFields.js`), so a field's place changes from ticket to ticket and when a value is set or cleared, and the Add menu hides the empty ones. With Type, Status, Sprint and Parent moved to the header (DEV-0060, DEV-0061, DEV-0062), five fields remain: few enough to show all of them, always in the same order.

### Business Value

The eye and the Tab key find each field in the same place on every ticket, and setting a field no longer needs the Add menu.

### User Story

As someone working tickets in the drawer, I want every field in the same place on every ticket, assignee first, so that I can read and change them without searching.

### Acceptance Criteria

1. [ ] The fields show in this order on every ticket: Assignee, Priority, Points, Due date, Labels. The Type chip stays last until DEV-0060 removes it.
2. [ ] An empty field shows its slot with a dim placeholder: "Unassigned", "No priority", "No points", "No due date", "No labels". An empty Points and an empty Labels show no glyph, and an empty Priority shows no priority mark.
3. [ ] Setting or clearing a field changes its value in place; no field appears, disappears or moves. Points can be cleared from the drawer, the CLI, MCP and the API.
4. [ ] The Add menu ("Add a field") is removed, with the code that only it used (`lateItems`, `pickLate`, `ADD_LABEL`, `ADD_ICON` and the `late` menu in `useTicketFields.js` and `TicketMeta.vue`).
5. [ ] Points, Due date and Labels open their popovers from their chips whether set or empty, as they do today once set.
6. [ ] `A`, `P` and `L` open the Assignee, Priority and Labels fields as today.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Tab moves through the five fields in the order above. Each field keeps its keys: Enter, Space or the down arrow opens its menu or popover, Escape closes and returns focus to the chip, and the arrows step a closed menu as today.

#### Accessibility

Each chip keeps its accessible name ("Assignee: lioneil", "Points: 3"), with no key in it. The `title` of each dropdown ends with its shortcut in parentheses: "Assignee: lioneil (A)", "Priority: High (P)", "Labels: ui, drawer (L)", and `aria-keyshortcuts` carries `A`, `P` and `L`. Points and Due date have no shortcut, so their titles have no key. The placeholders use `--text-dim`, which passes 4.5:1 in both themes. No new motion.

#### Components and styling

Changes `TicketMeta.vue` and `useTicketFields.js`; reuses `FieldChip.vue` (`.field-chip`). The drawer layout mockup under DEV-0060's `progress/mockup/` covers this ticket and was approved on 2026-11-10.

#### Responsive layout

At 1440 px the five fields fit on one row. At 390 px they wrap in the same order. No sideways page scroll.

#### Read-only board

A viewer without write access sees the same five fields in the same order, with the placeholders, as plain text.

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

- Clearing points was added on 2026-11-10, when the browser check found no way back to "No points" in any layer; decided with the user.
- Requested on 2026-11-02. Decided with the user: every field always shows, and the Add menu goes.
- Blocked by DEV-0061, which takes Sprint and Parent out of the fields. Related: DEV-0060, DEV-0062, DEV-0064.
