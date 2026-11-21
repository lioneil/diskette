---
title: Wrap the description round the drawer's fields card
type: feature
priority: Medium
reporter: lioneil
points: 5
sprint: SPRINT-0004
created: 2026-11-11T11:50:30+08:00
updated: 2026-11-11T20:10:20+08:00
links: {blocks: [DEV-0153]}
resolved: 2026-11-11T20:10:20+08:00
rank: 146432
---

Float the drawer's fields card at the top right of the description so the text runs under it, and run the card across under the title on a narrow drawer and while the description is being edited, in place of the side column that DEV-0063 built (`PageBody` in `ItemDetail.vue`). From option A of DEV-0063's placement mockup, with option B as the narrow layout, approved on 2026-11-11.

### Need / Pain / Gain

Beside the description, the card is about 285 px tall while the description can run for thousands of pixels, so the 232 px column under the card stays empty to the end of the description. Running the text under the card fills that space, and keeps the card at the top right of the text where the eye meets it first.

### Business Value

A wide drawer shows more of the description at once, with no empty column, and the fields keep their place at the top of the ticket.

### User Story

As someone reading a ticket in a wide drawer, I want the description to run under the fields card, so that the drawer has no empty column and I read more of the description without scrolling.

### Acceptance Criteria

1. [x] With the drawer 680 px or wider and the description not being edited, the card floats at the top right of the description, 232 px wide, with a 24 px gap on its left and 14 px below it. The description's text runs beside it, then under it at full width. Code blocks and tables narrow beside it.
2. [x] The card scrolls with the description; it is not sticky.
3. [x] With the drawer narrower than 680 px, on a phone, or while the description is being edited, the card runs across under the title: three label and value pairs per row from 680 px (while editing), two from 460 px, and one below 460 px or on a phone. The editor gets the full width.
4. [x] Links, Documents and Comments start below both the card and the description, full width, in every layout.
5. [x] The description's hover fill and its focus ring stop at the card's gap on every side: no gray band and no ring line shows round or across the card.
6. [x] The side column layout and its sticky card are removed, with the code that only they used.
7. [x] `A`, `P` and `L` open their fields when the drawer is scrolled, and the menu stays open.

### Feature checklist

#### Settings entry

N/A: the choice between layouts comes with DEV-0153.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Unchanged: the card comes first in the DOM in every layout, so Tab reaches its fields before the description. `A`, `P` and `L` open their fields, and the chip is scrolled into view first.

#### Accessibility

Unchanged: the card is a group named "Ticket fields", and the reading order is the card, then the description. No new motion.

#### Components and styling

`PageBody` (containers) replaces its `beside` prop with `placement: 'wrap' | 'top'`. `wrap` floats the aside to the inline end inside the main content's flow, and the body is a `flow-root`, so what follows it starts below the card. `TicketMetaList`, `TicketMeta` and `TicketStamps` take `columns` 3. `BodyEditor` exposes `isEditing`. `useTicketBodyLayout` takes `editing` and returns `placement` and `columns`. The mockup is DEV-0063's `progress/mockup-card-placement/`, options A and B.

#### Responsive layout

From 680 px the card is wrapped in the description; from 460 px to 679 px it is under the title with two pairs per row; at 390 px with one. No sideways page scroll.

#### Read-only board

The same layouts, with the values as plain text. A viewer without write access cannot edit the description, so from 680 px the card is always wrapped.

#### Empty, loading and error states

Unchanged. A ticket with an empty description shows the card at the top right, with the description's empty text beside it.

#### Live updates

Unchanged: a field or the description changed elsewhere updates in place, and the text runs round the card again.

#### CLI, MCP and API parity

N/A: a layout in the browser only.

#### Bulk operations

N/A: the layout shows one ticket.

#### Documentation

None.

### Out of Scope

- The side pane layout and the Settings entry (DEV-0153).
- Any change to the card's rows, chips or popovers.

### Additional Information

- Design: DEV-0063's `progress/mockup-card-placement/index.html`, options A and B, approved with the user on 2026-11-11. While editing, the card goes across, decided with the user the same day.
- Related: DEV-0063 built the card. DEV-0153 adds the side pane and the setting.
- Open questions: none.
