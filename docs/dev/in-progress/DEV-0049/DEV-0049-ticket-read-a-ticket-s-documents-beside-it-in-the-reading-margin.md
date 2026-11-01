---
title: Read a ticket's documents in a drawer stacked beside it
type: feature
priority: Medium
reporter: lioneil
labels: [Quality of Life]
points: 8
created: 2026-11-01T11:24:00+08:00
updated: 2026-11-01T12:13:48+08:00
sprint: SPRINT-0001
---

Open a ticket's Spec, Plan or any other document in a second drawer, stacked between the ticket drawer and the reading margin, and retire the accordion. A click on a document row opens the document drawer with one animation at a comfortable reading width, so the document and the ticket sit side by side and the reading margin keeps its place.

### Need / Pain / Gain

Documents open today as accordions inside the drawer (`web/src/components/document/DocSection.vue`). A long spec then pushes the ticket's description, links and comments out of view, and the drawer's column is sized for the ticket, not for reading. The reading margin (DEV-0022, `useDrawerSize`, `diskette.drawer.margin`) sets where the reading column sits on a wide screen, and stays. A document drawer between the ticket and the margin puts the document at that reading position and keeps the ticket in view beside it.

### Business Value

Specs and plans are the longest things read on the board. Reading them beside the ticket they belong to, at a line length meant for reading, makes review faster and keeps the ticket's fields and comments one glance away.

### User Story

As someone reviewing a ticket's spec or plan, I want to open the document beside the ticket at a comfortable reading width, so that I can read it without losing the ticket.

### Acceptance Criteria

1. [ ] Each document row in the Documents section is one button: its kind icon, kind and file name, with the copy button kept at its end. The accordion, its chevron and the inline rendering of documents are gone.
2. [ ] **When** the user clicks a document row on a wide screen, **then** a document drawer opens with one animation between the ticket drawer and the reading margin, and the ticket drawer slides left to make room. The document drawer holds a header with the kind, file name, copy path, open file and close buttons, and the rendered document below it, scrolling on its own.
3. [ ] The document drawer opens at a comfortable reading width (about 70 characters of body text). Its left edge is a resize handle, like the ticket drawer's, and its width is remembered under its own key. The reading margin keeps its width and position.
4. [ ] When the window runs short of room for the ticket drawer, the document drawer, the margin and the board's gap, the margin gives way first, then the document drawer narrows to its minimum (about 420 px). Dragging one handle never squeezes the other panel. The margin returns to its saved width when the document drawer closes.
5. [ ] **When** the user closes the document drawer (its close button, Escape inside it, or the open row again), **then** it animates closed, the ticket drawer slides back, and focus returns to the row.
6. [ ] **Given** a document is open, **when** the user clicks another document's row, **then** the document drawer shows that document without animating again, and the open document's row shows as selected.
7. [ ] **Given** a window too narrow for both drawers at their minimums, or a phone, **when** the user opens a document, **then** the document drawer covers the ticket drawer (on a phone, a full sheet over the ticket's sheet) with a back button that returns to the ticket and puts focus on the row.
8. [ ] The open document is named in the address (`?doc=<path>`, the link the accordion used, so existing links open the drawer), and a reload or a shared link opens it again. Opening another ticket closes the document drawer.
9. [ ] With reduced motion, the drawers change place at once, with no animation.
10. [ ] The document drawer carries its own jump-to-section outline (`OutlineRail`, as the ticket body has) at the left of its scrolling body, built from the open document's headings, tracking the section in view, and rebuilt when another document opens. It works beside the ticket drawer's own outline.

### Feature checklist

#### Settings entry

N/A in the Settings modal: the document drawer's width is set by dragging its handle, like the ticket drawer and the margin. It is kept in browser storage under a new key, `diskette.drawer.document` (default: the reading width). `diskette.drawer.width` and `diskette.drawer.margin` are untouched.

#### Keyboard shortcut

Keys that work only while the ticket drawer is open, never while typing in a field, while a dialog, the palette or a menu is open, or with Ctrl, Cmd or Alt held. None clash with the board's keys or the browser's. `j` and `k` open the next and previous ticket in the same column; `r` reads the spec (toggles it in the document drawer); `1` to `9` open the document at that position; `e` edits the description; `m` opens the Status menu to move the ticket; `a`, `p` and `l` open the Assignee, Priority and Labels menus; `y` copies the link and `Shift+Y` the file path; `.` opens the ⋯ menu; `Esc` closes the document drawer first, then the ticket. `e`, `m`, `a`, `p` and `l` need write access and are left out for a viewer without it.

Every shortcut, the board's existing ones included, lives in one shared table (`shortcuts.js`) that `useShortcuts`, a new `useDrawerShortcuts` and the Keyboard shortcuts modal all read, so the modal lists the keys from the same source the handlers use. The modal gains a second group, "In the ticket drawer". Header button tooltips name their key ("Read the spec (R)", "More actions (.)"), and each document row shows its number key on hover or focus.

#### Context menu entry

To be decided at the mockup review: the drawer's context menu could gain "Read <kind> beside the ticket" for each document.

#### Keyboard navigation

Each document row is a Tab stop, followed by its copy button. Enter or Space on a row opens the document drawer and moves focus to its heading; Tab moves through its header buttons and into the document. Escape inside it, or its back button where it covers the ticket, closes it and returns focus to the row. Its resize handle takes the same arrow, Shift+arrow, Home and End steps as the ticket drawer's.

#### Accessibility

Each row is a toggle button with `aria-pressed` and the name "Read the <kind>, <file name>". The document drawer is a `region` labelled by its document's name. Opening and closing are announced through the board's polite live region. Focus rings use `--focus-width` and `--focus-offset`. Text in the document drawer meets contrast in both themes. Reduced motion removes the animation.

#### Components and styling

Proposed split, settled with the mockup: the drawers become a stack that shares one width calculation. `useDrawerSize` grows into a stack of three panels (ticket, document, margin) with one clamp and the give-way order above; a `DrawerPanel.vue` shell holds a panel and its resize handle, used by both drawers; `DocumentDrawer.vue` holds the document's header and body; a shared `useDocumentDrawer` composable knows which document is open, with open, close and toggle. `DocSection` shrinks to a row, and rendering moves to `DocumentDrawer` alone, so `useDocumentFile` serves the drawer. It reuses `Markdown`, `OutlineRail` (as is, for the document's jump-to-section rail), `CopyButton`, `Button` and the Lucide icons. Mockup: `progress/mockup/`, approved before the Vue work starts.

