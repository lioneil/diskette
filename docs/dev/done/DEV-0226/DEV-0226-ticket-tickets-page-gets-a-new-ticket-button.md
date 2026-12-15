---
title: Tickets page gets a New ticket button
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 2
created: 2026-12-10T08:50:58+08:00
updated: 2026-12-10T09:43:40+08:00
resolved: 2026-12-10T09:43:40+08:00
rank: 205824
---

### Goal

**As a person working from the Tickets page**, _I want a New ticket button in the page header_, **so that** _I can file a ticket without going back to the board or knowing the `c` shortcut_.

### Need / Pain / Gain

Once the project has tickets, the Tickets page offers no way to create one: the only New ticket button is in its empty state (`TicketsMainWindow.vue`, the `EmptyState` actions slot). The board has one in each lane and Planning one in each group, so the Tickets page is the odd one out.

### Business Value

Every page that lists tickets can create one, so filing a ticket never needs a detour.

### Feature checklist

#### Settings entry

N/A: the button is always shown to a viewer who can write.

#### Keyboard shortcut

Unchanged: `c` opens the New ticket modal (`useShortcuts.js`, the `newTicket` action, row `c` in `useShortcutTable.js`). The plan checks that it runs on the Tickets page, and makes it run there if it does not. The button's tooltip names the key.

#### Context menu entry

N/A: the button belongs to the page header; no card, lane or drawer menu changes.

#### Keyboard navigation

The button is the last stop of the header's Tab order, after the filter menus. Enter or Space opens the New ticket modal; when the modal closes, focus returns to the button.

#### Accessibility

The accessible name is "New ticket" at every width, including the icon-only form under 760 px. The focus ring and the solid primary colors are the existing `Button` ones, which meet contrast in every theme.

#### Components and styling

The existing `Button` (`color="primary"`, `variant="solid"`) with `IconPlus`, as the empty state's New ticket button, at the right end of `TicketsHeader.vue` after `TicketsToolbar`. At 760 px and narrower, where the header is one line with the Filter and sort button, it becomes an icon button with the same name. No new component. No mockup: the user approved the design in the session on 2026-12-10.

#### Responsive layout

At 1440 px the button sits at the right end of the header row. At 390 px it is an icon button beside the Filter and sort button, the header stays one line, and nothing scrolls sideways.

#### Read-only board

The button is hidden when `can_write` is false, as in the empty state. The server already refuses a create from a read-only board.

#### Empty, loading and error states

In the empty state the header button is hidden, because the state already offers its own New ticket button. While the page loads or shows its error, the button is hidden. The modal's toasts are unchanged.

#### Live updates

Unchanged: a created ticket appears in the table through the existing live updates, and so does one made from the CLI, an agent or another browser.

#### CLI, MCP and API parity

Exists: `diskette new`, the MCP create tool and the create route are unchanged.

#### Bulk operations

N/A: creating a ticket acts on no selection.

#### Documentation

N/A: the README's Features list already says the web board creates tickets; no `--help` changes.

### Out of Scope

- A New ticket button in the Planning page header; Planning keeps its per-group buttons.
- Choosing the lane from the button; it opens the modal in the first shown lane, as the empty state's button does.

### Additional information

- Source: the user, in the session on 2026-12-10.
- Design: N/A, a small header button approved in the session.
- Related: none.
- Open questions: none.
