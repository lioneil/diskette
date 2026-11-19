---
title: Change a ticket's type from the drawer header's type icon
type: feature
priority: Medium
reporter: lioneil
created: 2026-11-02T00:55:19+08:00
updated: 2026-11-20T00:29:53+08:00
points: 3
links: {relates: [DEV-0063, DEV-0061]}
sprint: SPRINT-0005
rank: 18692
resolved: 2026-11-20T00:29:53+08:00
---

Make the type glyph in the ticket drawer's header a menu that changes the ticket's type, and remove the Type row from the drawer's fields card (the `DescriptionItem` with the term "Type" in `TicketMeta.vue`).

### Need / Pain / Gain

The drawer shows the type twice: as the glyph before the code in the header (`.item-detail-code` in `ItemDetail.vue`) and as the Type chip that leads the fields (`TicketMeta.vue`). Only the chip changes it. The glyph is the natural handle for the type, and in the new header it sits inside the code crumb (DEV-0061), so there is no separate type button before the crumbs, and dropping the chip leaves the fields for what changes most often.

### Business Value

One place to read and change the type, and a shorter row of fields under the title.

### User Story

As someone working a ticket in the drawer, I want to change its type from the type icon in the header, so that the fields under the title hold only the fields I edit most.

### Acceptance Criteria

1. [ ] **Given** a writable board, **when** the user clicks the type glyph inside the code crumb in the drawer header, **then** a menu lists the configured types (`types` in `.diskette/config.yml`), each with its glyph, and picking one saves the ticket's type and redraws the glyph.
2. [ ] The glyph is an icon-only button named "Type: Feature" (the current type), with the tooltip "Type: Feature (T)", and the menu marks the current type as chosen. The code crumb around it stays the current page and opens no menu.
3. [ ] The Type row is gone from the fields card in `TicketMeta.vue`.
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

The glyph button is not the first Tab stop. It is reached in the crumbs' order (Epic, Sprint, then the type glyph in the code crumb), after the breadcrumbs' own stops. It can be scrolled out of view in a narrow header, and `T` still opens the menu. Enter, Space or the down arrow opens the menu; the up and down arrows move, Enter picks, Escape closes; focus returns to the glyph. While closed, the arrows step the type without opening the menu, like the other field menus (`useStepSelect`).

#### Accessibility

Accessible name "Type: Feature" (no key), tooltip `title` "Type: Feature (T)", `aria-keyshortcuts="T"`, `aria-haspopup="menu"` and `aria-expanded`. The glyph keeps its colors in both themes, and its focus ring shows. The change is announced through the toast's live region. No new motion.

#### Components and styling

Reuses `DropMenu.vue` with an icon-only `Button` (16 px glyph) inside the code crumb of `TicketBreadcrumbs.vue` (DEV-0061), `TypeGlyph.vue` and the `menus.type` items from `useTicketFields.js`. One mockup covers the drawer layout of this ticket and DEV-0061 to DEV-0064 together, under this ticket's `progress/mockup/`. The mockup was approved on 2026-11-10.

#### Responsive layout

At 1440 px and at 390 px the glyph keeps its place at the start of the code crumb, the last crumb in a header that is one line at every width. The breadcrumbs scroll sideways when they overflow (DEV-0061), so at 390 px the glyph can be behind the right fade until the user scrolls. The menu stays inside the window. The page does not scroll sideways.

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
- Needs DEV-0061's breadcrumbs: the type glyph is inside the code crumb, so this ticket cannot be built before DEV-0061 gives it that crumb. The link between the two tickets is not recorded yet.
