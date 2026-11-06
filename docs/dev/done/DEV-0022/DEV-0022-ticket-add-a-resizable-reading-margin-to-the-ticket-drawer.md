---
title: Add a resizable reading margin to the ticket drawer
type: feature
priority: Medium
reporter: lioneil
labels: [Quality of Life]
created: 2026-10-29T09:38:56+08:00
updated: 2026-11-01T01:40:32+08:00
points: 2
sprint: SPRINT-0001
assignee: lioneil
resolved: 2026-11-01T01:40:32+08:00
rank: 111616
---

Give the ticket drawer a blank, draggable margin on its right side, as agent-kit's docs board has, so the drawer can sit inward from the screen edge and its text column can be set to a comfortable reading width. Both widths are saved.

### Need / Pain / Gain

The drawer is pinned to the right edge of the window. Its left edge can already be dragged (`ItemDetail.vue`, saved as `diskette.drawer.width`), but on a wide monitor that only trades a narrow drawer hugging the edge for a wide one with long lines that are tiring to read. agent-kit (`~/Code/lioneil/agent-kit/tools/docs/src/components/kanban/KanbanBoard.vue`) solves this with a second, empty resizable panel to the right of the drawer: one handle sets the drawer's width, the other sets how far it sits from the edge, and together they place the text where the reader wants it.

### Business Value

Long specs and plans are read in this drawer. A reading width the user chooses makes those documents easier to get through, which is the main thing the board is used for besides moving tickets.

### User Story

As someone reading long ticket documents on a wide screen, I want to set both the drawer's width and its distance from the right edge, so that the text sits at a comfortable line length and position.

### Acceptance Criteria

1. [x] **Given** a ticket is open on desktop, **when** the user drags the handle between the drawer and the new right margin, **then** the margin widens or narrows and the drawer moves with it. The margin is filled with the drawer's surface color, with a border line where it meets the drawer.
2. [x] The drawer's own width and the margin's width each clamp to the room left by the other, so the drawer never slides under the sidebar and neither handle can push the other off screen.
3. [x] **Given** the user has set both widths, **when** the page reloads or another ticket opens, **then** both widths are restored from `localStorage`.
4. [x] Both handles work from the keyboard (arrow keys step, Shift+arrow steps further, Home and End jump to the limits), as the existing drawer edge does.
5. [x] On a phone the drawer stays full width and the margin is not shown.
6. [x] With storage blocked, the defaults apply and nothing errors.

### Feature checklist

#### Settings entry

N/A in the Settings modal: both widths are set by dragging, as the drawer width is today. They are kept in browser storage under `diskette.drawer.width` (existing, default 480 px) and `diskette.drawer.margin` (new, default 0, so the drawer opens where it does today until the user drags the margin).

#### Keyboard shortcut

N/A: the handles are reached with Tab, like the existing drawer edge, which has no shortcut.

#### Context menu entry

N/A: the margin is an empty area and its handle is a separator; neither has a menu.

#### Keyboard navigation

The new handle is a focusable `separator` on the drawer's right edge, in the Tab order after the drawer's left edge handle. ArrowLeft widens the margin by 24 px and ArrowRight narrows it, Shift steps by 96 px, Home sets it to 0 and End to its largest. Double-click resets it to 0, as double-click resets the drawer width. Focus stays on the handle.

#### Accessibility

`role="separator"`, `aria-orientation="vertical"`, `aria-label="Resize the reading margin"`, with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`, as the drawer edge has. The accent line shows on hover, focus and drag in both themes. No motion is added.

#### Components and styling

Both handles become one new control, `ResizeHandle`, with the existing drawer edge's look, and `useResizablePanel` learns to leave room for the other panel. The margin is filled with the drawer's surface color (white in the light theme) and has a 1px border line where it meets the drawer, so it reads as part of the drawer; a click there does nothing. New class names are spelled out in full. The mockup under this ticket's `progress/mockup/` was approved on 2026-11-01.

#### Responsive layout

At 1440 px both handles work within the room left by the sidebar gap. At 390 px the drawer is the bottom sheet, the margin is not applied and its handle is hidden.

#### Read-only board

The same for every viewer: the widths are a reading preference kept in the browser.

#### Empty, loading and error states

N/A: the margin holds no content. With storage blocked, both widths use their defaults and nothing errors. No toast.

#### Live updates

N/A: the widths are local to this browser.

#### CLI, MCP and API parity

N/A: browser only, a layout preference.

#### Documentation

None: the handles behave as the existing drawer edge does.

### Out of Scope

- A separate "text width" setting inside the drawer. The margin plus the drawer width covers it, matching agent-kit.
- Resizing the outline rail.
- Other board preferences, which DEV-0021 covers.

### Additional Information

- Design: the mockup in this ticket's `progress/mockup/`, approved 2026-11-01. Based on agent-kit's docs board drawer, `tools/docs/src/components/kanban/KanbanBoard.vue` (the `drawer-dock` with two `ResizablePanel`s, keys `docs:panel-width:item` and `docs:panel-width:margin`) and `tools/docs/src/components/controls/ResizablePanel.vue`.
- Related: DEV-0021 (board preferences), DEV-0004 (web board).
- Open questions: none. The default margin is 0, which keeps today's layout until the user drags it; agent-kit's 320 px is too much on a 1440 px laptop screen.
