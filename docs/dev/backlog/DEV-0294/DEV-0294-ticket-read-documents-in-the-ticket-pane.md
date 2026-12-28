---
title: Read documents in the ticket pane
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 5
sprint: SPRINT-0013
created: 2026-12-28T22:00:46+08:00
updated: 2026-12-28T22:26:40+08:00
rank: 181120
---

### Goal

**As someone who reads a ticket and its spec or plan on the board**, _I want a document to open in the ticket's own pane, with a back button to the ticket_, **so that** _I read one thing at a time at a comfortable width_.

### Need / Pain / Gain

A spec, a plan or any other document opens in a second drawer beside the ticket (DEV-0049). The two share the window, so the ticket gets narrower, and the reader has two texts and two scroll positions on screen. The single view exists only where both drawers do not fit: there the document covers the ticket and has a Back button.

### Business Value

Specs and plans are the longest texts on the board, and reading them is a main part of approving work.

### Behavior

- By default, a document opens in place of the ticket in the same pane, at any window width. A Back button in its header returns to the ticket, at the scroll position it had.
- The pane keeps the width the ticket has.
- The document's title in the header is a menu that lists the ticket's documents, and a pick opens another one in place. It is there only when the document replaces the ticket.
- The view beside the ticket stays available. One choice turns it on, in Settings and in the ticket's More actions menu, and it is off by default.
- It covers every document of a ticket: the spec, the plan and any other kind.

### Feature checklist

#### Settings entry

A switch in the Board category of Settings that opens documents beside the ticket, off by default. It is stored in the browser under a new key in `PREFERENCES` (`web/src/preferences.js`). The More actions menu changes the same setting.

#### Keyboard shortcut

No new key. `R` still opens and closes the spec, and the number keys still open a document by its place in the list.

#### Context menu entry

A checkable item in the More actions menu of the ticket drawer (`TicketMenu.vue`), for every viewer. A card's context menu is unchanged.

#### Keyboard navigation

Opening a document puts the focus on its title. Escape and the Back button return to the ticket, with the focus on the control that opened the document. The hidden ticket cannot be reached with Tab.

#### Accessibility

The Back button names the ticket, as `Back to DEV-0001` does today. The menu item has a checked state. The change between ticket and document follows reduced motion.

#### Components and styling

It extends the covering mode of `useDrawerStack.js` and `DocumentDrawer.vue`, which already has the Back button and the inert ticket. The mockup shows the single view, the title menu, the Settings switch and the menu item.

#### Responsive layout

A window too narrow for both drawers, and a phone, always use the single view, whatever the setting. No sideways page scroll at 1440 px or 390 px.

#### Read-only board

Unchanged. Reading and the setting need no write access.

#### Empty, loading and error states

Unchanged: the document's skeleton, its failure note and "This file is empty."

#### Live updates

Unchanged. A change of the setting applies to an open document at once.

#### CLI, MCP and API parity

Browser only. It is a reading preference of one browser.

#### Bulk operations

N/A. It applies to the open ticket.

#### Documentation

The wiki guide page that describes the ticket drawer says how documents open and where to change it.

### Out of Scope

- Editing a document on the board.
- The documents of the wiki, which have their own page.

### Additional information

- Source: the user's request on 2026-12-28.
- Design: approved on 2026-12-28, in `progress/mockup/` of DEV-0295's folder. On a phone the More actions menu leaves the choice out, and Settings shows the switch turned off with the reason.
- Related: DEV-0049, which built the document drawer, and DEV-0297, which adds to the same menu and Settings category.
- Open questions: none. In a window too narrow for both drawers but wider than a phone, the switch has no effect; the plan says what the menu and Settings show there.
