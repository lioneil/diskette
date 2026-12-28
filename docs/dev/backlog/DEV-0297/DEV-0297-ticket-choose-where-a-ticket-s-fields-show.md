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
updated: 2026-12-28T22:28:58+08:00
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
- **Side**: the fields are at the side. In a drawer narrower than 680 px, Side widens the drawer to 680 px, and Top or Auto gives the drawer its own width back.

### Feature checklist

#### Settings entry

A choice of Auto, Top or Side in the Board category of Settings, Auto by default. It is stored in the browser under a new key in `PREFERENCES` (`web/src/preferences.js`). The More actions menu changes the same setting.

#### Keyboard shortcut

N/A. The More actions menu opens with the `.` key and holds the choice.

#### Context menu entry

A Fields row in the More actions menu of the ticket drawer (`TicketMenu.vue`), with a segmented control of three icons: Auto, Top and Side. A pick changes the layout at once and keeps the menu open. Every viewer has it. A card's context menu is unchanged.

#### Keyboard navigation

Up and Down reach the Fields row as one stop, Left and Right move between its icons, and Enter picks one. Escape closes the menu, and the focus returns to the More actions button. In Settings, the choice works as the other choices there do.

#### Accessibility

The three items are a named group with a checked state. The order of the fields and the text for a screen reader stays the same in each layout.

#### Components and styling

It extends `useTicketBodyLayout.js`, which already decides between `top` and `pane` for `PageBody` and `TicketMeta`. New: a shared segmented control, a gray track with the chosen segment raised on it, which `DropMenu.vue` can hold in a row. The raised segment slides to the new choice, and jumps with reduced motion on. The mockup shows the motion: 220 ms, with the board's own ease-out. The Visual and Markdown switch of the editor (`MarkdownEditorTabs.vue`) looks much the same but is a list of tabs; the plan says whether the two share the look. Three icons: Lucide's move-horizontal, panel-top and panel-right.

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
- Design: approved on 2026-12-28, in `progress/mockup/` of DEV-0295's folder. On a phone the More actions menu leaves the choice out, and Settings shows it turned off with the reason.
- Related: DEV-0294, the single view of documents.
- Open questions: none.
