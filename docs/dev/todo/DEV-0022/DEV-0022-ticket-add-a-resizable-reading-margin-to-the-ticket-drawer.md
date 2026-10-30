---
title: Add a resizable reading margin to the ticket drawer
type: feature
priority: Medium
reporter: lioneil
labels: [Quality of Life]
created: 2026-10-29T09:38:56+08:00
updated: 2026-10-29T23:33:54+08:00
points: 2
sprint: SPRINT-0001
order: 3
---

Give the ticket drawer a blank, draggable margin on its right side, as agent-kit's docs board has, so the drawer can sit inward from the screen edge and its text column can be set to a comfortable reading width. Both widths are saved.

### Need / Pain / Gain

The drawer is pinned to the right edge of the window. Its left edge can already be dragged (`ItemDetail.vue`, saved as `diskette.drawer.width`), but on a wide monitor that only trades a narrow drawer hugging the edge for a wide one with long lines that are tiring to read. agent-kit (`~/Code/lioneil/agent-kit/tools/docs/src/components/kanban/KanbanBoard.vue`) solves this with a second, empty resizable panel to the right of the drawer: one handle sets the drawer's width, the other sets how far it sits from the edge, and together they place the text where the reader wants it.

### Business Value

Long specs and plans are read in this drawer. A reading width the user chooses makes those documents easier to get through, which is the main thing the board is used for besides moving tickets.

### User Story

As someone reading long ticket documents on a wide screen, I want to set both the drawer's width and its distance from the right edge, so that the text sits at a comfortable line length and position.

### Acceptance Criteria

1. [ ] **Given** a ticket is open on desktop, **when** the user drags the handle between the drawer and the new right margin, **then** the margin widens or narrows and the drawer moves with it.
2. [ ] The drawer's own width and the margin's width each clamp to the room left by the other, so the drawer never slides under the sidebar and neither handle can push the other off screen.
3. [ ] **Given** the user has set both widths, **when** the page reloads or another ticket opens, **then** both widths are restored from `localStorage`.
4. [ ] Both handles work from the keyboard (arrow keys step, Shift+arrow steps further, Home and End jump to the limits), as the existing drawer edge does.
5. [ ] On a phone the drawer stays full width and the margin is not shown.
6. [ ] With storage blocked, the defaults apply and nothing errors.

### Out of Scope

- A separate "text width" setting inside the drawer. The margin plus the drawer width covers it, matching agent-kit.
- Resizing the outline rail.
- Other board preferences, which DEV-0021 covers.

### Additional Information

- Design: agent-kit's docs board drawer, `tools/docs/src/components/kanban/KanbanBoard.vue` (the `drawer-dock` with two `ResizablePanel`s, keys `docs:panel-width:item` and `docs:panel-width:margin`) and `tools/docs/src/components/controls/ResizablePanel.vue`.
- Related: DEV-0021 (board preferences), DEV-0004 (web board).
- Open questions: the default margin width. agent-kit uses 320px, which may be too much on a 1440px laptop screen; a default of 0 keeps today's layout until the user drags it.
