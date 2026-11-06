---
title: Show the epic, sprint and code as breadcrumbs in the drawer header
type: feature
priority: Medium
reporter: lioneil
created: 2026-11-02T00:55:19+08:00
updated: 2026-11-04T16:13:38+08:00
points: 5
links: {blocks: [DEV-0063]}
sprint: SPRINT-0004
rank: 20480
---

Show the ticket's place in the drawer header as breadcrumbs, Epic › Sprint › Code, where the Epic and Sprint crumbs each open a menu to go there or move the ticket, and remove the Sprint and Parent chips from the drawer's fields (`.drawer-body > .dk-fields`).

### Need / Pain / Gain

The header shows only the code (`.dk-dcode` in `ItemDetail.vue`). The epic and sprint a ticket belongs to are chips among the fields, shown only once set (`OPTIONAL` in `useTicketFields.js`), so their place moves from ticket to ticket and a ticket with neither gives no hint that they exist. Breadcrumbs give both a fixed place at the top, read as where the ticket belongs, and lead to the epic and the sprint in one click.

### Business Value

Every ticket shows the larger work and the sprint it belongs to in the same place, and moving a ticket between sprints or epics is one menu away.

### User Story

As someone working a ticket in the drawer, I want to see its epic and sprint at the top as breadcrumbs, so that I know where it belongs, can go there in a click, and can move it from the same place.

### Acceptance Criteria

1. [ ] The header reads `DEV-0017 › SPRINT-0002 › DEV-0059` after the type glyph: the epic's code, the sprint's code and the ticket's code, with the epic's title and the sprint's name as each crumb's tooltip. The code crumb keeps the copy button.
2. [ ] A ticket with no epic shows "No epic" in that crumb, and one with no sprint shows "No sprint", in the dim text color, so the three crumbs are always there.
3. [ ] **When** the user clicks the Epic crumb, **then** a menu opens: "Open DEV-0017" first (opens the epic in the drawer), then every epic on the board and "No epic", with the current one chosen. Picking another saves the ticket's `parent`.
4. [ ] **When** the user clicks the Sprint crumb, **then** a menu opens: "Show SPRINT-0002 on the board" first (opens `/board?sprint[0]=SPRINT-0002`), then the planned and active sprints and "No sprint", with the current one chosen. Picking another saves the ticket's `sprint`.
5. [ ] The code crumb is the current page (`aria-current="page"`) and opens no menu.
6. [ ] The Sprint and Parent chips are gone from `.dk-fields`, and Sprint and Parent are gone from its Add menu.
7. [ ] An epic's own drawer shows "No epic" in the Epic crumb and offers no epics to move to (an epic cannot have a parent, which `diskette` already refuses).

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

`S` opens the Sprint crumb's menu and `Shift+E` opens the Epic crumb's menu, in the drawer. Both are free in the drawer scope (`useShortcutTable.js`) and not reserved by the browser. Rows in the Keyboard shortcuts modal under "In the ticket drawer": "Change the sprint" and "Change the epic", for writers only.

#### Context menu entry

N/A

#### Keyboard navigation

The crumbs are reached with Tab after the type glyph, in order Epic, Sprint, code. Enter, Space or the down arrow opens a crumb's menu; the arrows move, Enter picks, Escape closes and returns focus to the crumb. The "Open" item navigates; the others save. While closed, the arrows do not step the choice, since the first item navigates.

#### Accessibility

The crumbs are a `<nav aria-label="Ticket location">` with an ordered list; the separators are `aria-hidden`. Each menu crumb is named "Epic: DEV-0017, Sprint data model" and "Sprint: SPRINT-0002, Planning on the board", with `aria-haspopup="menu"`. Changes are announced through the toast's live region. Dim "No epic" and "No sprint" use `--text-dim`, which passes 4.5:1 in both themes. No new motion.

#### Components and styling

New: a `TicketBreadcrumbs.vue` component in `web/src/components/ticket/`, using `DropMenu.vue` for the two menus and the `menus.parent` and `menus.sprint` items from `useTicketFields.js` (its `#open` first item already opens the parent). Reuses `CopyButton.vue` on the code crumb. The drawer layout mockup under DEV-0060's `progress/mockup/` covers this ticket.

#### Responsive layout

At 1440 px the crumbs show in full. At 390 px each crumb shows its code only and truncates with an ellipsis before the header's buttons are squeezed; the menus stay inside the window. No sideways page scroll.

#### Read-only board

A viewer without write access sees the crumbs as links: the Epic crumb opens the epic and the Sprint crumb opens the board filtered to the sprint, with no menus. The server refuses a `sprint` or `parent` change from them, as today.

#### Empty, loading and error states

While the ticket loads, the header shows the code alone. "No epic" and "No sprint" as above. Toasts are those of today: "DEV-0059 added to SPRINT-0003", "DEV-0059 taken out of its sprint", "DEV-0059 parent set to DEV-0017", "DEV-0059 has no parent", and the server's error on failure.

#### Live updates

A sprint or epic changed from the CLI, an agent or another browser updates the crumbs on the next live update. A conflicting save shows the conflict notice the fields use today.

#### CLI, MCP and API parity

Unchanged

#### Documentation

N/A

### Out of Scope

- A page per sprint (DEV-0052) and an Epics page (DEV-0054); when they ship, the "Show on the board" and "Open" items can point at them.
- Creating a sprint or an epic from the menu.

### Additional Information

- Requested on 2026-11-02. Decided with the user: the crumbs open menus to go there or move the ticket, and the Sprint crumb links to the board filtered to the sprint until DEV-0052 gives each sprint a page.
- Related: DEV-0060 (type glyph menu), DEV-0063 (fields in a fixed order, which assumes Sprint and Parent have left the fields), DEV-0052, DEV-0054.
