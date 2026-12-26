---
title: Save filters as named views
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-12-26T11:35:38+08:00
updated: 2026-12-26T11:35:38+08:00
---

### Goal

**As someone who switches between the same few filters every day**, _I want to save a set of filters under a name_, **so that** _I can get back to it with one pick_.

### Need / Pain / Gain

The Board, the Planning page and the Tickets page each remember their last filters and sort in the browser. Going from "my bugs" to "everything in review" and back means setting each filter again.

### Business Value

Daily questions such as "what is mine" take one pick, and a team can share the same answer.

### Feature checklist

#### Settings entry

N/A: views are managed in their own menu.

#### Keyboard shortcut

None of its own. Views are listed in the command palette, so Ctrl+Shift+P and the name opens one.

#### Context menu entry

N/A

#### Keyboard navigation

The Views menu follows the other menus: arrows, Enter, Escape, and focus back on its button.

#### Accessibility

The button's name has the open view, such as "View: My bugs". A change to its filters is told in words, "edited".

#### Components and styling

The shared menu beside the filters, with Save as, Rename and Delete, and the shared dialog for the name.

#### Responsive layout

At 390 px the menu is a bottom sheet, as the filter menus are.

#### Read-only board

A viewer can open shared views and keep views of their own in the browser, and cannot change shared ones.

#### Empty, loading and error states

With no views, the menu says what one is for and offers Save as. A filter that names a removed label or person is kept and shown as unknown.

#### Live updates

A shared view changed elsewhere updates the menu. An open view keeps the filters on screen until it is picked again.

#### CLI, MCP and API parity

`diskette list --view NAME` prints the tickets of a shared view, and the API and MCP search take the same name.

#### Bulk operations

N/A

#### Documentation

A section on the Boards page of the wiki guide, and the help of `diskette list`.

### Out of Scope

- Views across several projects.
- Showing two views side by side.

### Additional information

- Source: the user's list for v1.0.0 and after, 2026-12-26.
- Design: a mockup is approved before the UI is built.
- Related: DEV-0207 (sort direction).
- Open questions: where a shared view is stored, such as `.diskette/config.yml` or a file of its own, and whether one view covers the Board and the Tickets page alike.
