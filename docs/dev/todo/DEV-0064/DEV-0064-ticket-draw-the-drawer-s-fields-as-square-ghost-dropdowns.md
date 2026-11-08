---
title: Draw the drawer's fields as square ghost dropdowns
type: feature
priority: Medium
reporter: lioneil
created: 2026-11-02T00:55:19+08:00
updated: 2026-11-08T23:41:23+08:00
points: 2
links: {relates: [DEV-0063]}
sprint: SPRINT-0004
rank: 19541
---

Add a ghost variant to the drawer's field dropdowns: no border, no background until hovered or focused, and no border radius. Use it for every field left in the drawer's fields (`.drawer-body > .dk-fields`) and for the status menu in the header.

### Need / Pain / Gain

Each field today is a bordered, rounded chip (`.dk-prop` in `FieldChip.vue`). Five of them in a row read as a row of buttons and compete with the title and the body. A ghost dropdown with square corners reads as a property list: quiet until the pointer or focus reaches it.

### Business Value

The drawer reads calmer, and the fields line up as a grid of values.

### User Story

As someone reading a ticket in the drawer, I want its fields drawn as quiet square dropdowns, so that the fields read as properties and the title and description stand out.

### Acceptance Criteria

1. [ ] `FieldChip.vue` takes a `variant` prop with `chip` (today's look, the default) and `ghost`.
2. [ ] The `ghost` variant has no border, a transparent background, `border-radius: 0`, the `--hover` background on hover, and the focus ring on keyboard focus.
3. [ ] Every field in `.dk-fields` (Assignee, Priority, Points, Due date, Labels) and the header's status menu (DEV-0062) use `ghost`.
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

Changes `FieldChip.vue`; the ghost style is scoped to it, with whole-word class names. The drawer layout mockup under DEV-0060's `progress/mockup/` shows both variants for the user to approve.

#### Responsive layout

At 1440 px and at 390 px the ghost fields keep the chips' sizes, so the row wraps the same way. No sideways page scroll.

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

- The New ticket modal's fields and the board's filter chips, which keep the chip look.

### Additional Information

- Requested on 2026-11-02.
- Related: DEV-0062 (status menu in the header), DEV-0063 (fields in a fixed order).
