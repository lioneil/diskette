---
title: Create, archive and delete epics from the Planning page's Epics card
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
parent: DEV-0017
sprint: SPRINT-0005
created: 2026-11-08T23:52:04+08:00
updated: 2026-11-15T16:29:21+08:00
links: {relates: [DEV-0146]}
rank: 18563
---

The Planning page's Epics card creates, archives and deletes epics and adds a ticket to an epic, so epics are managed where they are planned. Follows DEV-0146. Requested by the user on 2026-11-08.

### Need / Pain / Gain

An epic is created today as any ticket, with the New ticket modal and its type set to epic, and archived or deleted from its drawer's menu. The Epics card shows epics but offers no way to make or remove one, or to add a ticket under one.

### Business Value

The card becomes the one place to manage epics: create one when a larger piece of work starts, add tickets under it, and retire it when it is over.

### User Story

As someone planning a sprint, I want to create, archive and delete epics and add tickets to them from the Epics card, so that I manage epics without leaving the Planning page.

### Acceptance Criteria

1. [ ] **Given** the board may write, the card's header has a "New epic" button that opens the New ticket modal with the type set to epic and no sprint; the new epic appears in the card.
2. [ ] Each epic has a menu, from its more button, a right click, the Menu key or Shift+F10, holding: Open, Show only its tickets, Add a ticket, Copy link, Archive, and Delete permanently in the danger color.
3. [ ] Add a ticket opens the New ticket modal with its Parent field set to the epic (the field DEV-0114 adds); the new ticket appears under the epic.
4. [ ] Archive asks "Archive DEV-0094? Its 26 tickets keep it as their epic.", and once confirmed archives the epic, which leaves the card, and toasts "Archived DEV-0094".
5. [ ] Delete permanently is enabled only for an epic with no tickets; with tickets it is disabled with the reason "Move its tickets to another epic first". Once confirmed it deletes the epic and toasts "Deleted DEV-0094".
6. [ ] Editing an epic's title, description or fields is Open, which shows it in the ticket drawer.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

Shift+N on the Planning page opens New epic; N keeps opening Plan a sprint. Checked against `web/src/composables/useShortcutTable.js` and the browser's keys: Shift+N is free. The Keyboard shortcuts modal's "On the Planning page" group gains the row, marked as needing write access.

#### Context menu entry

The epic menu in criterion 2, built on `DropMenu` like the Planning row menu, with `IconExternalLink`, `IconColumns3`, `IconPlus`, `IconLink`, `IconArchive` and `IconTrash2`.

#### Keyboard navigation

"New epic" is in Tab order at the card's header. On a focused epic, the Menu key or Shift+F10 opens its menu, the arrows move, Enter runs an item and Escape returns focus to the epic. After Archive or Delete, focus goes to the next epic, else the previous one, else "New epic".

#### Accessibility

The menu button is named "Actions for DEV-0094". The disabled Delete keeps its reason as a tooltip and in its accessible description. Each toast is announced. Contrast and focus rings use the board's tokens in both themes.

#### Components and styling

No new component: the header button is `Button`, the menu `DropMenu`, the dialogs the shared confirm dialog, and the modal the New ticket modal with a preset type and parent.

#### Responsive layout

The same actions in the card's side sheet and its 390 px bottom sheet; the menu opens as a bottom sheet on a phone.

#### Read-only board

A viewer sees no New epic, no menu actions past Open, Show only its tickets and Copy link; the server refuses the writes.

#### Empty, loading and error states

"No epics yet." gains the New epic button for a writer. A refused write toasts the server's message and leaves the card as it was.

#### Live updates

An epic created, archived or deleted from the CLI, an agent or another browser joins or leaves the card without a reload.

#### CLI, MCP and API parity

`diskette new --type epic`, `diskette new --parent`, `diskette delete` and `delete --hard`, with the same MCP tools and `/api/v1` routes; deleting an epic that has tickets is refused by the domain with the message in criterion 5.

#### Bulk operations

N/A: one epic at a time.

#### Documentation

The Keyboard shortcuts modal's new row.

### Out of Scope

- Moving tickets between epics from the card.
- Dragging rows onto an epic.

### Additional Information

- Blocked by DEV-0114, which adds the New ticket modal's Parent field and `parent` on `POST /api/v1/tickets`.
