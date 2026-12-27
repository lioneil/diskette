---
title: Mention a teammate from a dropdown
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, web]
points: 5
created: 2026-12-27T00:45:34+08:00
updated: 2026-12-27T15:49:09+08:00
sprint: SPRINT-0012
resolved: 2026-12-27T15:49:09+08:00
---

### Goal

**As someone writing a comment or a description on the board**, _I want to type `@` and pick a teammate from a list_, **so that** _I can name them without knowing the exact handle_.

### Need / Pain / Gain

A comment can already name a member as `@handle`, and `checkHandle` in `internal/domain` refuses a comment that names a handle the team does not have. On the board, the writer has to remember each handle, and finds a mistake only after pressing Post.

### Business Value

People and agents are named correctly the first time, so a comment is not refused for a mistyped handle.

### Acceptance Criteria

1. [x] **Given** the cursor is in the comment editor or the description editor, **when** the user types `@` at the start of the text or after a space or an opening bracket, **then** a list of the team's members opens at the cursor, each with an avatar, a name and a handle, and agents marked as agents.
2. [x] **Given** the list is open, **when** the user types more letters, **then** it keeps the members whose handle or name contains them, and it closes when nobody matches.
3. [x] **Given** the list is open, **when** the user presses Enter or Tab, or presses a member, **then** the text typed after `@` is replaced by that member's `@handle` and a space.
4. [x] The list opens on the Visual tab and on the Markdown tab, and never inside a code span, a code block or an email address, which is where `mentions` in `internal/domain/comments.go` reads no mention.
5. [x] The saved text is plain `@handle`, the same as the CLI and MCP write.
6. [x] The list is mocked up and agreed before it is built.
7. [x] A `@handle` on the team reads in the link color, in the Visual tab and in saved descriptions and comments. A handle that is not on the team stays plain.

### Feature checklist

#### Settings entry

N/A: there is nothing to configure.

#### Keyboard shortcut

`@` opens the list while an editor has the focus. The Keyboard shortcuts modal gets its row beside the other editor keys.

#### Context menu entry

N/A: the list belongs to the text being typed.

#### Keyboard navigation

The focus stays in the text. Up and Down move through the list, Enter and Tab pick, and Escape closes the list and leaves the edit open. A second Escape leaves the edit as it does today.

#### Accessibility

The text is linked to the list with `aria-controls` and `aria-activedescendant`, the list is a listbox named Team members, and the number of matches is announced. Contrast holds in every theme.

#### Components and styling

Reuses the shared Markdown editor from DEV-0035, `Avatar.vue` and the popover's placement. New: the list of members. The mockup was approved on 2026-12-27.

#### Responsive layout

At 1440 px the list slides or flips to stay in the window. At 390 px it stays above the on-screen keyboard, with no sideways page scroll.

#### Read-only board

N/A: a read-only board has no editor.

#### Empty, loading and error states

The team comes with the board's meta, so nothing loads. A team of one lists that member. No toasts.

#### Live updates

The list shows the team the board holds when it opens.

#### CLI, MCP and API parity

Browser only: the CLI and MCP already accept `@handle`, and `team_list` and `diskette team` list the handles.

#### Bulk operations

N/A: a mention is typed in one text.

#### Documentation

The mentions part of the Teams page of the wiki guide.

### Out of Scope

- Notifying the person who is named.
- Making a mention a chip or something to press.
- Refusing an unknown `@handle` in a description, which is accepted today.
- Completing `[[` or ticket codes.

### Additional information

- Source: the user, on 2026-12-27, while approving the design of DEV-0035.
- Design: a mockup is approved before the UI is built.
- Related: DEV-0035, DEV-0009
- Open questions: none.
