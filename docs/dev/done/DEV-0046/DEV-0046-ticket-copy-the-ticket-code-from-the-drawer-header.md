---
title: Copy the ticket code from the drawer header
type: feature
priority: Low
assignee: lioneil
reporter: lioneil
labels: [Quality of Life]
points: 1
sprint: SPRINT-0001
created: 2026-11-01T01:09:14+08:00
updated: 2026-11-01T01:40:32+08:00
resolved: 2026-11-01T01:40:32+08:00
rank: 122880
---

Add a copy button right after the ticket code in the ticket drawer's header, so the code can be copied in one click. Requested in chat on 2026-11-01, with a screenshot marking the spot beside `DEV-0022`.

### Need / Pain / Gain

The code is the handle a ticket is referred by in commits, branches, chat and the CLI. Today it is copied by selecting the header text, which is fiddly. The header already has buttons that copy the file path and the link, but none for the code itself.

### Business Value

The code is the most copied thing on the board. One click saves a small, frequent annoyance.

### User Story

As someone writing a branch name, a commit or a chat message about a ticket, I want to copy its code from the drawer in one click, so that I do not have to select the text by hand.

### Acceptance Criteria

1. [x] **Given** a ticket is open in the drawer, **when** the user clicks the copy button beside its code, **then** the clipboard holds the code (for example `DEV-0022`), the button shows a check for a moment, and a toast says `Copied DEV-0022`.
2. [x] The button is the existing `CopyButton` component, placed directly after the code text, with the file path and link buttons staying at the right of the header.
3. [x] When the clipboard is refused, the warning toast shows the code so it can be copied by hand, as the other copy buttons do.
4. [x] The button is reachable with Tab and runs with Enter or Space, and it has an accessible name.

### Feature checklist

#### Settings entry

N/A: there is nothing to configure.

#### Keyboard shortcut

N/A: the copy link and copy path buttons beside it have no shortcut either; the button is reached with Tab.

#### Context menu entry

N/A: the button is part of the drawer header, which has no context menu.

#### Keyboard navigation

The button comes in the Tab order right after the type glyph and code, before the copy path button. Enter or Space copies. Focus stays on the button.

#### Accessibility

`aria-label` "Copy the ticket code" and `title` "Copy code". The check icon and the toast confirm the copy; the toast is announced as the other copy toasts are. Focus ring and colors come from Gesso's icon button in both themes.

#### Components and styling

Reuses `CopyButton` (`web/src/components/controls/CopyButton.vue`) at the `xs` size with a 14px icon, smaller than the path and link buttons so it matches the code's text, and `useCopy` for the clipboard and toast. The code text stops taking the spare width, so the button sits beside it and the header's right buttons keep their place. The user's screenshot and the DEV-0022 mockup, approved on 2026-11-01, are the design.

#### Responsive layout

The same at 1440 px and 390 px: the code and its button fit in the header on a phone.

#### Read-only board

Shown to every viewer; copying reads nothing from the server.

#### Empty, loading and error states

Shown as soon as the ticket loads, like the other copy buttons. Success toast: `Copied DEV-0022`. Failure toast: `Cannot reach the clipboard: DEV-0022`.

#### Live updates

N/A: a ticket's code does not change while it is open.

#### CLI, MCP and API parity

N/A: browser only. The CLI and MCP already print the code.

#### Documentation

None: the button explains itself with its title.

### Out of Scope

- A keyboard shortcut or command palette entry for copying the code.

### Additional Information

- Design: the screenshot shared in chat on 2026-11-01.
- Related: DEV-0022 (same drawer header, same branch).
- Open questions: none.