#### Responsive layout

At 1440 px the ticket drawer (480 px) and a document drawer of about 680 px sit side by side with the board's gap kept, and the margin gives way if it must. Below the width both drawers need at their minimums, the document drawer covers the ticket drawer with a back button. At 390 px the ticket drawer is a bottom sheet, and the document opens as a full sheet over it with a back button. No sideways scroll.

#### Read-only board

The same for a viewer without write access: reading a document never writes.

#### Empty, loading and error states

Loading shows the skeleton lines the accordion uses. A file that fails to load shows the accordion's warning note with its message. An empty file shows "This file is empty." No toast: the drawer opening is the feedback.

#### Live updates

When the open document's file changes from the CLI, an agent or another browser, the document drawer reloads it in place and keeps the scroll position when it can. When the document is removed, the drawer closes and says so in the live region.

#### CLI, MCP and API parity

Browser only: reading layout has no CLI or MCP equivalent, and the files are already served at `/files/`.

#### Documentation

N/A: no `--help`, README or wiki page describes the drawer's layout.

### Out of Scope

- Editing a document in the document drawer.
- Opening a document that belongs to another ticket.

### Additional Information

- Related: DEV-0022 (the reading margin), DEV-0048 (the Documents heading).
- Spec-driven nudge: the empty Documents state reads "No spec yet.", and the Spec row leads the list. An "Add a spec" button is left out for now.
- Ticket drawer header, decided at the mockup review: a "Read the spec" button (the spec's notebook-pen icon) replaces the copy file path button; Copy link and Copy file path move into the ⋯ menu, which read-only viewers also get, with Archive and Delete only for writers.
- Mockup approved on 2026-11-01, with these decisions: the margin gives way before the document drawer, and a drag never squeezes the neighbouring panel; the margin's handle moves to the document drawer's right edge while it is open; the outline rail reuses `OutlineRail` and `useOutline` (whose label lookup reads `[data-kind]` in place of `.accordion[data-kind]`), shows from three headings, and hides on a phone; in cover mode the document drawer has no resize handles and the ticket drawer under it is inert; cover and phone open with a reveal from the right edge (280 ms, 180 ms to close); the phone sheet keeps the ticket sheet's geometry; the selected row is accent-soft with an accent icon and kind, with no row dividers; after adding a document, focus goes to its new row and it does not open; tooltips name their key in plain text; in cover mode the field keys close the covering document first; `c` and Alt+arrows count as write keys, so a viewer without write access does not see them in the modal; `l` opens the labels popover; the number hint on rows is hidden on touch screens.
- No context menu entry: the rows, the header button and the keys cover opening a document.
