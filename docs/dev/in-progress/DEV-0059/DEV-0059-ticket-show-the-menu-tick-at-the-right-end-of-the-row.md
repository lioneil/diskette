---
title: Show the menu tick at the right end of the row
type: feature
priority: Medium
reporter: lioneil
points: 2
sprint: SPRINT-0002
created: 2026-11-01T23:49:06+08:00
updated: 2026-11-02T00:06:51+08:00
links: {relates: [DEV-0058]}
---

In a dropdown menu, show the tick for the chosen item at the right end of its row, and keep the row's leading glyph (avatar, type glyph, priority mark, status dot or icon) in place. Today the tick replaces that glyph, so the chosen row loses the very mark that identifies it.

### Need / Pain / Gain

`DropMenu.vue` draws one leading slot per row, and once an item is chosen the tick takes that slot: the chosen assignee loses their avatar, the chosen type its glyph and the chosen priority its mark. The row that matters most is the one that reads worst, and the menu shifts its look as the choice moves. A tick at the right end, as macOS and most design systems draw it, keeps every row's glyph and marks the choice in a column of its own.

### Business Value

Menus read the same whichever item is chosen, so picking an assignee, type, priority or column is quicker and less error-prone.

### User Story

As someone changing a ticket's field from a menu, I want the chosen row to keep its avatar or icon and show a tick at its right end, so that I can see both what each option is and which one is chosen.

### Acceptance Criteria

1. [ ] **Given** a menu row with a leading glyph is chosen, **then** the glyph stays in the leading slot and a tick shows at the right end of the row, after the label.
2. [ ] **Given** a row is not chosen, **then** its right end is empty, and the labels of chosen and unchosen rows line up.
3. [ ] **Given** a menu whose rows have no glyph (the sort menu, the link kinds), **then** the empty leading slot is dropped and the tick shows at the right end as in criterion 1.
4. [ ] A row with a shortcut hint (`.sc`) shows the hint before the tick.
5. [ ] Action menus (`role="menuitem"`, no choice) are unchanged.
6. [ ] The avatar override in `DropMenu.vue` that swapped the avatar for the tick (`.dk-lead`) is removed, since the avatar no longer gives way.
7. [ ] Every checkbox and radio menu on the board follows the rule: the drawer's field menus, the New ticket modal, the board filters, the sort menu and the Add link kinds.

### Feature checklist

#### Settings entry

N/A: the tick's place is the menu's look, with nothing to configure.

#### Keyboard shortcut

N/A: no new action.

#### Context menu entry

N/A: no new action. The card context menu (DEV-0037), when it lists choices, uses `DropMenu.vue` and so the same layout.

#### Keyboard navigation

Unchanged: arrow keys move through the rows, Enter and Space pick, Escape closes, and a radio trigger still steps its choice with the arrows while closed. Focus stays where it goes today.

#### Accessibility

`aria-checked` on the row stays the source of truth for screen readers; the tick is `aria-hidden`. The tick keeps `--accent`, which passes 3:1 against the menu panel and `--hover` in both themes. Nothing new animates.

#### Components and styling

Changes `DropMenu.vue`: the lead slot holds only the glyph, and a trailing `<span class="tick">` holds `IconCheck` when the row is chosen. Reuses Gesso's `.mi`, `.lbl` and `.sc` classes. Mockup under this ticket's `progress/mockup/`, approved by the user before the Vue work starts: the assignee, type, priority, column and sort menus with one row chosen, in both themes.

#### Responsive layout

At 1440 px and at 390 px the menu grows by the tick's column at most, stays inside the window as it does today, and causes no sideways page scroll.

#### Read-only board

A viewer without write access sees no field menus, as today, and the board filter and sort menus they do see follow the new layout.

#### Empty, loading and error states

N/A: the menus have no new states, and the toasts after a pick are unchanged.

#### Live updates

A choice changed from the CLI, an agent or another browser moves the tick to the new row when the menu next renders, as today.

#### CLI, MCP and API parity

Browser only: a menu layout.

#### Documentation

N/A: no `--help`, README or wiki text describes the tick.

### Out of Scope

- Changing which menus are checkbox or radio menus.
- The priority icons themselves (DEV-0058).

### Additional Information

- Requested on 2026-11-01.
- Related: DEV-0058 (priority icons, which this keeps visible on the chosen row).
