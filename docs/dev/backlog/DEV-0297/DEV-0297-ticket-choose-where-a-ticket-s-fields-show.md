---
title: Choose where a ticket's fields show
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
sprint: SPRINT-0013
created: 2026-12-28T22:01:05+08:00
updated: 2026-12-28T22:08:23+08:00
rank: 181184
---

### Goal

**As someone who reads tickets on the board**, _I want to choose whether a ticket's fields are above its text or at its side_, **so that** _the ticket keeps the layout I prefer at any drawer width_.

### Need / Pain / Gain

The drawer places the fields by its own width: at the side from 680 px, and across the top below that (`useTicketBodyLayout.js`). The only way to change the layout is to resize the drawer, and opening a document beside the ticket can change it without a choice by the reader.

### Business Value

A stable layout keeps status, priority and dates where the reader expects them.

### Behavior

A layout choice with three values:

- **Auto**, the default: the width decides, as today.
- **Top**: the fields are always across the top.
- **Side**: the fields are at the side whenever the drawer has room for them and a readable text column. Below that width they go to the top. The mockup sets the width.

### Feature checklist

#### Settings entry

A choice of Auto, Top or Side in the Board category of Settings, Auto by default. It is stored in the browser under a new key in `PREFERENCES` (`web/src/preferences.js`). The More actions menu changes the same setting.

#### Keyboard shortcut

N/A. The More actions menu opens with the `.` key and holds the choice.

#### Context menu entry

A group of three items in the More actions menu of the ticket drawer (`TicketMenu.vue`), with the current one checked, for every viewer. A card's context menu is unchanged.

#### Keyboard navigation

The arrow keys move through the menu's items and Enter picks one. The focus returns to the More actions button. In Settings, the choice works as the other choices there do.

#### Accessibility

The three items are a named group with a checked state. The order of the fields and the text for a screen reader stays the same in each layout.

#### Components and styling

It extends `useTicketBodyLayout.js`, which already decides between `top` and `pane` for `PageBody` and `TicketMeta`. The user approves a mockup first: the menu group, the Settings choice, and Side at the narrowest width that keeps it.

#### Responsive layout

A phone always has the fields across the top. No sideways page scroll at 1440 px or 390 px.

#### Read-only board

The choice is available, because it changes only the viewer's own browser.

#### Empty, loading and error states

An unreadable stored value counts as Auto. A change needs no toast, because it shows at once.

#### Live updates

A choice made in Settings or in the menu applies to the open ticket at once.

#### CLI, MCP and API parity

Browser only. It is a reading preference of one browser.

#### Bulk operations

N/A. It applies to every ticket the browser opens.

#### Documentation

The wiki guide page that describes the ticket drawer names the three layouts and where to choose one.

### Out of Scope

- Choosing which fields show, or their order.
- A different layout for each ticket.

### Additional information

- Source: the user's request on 2026-12-28.
- Design: none yet. The mockup comes first, and can be shared with DEV-0294, which adds to the same menu and the same Settings category.
- Related: DEV-0294, the single view of documents.
- Open questions: none.
