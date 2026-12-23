---
title: Show the epic, sprint and code as breadcrumbs in the drawer header
type: feature
priority: Medium
reporter: lioneil
created: 2026-11-02T00:55:19+08:00
updated: 2026-11-10T16:24:28+08:00
points: 5
links: {blocks: [DEV-0063, DEV-0060]}
sprint: SPRINT-0004
rank: 20181
resolved: 2026-11-10T16:24:28+08:00
---

Show the ticket's place in the drawer header as breadcrumbs, Epic › Sprint › Code, where the Epic and Sprint crumbs each open a menu to go there or move the ticket, and remove the Sprint and Parent chips from the drawer's fields (`.ticket-meta-fields` in `TicketMeta.vue`).

### Need / Pain / Gain

The header shows only the code (`.item-detail-code` in `ItemDetail.vue`). The epic and sprint a ticket belongs to are chips among the fields, shown only once set (`OPTIONAL` in `useTicketFields.js`), so their place moves from ticket to ticket and a ticket with neither gives no hint that they exist. Breadcrumbs give both a fixed place at the top, read as where the ticket belongs, and lead to the epic and the sprint in one click.

### Business Value

Every ticket shows the larger work and the sprint it belongs to in the same place, and moving a ticket between sprints or epics is one menu away.

### User Story

As someone working a ticket in the drawer, I want to see its epic and sprint at the top as breadcrumbs, so that I know where it belongs, can go there in a click, and can move it from the same place.

### Acceptance Criteria

1. [x] The header reads `DEV-0017 › SPRINT-0002 › DEV-0059`: the epic's code, the sprint's code and the ticket's code. Each crumb shows its item's icon before its text: the epic glyph (`TypeGlyph.vue` for type epic) on the Epic crumb, the timer icon (`IconTimer`) on the Sprint crumb, and the ticket's own type glyph on the code crumb, where it is the type menu's button (DEV-0060). The tooltips are "Epic: DEV-0017, Sprint data model (Shift+E)" and "Sprint: SPRINT-0002, Planning on the board (S)". The code crumb is in the text color and keeps the copy button.
2. [x] A ticket with no epic shows "No epic" in that crumb, and one with no sprint shows "No sprint", in the dim text color with the same icon in the dim color, so the three crumbs are always there.
3. [x] **When** the user clicks the Epic crumb, **then** a menu opens: "Open DEV-0017" first (opens the epic in the drawer), then every epic on the board and "No epic", with the current one chosen. Picking another saves the ticket's `parent`.
4. [x] **When** the user clicks the Sprint crumb, **then** a menu opens: "Show SPRINT-0002 on the board" first (opens `/board?sprint[0]=SPRINT-0002`), then the planned and active sprints and "No sprint", with the current one chosen. Picking another saves the ticket's `sprint`.
5. [x] The code crumb is the current page (`aria-current="page"`) and opens no menu.
6. [x] The Sprint and Parent chips are gone from `.ticket-meta-fields`, and Sprint and Parent are gone from its Add menu.
7. [x] The header is one line at every width. The status button (DEV-0062), Read the spec, more actions and close stay on the right, on the close button's row. The breadcrumbs take the remaining width and scroll sideways when they overflow, with no visible scrollbar and a gradient fade into the header background at an edge only while there is more to scroll that way. They start scrolled to the start.
8. [x] The crumbs use the ghost look of DEV-0064, with `--radius-control` corners.
9. [x] An epic's own drawer shows "No epic" in the Epic crumb and offers no epics to move to (an epic cannot have a parent, which `diskette` already refuses).
10. [x] `S` opens the Sprint crumb's menu and `Shift+E` the Epic crumb's, for writers, and the Keyboard shortcuts modal lists "Change the sprint" and "Change the epic" under "In the ticket drawer". Down, Enter or Space opens a crumb's menu, and the arrows never step its choice while it is closed.
11. [x] A viewer without write access sees the Epic and Sprint crumbs as links to the epic and to the board filtered to the sprint, with no menus.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

`S` opens the Sprint crumb's menu and `Shift+E` opens the Epic crumb's menu, in the drawer. Both are free in the drawer scope (`useShortcutTable.js`) and not reserved by the browser. Rows in the Keyboard shortcuts modal under "In the ticket drawer": "Change the sprint" and "Change the epic", for writers only.

