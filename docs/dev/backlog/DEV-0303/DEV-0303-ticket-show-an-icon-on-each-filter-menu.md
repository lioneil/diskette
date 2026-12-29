---
title: Show an icon on each filter menu
type: feature
priority: Low
reporter: lioneil
points: 2
created: 2026-12-29T22:39:03+08:00
updated: 2026-12-29T22:39:03+08:00
---

### Goal

**As a board user**, _I want an icon beside the name of each filter menu_, **so that** _I can find the filter I need at a glance_.

### Need / Pain / Gain

The filter buttons Type, Priority, Assignee, Label, Due and Epic are plain words in a row, each with the same chevron, so I have to read them one by one. The board already has icons for most of these fields, in its menus and on its cards, and the filters do not use them.

### Business Value

Filters are quicker to find, and a field has the same icon wherever it appears.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Unchanged

#### Accessibility

The icons are decorative and hidden from screen readers, so each button keeps its accessible name. The icon has the color of the button's text, in its normal, hover, open, active and disabled states and in every theme.

#### Components and styling

`FilterPopover.vue` draws the icon before the menu's name. It gets the icon from the menu objects that `buildMenus` in `useFilterMenus.js` and `useEpicFilter.js` return. The icon follows what the board already uses for each field:

| Menu | Icon | Where the board uses it today |
|---|---|---|
| Type | new, proposed: Lucide `shapes` | none, each type has its own icon in `TypeGlyph.vue` |
| Priority | `IconSignal` | Priority in `useTicketContextMenu.js` |
| Assignee | `IconUser` | Assignee in `useTicketContextMenu.js` |
| Label | `IconTag` | exists, not used yet |
| Due | `IconCalendar` | `DueDate.vue` |
| Epic | `IconZap` | the epic type in `TypeGlyph.vue` |
| Sprint | `IconPersonRunning` | `SprintProgress.vue` |
| Column | `IconColumns3` | the column entry of `BoardSelectionBar.vue` |

Sprint and Column are outside the screenshot. The Tickets page shows both beside these menus, and the Planning page shows Column, so they get an icon too and no button in a row is left without one.

#### Responsive layout

At 1440 px and at 390 px the filter row still fits as it does today, and the page does not scroll sideways with the wider buttons.

#### Read-only board

Unchanged

#### Empty, loading and error states

Unchanged

#### Live updates

Unchanged

#### CLI, MCP and API parity

N/A, this is how the browser draws the menus.

#### Bulk operations

N/A

#### Documentation

N/A

### Out of Scope

- Icons on the options inside a menu.
- Icons on the Sort control, the table's column headings and the fields of the New ticket dialog.

### Additional information

- Source: a request by the user on 2026-12-29, with a screenshot of the filter buttons Type, Priority, Assignee, Label, Due and Epic.
- Design: none yet. A mockup is approved before the work starts, or the user waives it.
- Related: none
- Open questions: the icon for Type, since the board has none for the field itself.
