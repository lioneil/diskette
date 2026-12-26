---
title: Add a Comment Sorter to the drawer
type: feature
priority: Medium
reporter: lioneil
points: 3
created: 2026-12-14T15:44:26+08:00
updated: 2026-12-26T10:56:02+08:00
rank: 19873
sprint: SPRINT-0011
assignee: lioneil
resolved: 2026-12-26T10:56:02+08:00
---

### Goal

**As a reader of a ticket's comments**, _I want to switch the Comments section between newest first and oldest first_, **so that** _I can read the latest update at a glance, or follow a long discussion from its first comment_.

### Need / Pain / Gain

Since 2026-12-14 the drawer lists comment threads newest first (`useCommentThreads` in `web/src/composables/useCommentThreads.js` sorts the top comments by `created`, and replies stay oldest first). A long discussion between agents and teammates reads better from its start, and the board has no way to switch back to that order.

### Business Value

Agents and teammates write most of a ticket's comments. A reviewer who can read the latest status at once, or the whole discussion in order, acts on a ticket sooner.

### Feature checklist

#### Settings entry

The Comment Sorter is the setting. The viewer's choice applies to the drawer of every ticket in this browser, and is stored under a new `PREFERENCES` key in `web/src/preferences.js`, `commentOrder: 'diskette.comments.order'`, holding `newest` or `oldest`. The default is `newest`, and a value that cannot be read restores `newest`. The Settings modal gets no row: the choice is made where the comments are.

#### Keyboard shortcut

None. The sorter is one Tab stop in the Comments section header, and a choice between two orders does not earn a drawer key. The Keyboard shortcuts modal is unchanged.

#### Context menu entry

N/A: the drawer's context menu acts on the ticket, and the comment order is a view choice made in the Comments section.

#### Keyboard navigation

The sorter is a button in the Comments section header, after the title and the count, and comes before the first comment in the Tab order. Enter or Space opens its menu with two rows, Newest first and Oldest first; Up and Down move between them, Enter picks one, and Escape closes the menu with focus back on the button. From the closed button, Up and Down change the choice without opening the menu, as the `step` event of `web/src/components/board/SortControl.vue` does for the board's sort. Focus stays on the button after a pick.

#### Accessibility

The button's accessible name gives the current order, for example "Sort comments: newest first". A choice changed from the closed button is announced with the name `SortControl.vue` takes in its `name` prop, set to "Sort comments". The focus ring is the shared `Button`'s. The arrow icon meets contrast in the light, dark, Retro Light and Retro Dark themes. Under reduced motion the menu opens with no animation.

#### Components and styling

- `CommentSorter.vue` in `web/src/components/ticket/` wraps `SortControl.vue` with the two choices, and is placed in the `#actions` slot of the Comments `SectionHeader` in `ItemDetail.vue`, the slot the Documents section uses for its button.
- A `useCommentOrder` composable holds the stored choice, and `useCommentThreads` takes the order as an argument, newest first by default.
- No static mockup: the user reviews the built sorter in its pull request.

#### Responsive layout

At 1440 px the sorter is at the right end of the Comments section header. At 390 px the drawer is full width, the sorter keeps its icon and a short label, its menu opens as a bottom sheet, and nothing scrolls sideways.

#### Read-only board

A viewer with `can_write` false has the sorter too: it changes only this browser's view, so the server has nothing to refuse.

#### Empty, loading and error states

- No comments: the sorter is hidden and the existing "No comments yet" hint shows.
- One thread: the sorter is hidden, since order changes nothing.
- Loading: the sorter appears with the comments.
- Storage that cannot be written keeps the choice until reload, then restores `newest`.
- No toast: a view choice changes no file.

#### Live updates

A comment that arrives from the CLI, an agent or another browser takes its place in the chosen order: at the top under Newest first, at the bottom under Oldest first. A reply joins its thread, oldest first within it. Nothing is saved, so there is no conflict.

#### CLI, MCP and API parity

Browser only: the order is a view preference of this browser. `diskette show`, the MCP ticket tools and `/api/v1/tickets/{code}` keep listing comments in file order, oldest first, since comment files sort by name in chronological order (DEV-0001 spec, Comments).

#### Bulk operations

N/A: the order is one view choice for every drawer, and there is nothing to select.

#### Documentation

None: no `--help`, README or wiki page describes the drawer's comments.

### Out of Scope

- Writing, replying to, editing or deleting comments from the board (DEV-0035).
- Sorting replies within a thread: replies stay oldest first.
- An order per ticket: one choice applies to every drawer.
- A comment order in the CLI, MCP or API.

### Additional information

- Source: the user's request in chat on 2026-12-14, made together with the change that lists comments newest first by default.
- Design: no mockup. On 2026-12-26 the user asked for the build and reviews the result in the pull request.
- Related: DEV-0035 (write, reply to, edit and delete comments from the web board).
- Open questions: none.