#### Context menu entry

N/A

#### Keyboard navigation

The crumbs are reached with Tab in order Epic, Sprint, code; the type glyph inside the code crumb is the last stop (DEV-0060). Enter, Space or the down arrow opens a crumb's menu; the arrows move, Enter picks, Escape closes and returns focus to the crumb. The "Open" item navigates; the others save. While closed, the arrows do not step the choice, since the first item navigates.

#### Accessibility

The crumbs are a `<nav aria-label="Ticket location">` with an ordered list; the separators are `aria-hidden`. Each menu crumb is named "Epic: DEV-0017, Sprint data model" and "Sprint: SPRINT-0002, Planning on the board" (no key), with `aria-haspopup="menu"`. Their `title` ends with the shortcut in parentheses, "Epic: DEV-0017, Sprint data model (Shift+E)" and "Sprint: SPRINT-0002, Planning on the board (S)", and `aria-keyshortcuts` carries `Shift+E` and `S`. The icons are `aria-hidden`. Changes are announced through the toast's live region. Dim "No epic" and "No sprint" use `--text-dim`, which passes 4.5:1 in both themes. No new motion.

#### Components and styling

New: a `TicketBreadcrumbs.vue` molecule in `web/src/components/ticket/`, whose Epic and Sprint crumbs are ghost `FieldChip`s, with a `useTicketBreadcrumbs.js` composable that holds the two menus (moved out of `useTicketFields.js`) and their picks. New: a `SlideGroup.vue` container atom, after Vuetify's VSlideGroup, that scrolls the crumbs sideways and fades a clipped edge. Changed atoms: `List.vue` takes `direction` for a row, `TypeGlyph.vue` takes `disabled` for the dim "No epic" glyph, and `DropMenu.vue` and `FieldChip.vue` take `openOnArrow`, so Down opens the menu and the arrows do not step. Reuses `CopyButton.vue` on the code crumb, `TypeGlyph.vue`, `IconTimer` and `IconChevronRight` for the separators. A viewer's crumb links hover with the ghost background; the mockup's underline is not built. The drawer layout mockup under DEV-0060's `progress/mockup/` covers this ticket and was approved on 2026-11-10.

#### Responsive layout

The header is one line at every width (480 px default, 390 px phone, 760 px). The crumbs scroll sideways inside the space the header's buttons leave, with no visible scrollbar and a fade at a clipped edge only while there is more that way, starting at the Epic crumb. At 390 px about one crumb fits, so the ticket's own code is behind the right fade until the user scrolls. The menus stay inside the window. No sideways scroll of the page.

#### Read-only board

A viewer without write access sees the crumbs as links: the Epic crumb opens the epic and the Sprint crumb opens the board filtered to the sprint, with no menus. The server refuses a `sprint` or `parent` change from them, as today.

#### Empty, loading and error states

While the ticket loads, the header shows the code alone. "No epic" and "No sprint" as above. Toasts are those of today: "DEV-0059 added to SPRINT-0003", "DEV-0059 taken out of its sprint", "DEV-0059 parent set to DEV-0017", "DEV-0059 has no parent", and the server's error on failure.

#### Live updates

A sprint or epic changed from the CLI, an agent or another browser updates the crumbs on the next live update. A conflicting save shows the conflict notice the fields use today.

#### Bulk operations

N/A: the crumbs show one ticket's place; moving several tickets to a sprint is done on the Planning page.

#### CLI, MCP and API parity

Unchanged

#### Documentation

N/A

### Out of Scope

- A page per sprint (DEV-0052) and an Epics page (DEV-0054); when they ship, the "Show on the board" and "Open" items can point at them.
- Creating a sprint or an epic from the menu.

### Additional Information

- Requested on 2026-11-02. Decided with the user: the crumbs open menus to go there or move the ticket, and the Sprint crumb links to the board filtered to the sprint until DEV-0052 gives each sprint a page.
- DEV-0060 needs these crumbs, since the type glyph is inside the code crumb.
- Related: DEV-0060 (type glyph menu), DEV-0063 (fields in a fixed order, which assumes Sprint and Parent have left the fields), DEV-0052, DEV-0054.
