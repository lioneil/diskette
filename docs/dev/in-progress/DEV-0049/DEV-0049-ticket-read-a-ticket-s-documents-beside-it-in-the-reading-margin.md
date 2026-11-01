---
title: Read a ticket's documents beside it in the reading margin
type: feature
priority: Medium
reporter: lioneil
labels: [Quality of Life]
points: 5
created: 2026-11-01T11:24:00+08:00
updated: 2026-11-01T11:24:06+08:00
sprint: SPRINT-0001
---

Let a ticket's Spec, Plan or any other document open in the drawer's reading margin, beside the ticket. A new icon on each document row widens the margin, with one animation, to a comfortable reading width, so the document and the ticket sit side by side.

### Need / Pain / Gain

Documents open today as accordions inside the drawer (`web/src/components/document/DocSection.vue`). A long spec then pushes the ticket's description, links and comments out of view, and the drawer's column is sized for the ticket, not for reading. The reading margin (DEV-0022, `useDrawerSize`, `diskette.drawer.margin`) already reserves space to the right of the drawer, but it is empty. Using that space for the document keeps the ticket in view while the spec is read.

### Business Value

Specs and plans are the longest things read on the board. Reading them beside the ticket they belong to, at a line length meant for reading, makes review faster and keeps the ticket's fields and comments one glance away.

### User Story

As someone reviewing a ticket's spec or plan, I want to open the document beside the ticket at a comfortable reading width, so that I can read it without losing the ticket.

### Acceptance Criteria

1. [ ] **Given** a ticket with documents is open on a screen wide enough for both, **then** each document row shows a "Read beside the ticket" icon button next to its copy button.
2. [ ] **When** the user clicks it, **then** the reading margin widens with one animation to the reading width, the drawer moves left with it, and the document opens in the margin: a header with the kind, file name, copy path, open file and close buttons, and the rendered document below it, scrolling on its own.
3. [ ] The reading width is a comfortable line length (about 70 characters of body text), clamped so the drawer keeps at least its minimum width and the board keeps its gap. The handle between the drawer and the pane resizes the pane while it is open, and that width is remembered apart from the empty margin's width.
4. [ ] **When** the user closes the pane (its close button, Escape inside it, or the row's icon again), **then** the margin animates back to the width it had before, and focus returns to the row's icon.
5. [ ] **Given** a document is open in the pane, **when** the user clicks another document's icon, **then** the pane shows that document without animating again, and the row of the open document shows its icon pressed.
6. [ ] The open document is named in the address (for example `?read=<path>`), so a reload or a shared link opens it again; opening another ticket closes the pane.
7. [ ] On a phone, and in a window too narrow for both, the icon is hidden and documents open as accordions as today.
8. [ ] With reduced motion, the margin changes width at once, with no animation.

### Feature checklist

#### Settings entry

N/A in the Settings modal: the pane's width is set by dragging its handle, like the drawer and the margin. It is kept in browser storage under a new key, `diskette.drawer.reader` (default: the reading width), so the empty margin's `diskette.drawer.margin` is untouched.

#### Keyboard shortcut

None proposed: the pane opens from a document row, and Escape inside the pane closes it. To be confirmed against the board's shortcuts at the mockup review.

#### Context menu entry

To be decided at the mockup review: the drawer's context menu could gain "Read <kind> beside the ticket" for each document.

#### Keyboard navigation

The row's icon is a Tab stop between the file name and the copy button. Enter or Space opens the pane and moves focus to the pane's heading; Tab moves through the pane's header buttons and into the document. Escape inside the pane closes it and returns focus to the row's icon. The resize handle keeps the existing arrow, Shift+arrow, Home and End steps.

#### Accessibility

The icon is a toggle button with `aria-pressed` and the name "Read <kind> beside the ticket". The pane is a `region` labelled by its document's name. Opening and closing are announced through the board's polite live region. Focus rings use `--focus-width` and `--focus-offset`. Text in the pane meets contrast in both themes. Reduced motion removes the animation.

#### Components and styling

Proposed split, settled with the mockup: `ReadingPane.vue` (the header and the rendered document), a shared `useReadingPane` composable (which document is open, open, close, toggle, and the animated width target), and a `DrawerMargin.vue` that draws either the empty margin or the pane, in place of today's `::after` strip. The file fetch moves out of `useDocumentFile` into a small composable both `DocSection` and `ReadingPane` use. It reuses `Markdown`, `OutlineRail`, `CopyButton`, `Button` and the Lucide icons. Mockup: `progress/mockup/`, approved before the Vue work starts.

#### Responsive layout

At 1440 px the drawer (480 px) and a reading pane of about 680 px sit side by side with the board's gap kept. Below the width both need, the icon is hidden. At 390 px the drawer is a bottom sheet and there is no margin, so the icon is hidden. No sideways scroll.

#### Read-only board

The same for a viewer without write access: reading a document never writes.

#### Empty, loading and error states

Loading shows the skeleton lines the accordion uses. A file that fails to load shows the accordion's warning note with its message. An empty file shows "This file is empty." No toast: the pane opening is the feedback.

#### Live updates

When the open document's file changes from the CLI, an agent or another browser, the pane reloads it in place and keeps the scroll position when it can. When the document is removed, the pane closes and says so in the live region.

#### CLI, MCP and API parity

Browser only: reading layout has no CLI or MCP equivalent, and the files are already served at `/files/`.

#### Documentation

N/A: no `--help`, README or wiki page describes the drawer's layout.

### Out of Scope

- Editing a document in the pane.
- Opening a document that belongs to another ticket.
- Changing how the accordion rows work when the pane is not used.

### Additional Information

- Related: DEV-0022 (the reading margin), DEV-0048 (the Documents heading).
- Open questions for the mockup review: the icon's exact glyph; whether the drawer's context menu gains an entry; whether a keyboard shortcut is wanted.
