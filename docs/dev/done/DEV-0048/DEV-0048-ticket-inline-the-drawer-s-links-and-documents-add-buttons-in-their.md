---
title: Inline the drawer's Links and Documents add buttons in their headings
type: feature
priority: Low
reporter: lioneil
labels: [Quality of Life]
points: 2
sprint: SPRINT-0001
created: 2026-11-01T10:11:34+08:00
updated: 2026-11-01T11:22:36+08:00
resolved: 2026-11-01T11:22:36+08:00
rank: 124928
---

Move the ticket drawer's "Add link" and "Add document" buttons up into their section headings, as a small `+ Add` button beside the count, and set the empty-state lines in italics.

```
Links 0 [+ Add]
No links yet. (italic)

Documents 1 [+ Add]
[icon] Spec  DEV-0010-spec-sprints.md                  [copy] [chevron]
```

### Need / Pain / Gain

The Links and Documents sections in the drawer (`web/src/components/ticket/ItemDetail.vue`, `TicketLinks.vue`) each end with a full-size "Add link" or "Add document" button on its own row. The rows take vertical space in every drawer, push the Comments section down, and the button sits after the list, so with several documents it scrolls away from the heading it belongs to.

### Business Value

The drawer gets shorter and calmer, and adding a link or document is one click from the section heading however long the list is.

### User Story

As someone editing a ticket in the drawer, I want the add action next to the Links and Documents headings, so that I can add one without scrolling past the list and the sections take less room.

### Acceptance Criteria

1. [x] **Given** the board may write, **then** the Links heading reads `Links <count>` followed by a small `+ Add` button on the same line, and the Documents heading reads `Documents <count>` followed by the same button.
2. [x] The full-width "Add link" and "Add document" rows under the sections are gone.
3. [x] **When** the user clicks the Links `+ Add`, **then** the add-link panel opens under the heading as it does today, with focus in its search field, and the button reports `aria-expanded="true"` while the panel is open. A second click closes the panel.
4. [x] **When** the user clicks the Documents `+ Add`, **then** the Add document modal opens with focus in its New document type field.
5. [x] The empty states "No links yet." and "No documents yet." are set in italics.
6. [x] Each `+ Add` button has an accessible name that says what it adds ("Add link", "Add document"), and is reachable by Tab and operable with Enter and Space.
7. [x] **Given** a viewer without write access, **then** no `+ Add` button shows, and the sections show as they do today.

### Feature checklist

#### Settings entry

N/A: the change moves an existing button and adds nothing to configure.

#### Keyboard shortcut

N/A: adding a link or a document has no shortcut today, and this change keeps it that way.

#### Context menu entry

N/A: the drawer's context menu already holds the ticket's actions, and moving a button changes nothing in it.

#### Keyboard navigation

Each `+ Add` button is a Tab stop right after its heading, ahead of the section's rows. Enter or Space on the Links button opens the add-link panel and moves focus into its search field; Escape or Cancel closes the panel and returns focus to the `+ Add` button. Enter or Space on the Documents button opens the Add document modal, and closing the modal returns focus to the button.

#### Accessibility

The buttons are native buttons. Their visible text is "Add", and their accessible names are "Add link" and "Add document", so a screen reader hears what each adds. The Links button carries `aria-expanded` and `aria-controls` for the panel, as the old button did. Focus rings use the board's `--focus-width` and `--focus-offset`. The italic empty state keeps `--text-dim`, which meets contrast in both themes. Nothing new animates.

#### Components and styling

It reuses the `Button` control at its smallest size with `IconPlus`, and the existing `kd-sec` heading. `SectionAddRow` is removed if nothing else uses it. The add-link trigger moves from `TicketLinks` into the heading, so `TicketLinks` exposes its open state or takes the trigger through a slot. Mockup: `progress/mockup/`, open `index.html#/board` and a ticket's drawer, approved by the user before the Vue change starts.

#### Responsive layout

At 1440 px and at 390 px the button stays on the heading line, right after the count. No sideways scroll at either width.

#### Read-only board

A viewer without write access sees no `+ Add` button. The server's refusal of link and document writes is unchanged.

#### Empty, loading and error states

The empty-state copy stays "No links yet." and "No documents yet.", now italic. Loading and error states and toasts are unchanged.

#### Live updates

Unchanged: links and documents added from the CLI, an agent or another browser appear in the sections as today, and the count in the heading updates with them.

#### CLI, MCP and API parity

Browser only: the change is the drawer's layout. `diskette link` and `diskette doc` already cover the actions.

#### Documentation

N/A: no `--help`, README or wiki page describes the drawer's add buttons.

### Out of Scope

- The add-link panel and the Add document modal themselves.
- The Comments section, which has no add button.
- The document row's layout (icon, kind, file name, copy button, chevron).

### Additional Information

- Related: DEV-0016 (ticket editing in the drawer).
- Open questions: none.
