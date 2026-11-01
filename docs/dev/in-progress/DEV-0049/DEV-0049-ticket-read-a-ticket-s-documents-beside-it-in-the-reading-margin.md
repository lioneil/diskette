---
title: Read a ticket's documents in a drawer stacked beside it
type: feature
priority: Medium
reporter: lioneil
labels: [Quality of Life]
points: 5
created: 2026-11-01T11:24:00+08:00
updated: 2026-11-01T11:28:16+08:00
sprint: SPRINT-0001
---

Let a ticket's Spec, Plan or any other document open in a second drawer, stacked between the ticket drawer and the reading margin. A new icon on each document row opens it with one animation at a comfortable reading width, so the document and the ticket sit side by side and the reading margin keeps its place.

### Need / Pain / Gain

Documents open today as accordions inside the drawer (`web/src/components/document/DocSection.vue`). A long spec then pushes the ticket's description, links and comments out of view, and the drawer's column is sized for the ticket, not for reading. The reading margin (DEV-0022, `useDrawerSize`, `diskette.drawer.margin`) sets where the reading column sits on a wide screen, and stays. A document drawer between the ticket and the margin puts the document at that reading position and keeps the ticket in view beside it.

### Business Value

Specs and plans are the longest things read on the board. Reading them beside the ticket they belong to, at a line length meant for reading, makes review faster and keeps the ticket's fields and comments one glance away.

### User Story

As someone reviewing a ticket's spec or plan, I want to open the document beside the ticket at a comfortable reading width, so that I can read it without losing the ticket.

### Acceptance Criteria

1. [ ] **Given** a ticket with documents is open on a screen wide enough for both, **then** each document row shows a "Read beside the ticket" icon button next to its copy button.
2. [ ] **When** the user clicks it, **then** a document drawer opens with one animation between the ticket drawer and the reading margin, and the ticket drawer slides left to make room. The document drawer holds a header with the kind, file name, copy path, open file and close buttons, and the rendered document below it, scrolling on its own.
3. [ ] The document drawer opens at a comfortable reading width (about 70 characters of body text). Its left edge is a resize handle, like the ticket drawer's, and its width is remembered under its own key. The reading margin keeps its width and position.
4. [ ] When the window runs short of room for the ticket drawer, the document drawer, the margin and the board's gap, the margin gives way first, then the document drawer narrows to its minimum (about 420 px). The margin returns to its saved width when the document drawer closes.
5. [ ] **When** the user closes the document drawer (its close button, Escape inside it, or the row's icon again), **then** it animates closed, the ticket drawer slides back, and focus returns to the row's icon.
6. [ ] **Given** a document is open, **when** the user clicks another document's icon, **then** the document drawer shows that document without animating again, and the open document's row shows its icon pressed.
7. [ ] The open document is named in the address (for example `?read=<path>`), so a reload or a shared link opens it again; opening another ticket closes the document drawer.
8. [ ] On a phone, and in a window too narrow for the ticket drawer and the document drawer at their minimums, the icon is hidden and documents open as accordions as today.
9. [ ] With reduced motion, the drawers change place at once, with no animation.

### Feature checklist

#### Settings entry

N/A in the Settings modal: the document drawer's width is set by dragging its handle, like the ticket drawer and the margin. It is kept in browser storage under a new key, `diskette.drawer.document` (default: the reading width). `diskette.drawer.width` and `diskette.drawer.margin` are untouched.

#### Keyboard shortcut

None proposed: the document drawer opens from a document row, and Escape inside it closes it. To be confirmed against the board's shortcuts at the mockup review.

#### Context menu entry

To be decided at the mockup review: the drawer's context menu could gain "Read <kind> beside the ticket" for each document.

#### Keyboard navigation

The row's icon is a Tab stop between the file name and the copy button. Enter or Space opens the document drawer and moves focus to its heading; Tab moves through its header buttons and into the document. Escape inside it closes it and returns focus to the row's icon. Its resize handle takes the same arrow, Shift+arrow, Home and End steps as the ticket drawer's.

#### Accessibility

The icon is a toggle button with `aria-pressed` and the name "Read <kind> beside the ticket". The document drawer is a `region` labelled by its document's name. Opening and closing are announced through the board's polite live region. Focus rings use `--focus-width` and `--focus-offset`. Text in the document drawer meets contrast in both themes. Reduced motion removes the animation.

#### Components and styling

Proposed split, settled with the mockup: the drawers become a stack that shares one width calculation. `useDrawerSize` grows into a stack of three panels (ticket, document, margin) with one clamp and the give-way order above; a `DrawerPanel.vue` shell holds a panel and its resize handle, used by both drawers; `DocumentDrawer.vue` holds the document's header and body; a shared `useDocumentDrawer` composable knows which document is open, with open, close and toggle. The file fetch moves out of `useDocumentFile` into a small composable both `DocSection` and `DocumentDrawer` use. It reuses `Markdown`, `OutlineRail`, `CopyButton`, `Button` and the Lucide icons. Mockup: `progress/mockup/`, approved before the Vue work starts.

#### Responsive layout

At 1440 px the ticket drawer (480 px) and a document drawer of about 680 px sit side by side with the board's gap kept, and the margin gives way if it must. Below the width both drawers need at their minimums, the icon is hidden. At 390 px the drawer is a bottom sheet and there is no margin, so the icon is hidden. No sideways scroll.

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
- Changing how the accordion rows work when the document drawer is not used.

### Additional Information

- Related: DEV-0022 (the reading margin), DEV-0048 (the Documents heading).
- Spec-driven nudge, proposed for the mockup review: the empty Documents state invites a spec ("No spec yet." with an "Add a spec" button that opens the Add document modal with Spec chosen), and the Spec row leads the list.
- Open questions for the mockup review: the icon's exact glyph; whether the drawer's context menu gains an entry; whether a keyboard shortcut is wanted; the spec-driven empty state.
