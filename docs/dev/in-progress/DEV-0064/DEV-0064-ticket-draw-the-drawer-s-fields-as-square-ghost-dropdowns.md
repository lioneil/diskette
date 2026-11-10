---
title: Draw the drawer's fields as ghost dropdowns
type: feature
priority: Medium
reporter: lioneil
created: 2026-11-02T00:55:19+08:00
updated: 2026-11-10T13:34:37+08:00
points: 2
links: {relates: [DEV-0063]}
sprint: SPRINT-0004
rank: 19541
---

Restyle the existing `ghost` variant of `FieldChip.vue` as a quiet look: no border, a transparent background until hovered or focused, and `--radius-control` corners. Use it for every field left in the drawer's fields (`.ticket-meta-fields` in `TicketMeta.vue`), and for the status menu in the header. The breadcrumbs take the same look when DEV-0061 builds them (its AC 8).

### Need / Pain / Gain

Each field today is a bordered, rounded chip (`.field-chip` in `FieldChip.vue`, variant `outline`). Five of them in a row read as a row of buttons and compete with the title and the body. A ghost dropdown reads as a property list: quiet until the pointer or focus reaches it. Today's `ghost` variant has 3 px side padding and a tinted hover with a gray border, and only the Labels chip uses it, so it is a different look.

### Business Value

The drawer reads calmer, and the fields line up as a grid of values.

### User Story

As someone reading a ticket in the drawer, I want its fields drawn as quiet ghost dropdowns, so that the fields read as properties and the title and description stand out.

### Acceptance Criteria

1. [ ] `FieldChip.vue` keeps its `variant` prop with `outline` (the default), `solid`, `soft`, `ghost` and `plain`; this ticket restyles `ghost` and adds no variant.
2. [ ] The `ghost` variant has no border, a transparent background, `--radius-control` corners (rounded), the `--hover` background on hover, and the focus ring on keyboard focus. The chip's size is kept: 28 px tall (34 px at 390 px), 8 px side padding (5 px before a glyph).
3. [ ] Every field in `.ticket-meta-fields` (Type, Priority, Assignee, and Points, Sprint, Due date, Parent and Labels when set) and the header's status menu (DEV-0062) use `ghost`. The Add chip keeps `outline`. The breadcrumbs are DEV-0061's (its AC 8), decided with the user on 2026-11-10.
4. [ ] Values, glyphs, avatars and placeholders keep their sizes and colors; only the frame changes.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Unchanged

#### Accessibility

The focus ring stays visible without the border, at 3:1 against `--surface` and `--hover` in both themes. The hover background `--hover` keeps every value at 4.5:1 (the priority colors were darkened for this in DEV-0058). No new motion.

#### Components and styling

Changes the `ghost` variant in `FieldChip.vue`; the style is scoped to it, with whole-word class names. The drawer layout mockup under DEV-0060's `progress/mockup/` shows today's look and the new one, and was approved on 2026-11-10.

#### Responsive layout

At 1440 px and at 390 px the ghost fields keep the chips' sizes (28 px tall, 34 px at 390 px), so the row wraps the same way. No sideways page scroll.

#### Read-only board

A viewer without write access sees the ghost fields with no hover background, since they are plain text.

#### Empty, loading and error states

N/A

#### Live updates

N/A

#### CLI, MCP and API parity

Unchanged

#### Documentation

N/A

### Out of Scope

- The New ticket modal's fields and the board's filter chips, which keep the outline look.
- The Labels chip's other uses of `ghost` change with the restyle; check each caller for the new padding and hover.

### Additional Information

- Requested on 2026-11-02.
- Related: DEV-0062 (status menu in the header), DEV-0063 (fields in a fixed order).
