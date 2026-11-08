---
title: Change a ticket's type from the drawer header's type icon
type: feature
priority: Medium
reporter: lioneil
created: 2026-11-02T00:55:19+08:00
updated: 2026-11-08T23:33:29+08:00
points: 2
links: {relates: [DEV-0063, DEV-0061]}
sprint: SPRINT-0004
rank: 18692
---

Make the type glyph in the ticket drawer's header a menu that changes the ticket's type, and remove the Type chip from the drawer's fields (`.drawer-body > .dk-fields`).

### Need / Pain / Gain

The drawer shows the type twice: as the glyph before the code in the header (`ItemDetail.vue`) and as the Type chip that leads the fields (`TicketMeta.vue`). Only the chip changes it. The header glyph is the natural handle for the type, and dropping the chip leaves the fields for what changes most often.

### Business Value

One place to read and change the type, and a shorter row of fields under the title.

### User Story

As someone working a ticket in the drawer, I want to change its type from the type icon in the header, so that the fields under the title hold only the fields I edit most.

### Acceptance Criteria

1. [ ] **Given** a writable board, **when** the user clicks the type glyph in the drawer header, **then** a menu lists the configured types (`types` in `.diskette/config.yml`), each with its glyph, and picking one saves the ticket's type and redraws the glyph.
2. [ ] The glyph is an icon-only button named "Type: Feature" (the current type) with the same tooltip, and the menu marks the current type as chosen.
3. [ ] The Type chip is gone from `.dk-fields`.
4. [ ] **Given** a viewer without write access, **then** the glyph is a plain icon with the type as its accessible name, and no menu opens.
5. [ ] Saving shows the toast "DEV-0042 is now a bug", and a failed save shows the error toast and keeps the old glyph, as the Type chip does today.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

`T` in the drawer opens the type menu, as `P` opens the priority menu. `T` is free in the drawer scope and is not reserved by the browser. Its row in the Keyboard shortcuts modal reads "Change the type", under "In the ticket drawer", for writers only.

#### Context menu entry

N/A

#### Keyboard navigation

The glyph button is the first stop in the header's Tab order. Enter, Space or the down arrow opens the menu; the up and down arrows move, Enter picks, Escape closes; focus returns to the glyph. While closed, the arrows step the type without opening the menu, like the other field menus (`useStepSelect`).

#### Accessibility

Accessible name "Type: Feature", `aria-haspopup="menu"` and `aria-expanded`. The glyph keeps its colors in both themes, and its focus ring shows. The change is announced through the toast's live region. No new motion.

#### Components and styling

Reuses `FieldChip.vue` (or `DropMenu.vue` with an icon-only `Button`), `TypeGlyph.vue` and the `menus.type` items from `useTicketFields.js`. One mockup covers the drawer layout of this ticket and DEV-0061 to DEV-0064 together, under this ticket's `progress/mockup/`, approved by the user before any of the five is built.

#### Responsive layout

At 1440 px and at 390 px the glyph keeps its place before the breadcrumbs, and the menu stays inside the window. No sideways page scroll.

#### Read-only board

The glyph shows the type with no menu, and the server refuses a type change from a viewer without write access, as it does today.

#### Empty, loading and error states

While the ticket loads, the header shows no glyph, as today. Toasts: "DEV-0042 is now a bug" on save, the server's error on failure.

#### Live updates

A type changed from the CLI, an agent or another browser redraws the glyph on the next live update. A conflicting save shows the conflict notice the fields use today.

#### CLI, MCP and API parity

Unchanged

#### Documentation

N/A

### Out of Scope

- Adding or renaming types.

### Additional Information

- Requested on 2026-11-02 with DEV-0061 to DEV-0064, which together reshape the drawer header and fields.
- Related: DEV-0063 (fields in a fixed order), DEV-0064 (ghost dropdowns).
