---
title: Create, archive and delete epics from the Planning page's Epics card
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 8
parent: DEV-0017
sprint: SPRINT-0005
created: 2026-11-08T23:52:04+08:00
updated: 2026-11-18T11:09:25+08:00
links: {relates: [DEV-0146]}
rank: 18563
resolved: 2026-11-18T11:09:25+08:00
---

The Planning page's Epics card archives and deletes epics and adds a ticket to an epic, so epics are managed where they are planned. Follows DEV-0146, which builds the card's New epic button and Shift+N. Requested by the user on 2026-11-08.

### Need / Pain / Gain

An epic is created today as any ticket, with the New ticket modal and its type set to epic, and archived or deleted from its drawer's menu. The Epics card shows epics but offers no way to remove one, or to add a ticket under one. DEV-0146 builds the card's New epic button and Shift+N.

### Business Value

The card becomes the one place to manage epics: add tickets under one, and retire it when it is over. DEV-0146 covers creating one.

### User Story

As someone planning a sprint, I want to archive and delete epics and add tickets to them from the Epics card, so that I manage epics without leaving the Planning page.

### Acceptance Criteria

1. Removed 2026-11-17: DEV-0146 builds the card's New epic button and Shift+N.
2. [x] Each epic has a menu, from its more button, a right click, the Menu key or Shift+F10, holding: Open, Show only its tickets, New ticket in this epic, Copy link, Archive, and Delete permanently in the danger color.
3. [x] New ticket in this epic opens the New ticket modal with its Epic field set to the epic (the field DEV-0114 adds); the new ticket appears under the epic.
4. [x] Archive asks "Archive DEV-0094? Its 26 tickets keep it as their epic.", and once confirmed archives the epic, which leaves the card, and toasts "Archived DEV-0094".
5. [x] Delete permanently is enabled only for an epic with no tickets; with tickets it is disabled with the reason "Move its tickets to another epic first". Once confirmed it deletes the epic and toasts "Deleted DEV-0094".
6. [x] Editing an epic's title, description or fields is Open, which shows it in the ticket drawer.
7. [x] Added 2026-11-18: with a search or filters that match nothing, the Planning page shows no "No tickets match" block above the groups; each group with rows says it.
8. [x] Added 2026-11-18: every field of the New ticket modal, select or text, keeps a line for its hint or error, so the rows are evenly spaced and nothing moves when an error appears.
9. [x] Added 2026-11-18: the ticket drawer's outline rail lists its headings in the shared drop menu, rows as tight as every other menu's.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

None new. DEV-0146 builds the card's New epic button and Shift+N.

#### Context menu entry

The epic menu in criterion 2, built on `DropMenu` like the Planning row menu, with `IconExternalLink`, `IconFunnel`, `IconPlus`, `IconLink`, `IconArchive` and `IconTrash2`.

#### Keyboard navigation

On a focused epic, the Menu key or Shift+F10 opens its menu, the arrows move, Enter runs an item and Escape returns focus to the control that opened the menu: the epic, or its actions button for the button and a right click. After Archive or Delete, focus goes to the next epic, else the previous one, else the card's + button named "New epic" (DEV-0146).

#### Accessibility

The menu button is named "Actions for DEV-0094". The disabled Delete keeps its reason as a tooltip and in its accessible description. Each toast is announced. Contrast and focus rings use the board's tokens in both themes.

#### Components and styling

One new component, `PlanningEpicMenu.vue`, the epic menu's `DropMenu`, built as `PlanningRowMenu.vue` is, with the composables `usePlanningEpicMenu.js`, `usePlanningEpicGestures.js` and `useDropMenuHandle.js`. The actions button is `OverflowButton`, the dialogs the shared confirm dialog, and the modal the New ticket modal with a preset parent (DEV-0146 adds the modal's presets).

#### Responsive layout

The same actions in the card's side sheet and its 390 px bottom sheet; the menu opens as a bottom sheet on a phone.

#### Read-only board

A viewer sees no menu actions past Open, Show only its tickets and Copy link; the server refuses the writes.

#### Empty, loading and error states

A refused write toasts the server's message and leaves the card as it was.

#### Live updates

An epic created, archived or deleted from the CLI, an agent or another browser joins or leaves the card without a reload.

#### CLI, MCP and API parity

`diskette new --parent`, `diskette delete` and `delete --hard`, with the same MCP tools and `/api/v1` routes; deleting an epic that has tickets is refused by the domain with the message in criterion 5.

#### Bulk operations

N/A: one epic at a time.

#### Documentation

None: DEV-0146 adds the Keyboard shortcuts modal's New epic row.

### Out of Scope

- The New epic button and Shift+N: DEV-0146.
- Moving tickets between epics from the card.
- Dragging rows onto an epic.

### Additional Information

- Blocked by DEV-0114, which adds the New ticket modal's Parent field and `parent` on `POST /api/v1/tickets`.
