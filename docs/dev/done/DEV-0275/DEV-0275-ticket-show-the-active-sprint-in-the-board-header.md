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
updated: 2026-12-26T02:09:43+08:00
resolved: 2026-12-25T15:23:28+08:00
---

### Goal

**As someone working the current sprint on the board**, _I want the Board header to show the active sprint's code beside the title_, **so that** _I can see which sprint I am looking at without opening anything_.

### Need / Pain / Gain

While a sprint is active, the Board shows only its tickets, yet nothing on the page says which sprint that is. The header (`web/src/components/board/BoardToolbar.vue`) shows "Board" and the ticket count. The app bar has the sprint as an icon only (`SprintChip.vue`), whose code and name are in its tooltip and its popover. The cards stopped showing the sprint in DEV-0252.

### Business Value

The Board says what it is showing, so a screenshot, a shared screen or a board opened in the morning is clear at a glance.

### Acceptance Criteria

1. [x] **Given** sprints are on and a sprint is active, **when** the Board opens, **then** its header shows the title, a chip with the timer icon and the sprint's code, and the ticket count, in that order.
2. [x] **Given** the chip, **when** it is pressed, **then** it opens the same sprint details as the app bar's sprint button: a popover on the chip, or a bottom sheet on a phone.
3. [x] **Given** the chip has focus, **then** Enter and Space open the details, and Escape closes them and returns focus to the chip. Its tooltip and accessible name are those of the app bar's button.
4. [x] **Given** no sprint is active, or sprints are off, **then** the header shows the title and the ticket count, as before.
5. [x] **Given** a filter or a search, **then** the count still reads "N of M tickets", as before.
6. [x] **Given** a sprint name too long for the details' first line, **then** the name wraps and is shown whole, beside the code.
7. [x] The header matches mockup A1, at 1440 px, at 940 px and narrower, and at 390 px with no sideways page scroll, in every theme.

### Feature checklist

#### Settings entry

N/A: it follows the project's sprints setting through `useBoardSprint`.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

The chip is in the Tab order after the title and before the search button. Enter and Space open the details with focus on Open Planning, and Escape returns focus to the chip. Open Planning moves focus to the app bar's sprint button, because the chip leaves the page.

#### Accessibility

The `h1` stays "Board". The chip's accessible name starts with the code it shows. Only the count is in the polite live region, so the sprint is not read again each time a filter changes. Text meets the contrast rules in every theme.

#### Components and styling

- The user chose mockup A1 on 2026-12-25: the title, the code in a clickable chip, and the count. The sprint's name is in the chip's tooltip and in the details it opens.
- `SprintChip.vue` is reused with a new `showCode` prop, which shows the sprint's code after the timer icon in a pill. The user asked for the icon in the chip in review on 2026-12-25. As in the app bar, it takes the warning color once the sprint is late. `Button` draws it with its `solid` variant and `pill` corners.
- The Planning and Tickets headers stay the same.

#### Responsive layout

The title, the chip and the count are on the title's row at every width, and none of them is cut. At 340 px and narrower the chip leaves out its icon, so the search button stays on the row.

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

The Sprints page of the wiki guide, and the README's Board screenshots if the header in them is out of date.

### Out of Scope

- Changes to the app bar's sprint button, and to the sprint details other than the name's wrapping, which was proposed in review and included at sign-off on 2026-12-25.
- The sprint's points, days left and goal, which the popover shows.
- The Planning and Tickets headers.

### Additional information

- Source: the user's request on 2026-12-25, with a sketch of the header: "obviously, you should improve it via the frontend design skill".
- Design: mockup A1, approved on 2026-12-25. The user also liked A2, which shows the chip, the name and the count without the word Board, and set it aside.
- Related: DEV-0162 (the Board shows only the active sprint), DEV-0252 (the cards' sprint label), DEV-0258 (the tab title).
- Open questions: none.
