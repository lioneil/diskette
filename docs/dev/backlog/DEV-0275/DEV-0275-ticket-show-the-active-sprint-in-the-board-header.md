---
title: Show the active sprint in the Board header
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
sprint: SPRINT-0011
created: 2026-12-25T13:43:29+08:00
updated: 2026-12-25T13:43:53+08:00
---

### Goal

**As someone working the current sprint on the board**, _I want the Board header to name the active sprint beside the title_, **so that** _I can see which sprint I am looking at without opening anything_.

### Need / Pain / Gain

While a sprint is active, the Board shows only its tickets, yet nothing on the page says which sprint that is. The header (`web/src/components/board/BoardToolbar.vue`) shows "Board" and the ticket count. The app bar has the sprint as an icon only (`SprintChip.vue`), whose code and name are in its tooltip and its popover. The cards stopped showing the sprint in DEV-0252.

### Business Value

The Board says what it is showing, so a screenshot, a shared screen or a board opened in the morning is clear at a glance.

### Acceptance Criteria

1. [ ] **Given** sprints are on and a sprint is active, **when** the Board opens, **then** its header shows the title, the sprint's code, the sprint's name and the ticket count, in that order of importance.
2. [ ] **Given** no sprint is active, or sprints are off, **then** the header shows the title and the ticket count, as today.
3. [ ] **Given** a filter or a search, **then** the count still reads "N of M tickets", as today.
4. [ ] **Given** a sprint name too long for the row, **then** the name is cut with an ellipsis and its full text is in a tooltip, while the title, the code and the count stay whole.
5. [ ] The header matches the mockup the user approved.

### Feature checklist

#### Settings entry

N/A: it follows the project's sprints setting through `useBoardSprint`.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Unchanged, unless the approved design makes the sprint a control. Then it takes a place in the Tab order after the title, with Enter and Space.

#### Accessibility

The `h1` stays "Board". The code, the name and the count are read as separate parts, and any separator drawn between them is hidden from a screen reader. Only the count stays in the polite live region, so a sprint is not read again each time a filter changes. Text meets the contrast rules in every theme.

#### Components and styling

- The user's sketch of 2026-12-25 puts the parts in one gray line with bars between them: `Board | SPRINT-0011 | Wiki reading and release fixes | 18 tickets`. It fixes the content and the order. The user asked for a better design than the bars, made with the `frontend-design` skill.
- Start with that skill and make two or three static mockups with real content, within the board's own type, tokens and themes. Weigh how the code, the name and the count differ in weight. The user picks one before the build.
- Reuse `PageHeader`, `PageHeaderTitle`, `SearchHeader` and `useBoardSprint`. The part that shows the sprint is its own component.
- The Planning and Tickets headers use the same `PageHeaderTitle` and must look the same as before.

#### Responsive layout

At 1440 px the parts are on the title's row. The header also holds the search button, the filter menus and the sort, so the sprint's name gives way first as the row narrows. The mockup shows the 940 px layout, where the menus take their own line, and 390 px, with no sideways page scroll.

#### Read-only board

The same for a viewer without write access.

#### Empty, loading and error states

Until the project's settings and sprints load, the header shows no sprint, and its arrival does not move the title. If the sprints fail to load, the header stays as it is with no sprint.

#### Live updates

A sprint started, completed or renamed from the CLI, an agent or another browser changes the header without a reload, because it reads the shared sprints.

#### CLI, MCP and API parity

Browser only: `diskette sprint show current` and the MCP tool `sprint_current` already name the sprint.

#### Bulk operations

N/A

#### Documentation

The README's Board screenshots, if the header in them is out of date.

### Out of Scope

- The app bar's sprint button and its popover.
- The sprint's points, days left and goal, which the popover shows.
- The Planning and Tickets headers.

### Additional information

- Source: the user's request on 2026-12-25, with a sketch of the header: "obviously, you should improve it via the frontend design skill".
- Design: mockup needed, as above.
- Related: DEV-0162 (the Board shows only the active sprint), DEV-0252 (the cards' sprint label), DEV-0258 (the tab title).
- Open questions: whether the sprint's name opens the details that the app bar's button opens. The mockup round settles it.
