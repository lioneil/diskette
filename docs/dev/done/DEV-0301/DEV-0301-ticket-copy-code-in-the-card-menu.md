---
title: Copy code in the card menu
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 1
created: 2026-12-28T22:28:58+08:00
updated: 2026-12-29T09:50:46+08:00
sprint: SPRINT-0013
assignee: lioneil
rank: 177936
resolved: 2026-12-29T09:50:46+08:00
---

### Goal

**As a developer working from the board**, _I want to copy a ticket's code from its card's menu_, **so that** _I can paste it into a branch name, a commit or a message without opening the ticket_.

### Need / Pain / Gain

A card's menu has Copy link and Copy file path. The code alone is copied only from the button beside it in the ticket drawer, so it takes opening the ticket first.

### Business Value

The code is what a branch name, a command and a message to an agent need, and it is one menu away on every card.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

Copy code, with the copy icon, is the first of the copy items in a card's menu: Copy code, Copy link, Copy file path. `items` and `pick` in `web/src/composables/useTicketContextMenu.js` build the menu and handle a pick.

#### Keyboard navigation

As the menu's other items: the Menu key or Shift+F10 opens the menu on a focused card, the arrows move and Enter picks. The focus returns to the card.

#### Accessibility

The item is named by its label, and the toast is announced as the other copies are.

#### Components and styling

No new component. The label and the toast match the sprint menu's Copy code (`useSprintMenu.js`) and the drawer's copy button (`copyCode` in `useTicketPanel.js`). Copy file path has the copy icon today, so the plan picks an icon for one of the two, to keep them apart.

#### Responsive layout

At 390 px a long press opens the menu as a sheet, with the item in the same place.

#### Read-only board

A viewer without write access has the item, as with the other two copies.

#### Empty, loading and error states

The toast reads "Copied INK-0001". When the browser refuses the clipboard, the toast shows the code to copy by hand, as `copy` in `useClipboard.js` does.

#### Live updates

N/A

#### CLI, MCP and API parity

Browser only: it copies a value the CLI and the MCP tools already print.

#### Bulk operations

Unchanged: the menu of several selected cards has no copy items.

#### Documentation

N/A: no page lists the card menu's items.

### Out of Scope

- The menus of Planning rows and of epics, which DEV-0170 replaces with the card's menu.
- The ticket drawer's More actions menu, which is beside the code's own copy button.

### Additional information

- Source: the user's request on 2026-12-28.
- Design: N/A, one more item in an existing menu.
- Related: DEV-0037, DEV-0170.
- Open questions: none.
