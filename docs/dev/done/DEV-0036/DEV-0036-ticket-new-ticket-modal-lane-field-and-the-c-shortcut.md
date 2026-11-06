---
title: 'New ticket modal: lane field and the c shortcut'
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
points: 3
sprint: SPRINT-0001
created: 2026-10-30T15:41:21+08:00
updated: 2026-10-30T23:56:50+08:00
resolved: 2026-10-30T23:56:50+08:00
rank: 117760
---

Give the New ticket modal a Lane field and open it from anywhere on the board with `c`, building on the modal from [DEV-0016](../../done/DEV-0016/DEV-0016-ticket-web-board-editing-drag-and-drop-moves-ticket-and-comment.md).

### Need / Pain / Gain

The modal opens only from the New ticket button at the bottom of a lane, and the lane it creates in is fixed by that button. Creating a ticket takes the mouse, or a long Tab walk to the right lane's button, and choosing the wrong lane means moving the ticket afterwards.

### Business Value

Capturing a ticket becomes one key from anywhere on the board, which is how people in Jira, Linear and GitHub already work, and the lane is chosen in the same form.

### User Story

As someone working on the board, I want to press `c` and type a new ticket into any lane, so that I can capture work without reaching for the mouse.

### Acceptance Criteria

1. [x] **Given** the modal is open, **then** it shows a Lane field after Priority (Title, Type, Priority, Lane, Assignee, Points, Sprint), listing the board's visible columns, and the ticket is created in the chosen lane at its bottom.
2. [x] **Given** the modal was opened from a lane's New ticket button, **then** Lane starts on that lane.
3. [x] **Given** the board has focus and no dialog is open and no text field has focus, **when** the user presses `c`, **then** the modal opens with focus in Title and Lane on the lane of the focused card, or on the first column when no card has focus.
4. [x] The Keyboard shortcuts modal lists `c` as `New ticket`.
5. [x] **Given** the board is read-only, **when** the user presses `c`, **then** nothing opens.

### Feature checklist

#### Settings entry

N/A: the modal has no preference to keep.

#### Context menu entry

N/A: the board has no card context menu yet; when DEV-0037 adds one, New ticket belongs in a lane's menu, which that ticket leaves out of scope.

#### Keyboard shortcut

`c` opens the modal. Ctrl/Cmd+N was the first choice, but Chrome and Edge keep it for a new window and never pass it to the page. `c` is free on the board (the shortcuts in use are `?`, `[`, `/`, Ctrl/Cmd+P, Ctrl/Cmd+Shift+P, Ctrl/Cmd+, and Alt with the arrows), is ignored while a text field has focus or a dialog is open, and gets a `New ticket` row in the Keyboard shortcuts modal.

#### Keyboard navigation

Tab order: Title, Type, Priority, Lane, Assignee, Points, Sprint, Cancel, Create. Each dropdown, focused and closed, changes its value with Up and Down without opening, like a native select; Enter, Space or Alt+Down opens its menu. Enter in Title or Points creates; Escape closes the modal. Focus returns to the element that had it before the modal opened (the lane button or the focused card), and after creating, it moves into the drawer on the new ticket.

#### Accessibility

Lane has a visible label and its trigger's accessible name reads the label and the value (`Lane Todo`), like the other fields. The modal is a labelled dialog with its focus trap. The `c` shortcut is announced in the shortcuts modal; no new live announcement is needed because the drawer opening on the new ticket moves focus.

#### Components and styling

Reuses `NewTicketModal.vue`, `useNewTicket.js`, `DropMenu.vue` with the `.select` trigger and the status dot glyph from the Column chip, and `useShortcuts.js` for the key. No new component. The Lane field gets a mockup in DEV-0016's mockup for the user to approve before it is built.

#### Responsive layout

At 390 px the fields keep the modal's existing two-per-row grid, with Lane taking one cell; the modal fits the screen with no sideways scroll.

#### Read-only board

`c` does nothing and no New ticket buttons show; the server refuses a create from another device with 403 as today.

#### Empty, loading and error states

The existing messages and toasts stay (`A ticket needs a title`, `Points are a whole number`, `Created <code>`). A board with no visible columns does not open the modal.

#### Live updates

A column added or hidden in the config appears in or leaves the Lane list the next time the modal opens. The new ticket reaches other boards through the event stream as today.

#### CLI, MCP and API parity

Already in place: `diskette new --column`, the MCP `ticket_create` tool's `column`, and `POST /api/v1/tickets` with `column`.

#### Documentation

N/A: the shortcuts modal is the board's own documentation of the key; no help text or README changes.

### Out of Scope

- Creating sub-tasks or epics from the modal with a parent picked.
- A quick-add field inline in a lane.

### Additional Information

- Related: DEV-0016, DEV-0026
- Open questions: none
