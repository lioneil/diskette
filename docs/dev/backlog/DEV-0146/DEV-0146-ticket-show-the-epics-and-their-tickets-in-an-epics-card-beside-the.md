---
title: Show the epics and their tickets in an Epics card beside the Planning page's sprints
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
parent: DEV-0017
sprint: SPRINT-0004
created: 2026-11-08T23:52:04+08:00
updated: 2026-11-08T23:59:05+08:00
links: {relates: [DEV-0054, DEV-0114, DEV-0130, DEV-0145]}
rank: 18520
---

The Planning page gets an Epics card at the right of its main column of sprints and the Backlog. The card lists every epic with its progress, and each epic opens into a top-down view of its tickets, grouped by the sprint each one is in. Picking an epic narrows the main column to its tickets. The card is drawn apart from the main column's groups, so epics read as a separate layer above the sprint work. Requested by the user on 2026-11-08.

### Need / Pain / Gain

Epics have no place on the Planning page once they leave its rows (DEV-0145), and nothing on the page shows which tickets belong to which epic or how far an epic is. Today a ticket names its epic in its `parent` field, and only the drawer's Parent field follows that link.

### Business Value

Sprint planning sees the larger work at the same time as the sprints: how far each epic is, which of its tickets are planned, and which are still in the Backlog.

### User Story

As someone planning a sprint, I want the epics beside the sprints with their tickets under them, so that I can plan an epic's remaining work into sprints.

### Acceptance Criteria

1. [ ] At 1024 px and wider, the Planning page lays out in two columns: the sprints and the Backlog on the left, and on the right a `Sheet` card titled "Epics" with the count, 320 px wide, which stays in view while the main column scrolls and scrolls on its own when it is taller than the window.
2. [ ] The card lists every epic outside the hidden columns: open epics in planning order, then done epics under a collapsed "Done" heading. Each epic shows its code, title, a progress bar and "18 of 26 tickets done, 99 of 120 points".
3. [ ] A ticket belongs to an epic when its `parent` is the epic's code; done means its column is in `workflow.resolved`; tickets in the hidden columns are left out. The counting is one shared function with DEV-0054 and DEV-0114.
4. [ ] Expanding an epic shows its tickets top-down, grouped under the active sprint, each planned sprint, the Backlog, and the closed sprints together under a collapsed heading. Each ticket shows its type glyph, code, title, column dot and points. Picking one opens it in the ticket drawer.
5. [ ] "Show only its tickets" on an epic narrows the main column's groups to that epic's tickets, shows a removable chip "Epic: DEV-0094" above the groups, and marks the epic as picked in the card. The groups' match counts follow, as the search's do. Picking it again, or removing the chip, shows every row.
6. [ ] Below 1024 px the card is hidden and an "Epics" button in the page header opens it as a side sheet; at 390 px it opens as a bottom sheet.
7. [ ] The mockup at `progress/mockup/` (the two-column layout at 1440 px, the expanded epic, the narrowed main column and the 390 px sheet, in light and dark) is approved before the UI is built.

### Feature checklist

#### Settings entry

N/A: no setting. Which epics are expanded and whether the Done heading is open are kept in browser storage under a new `PREFERENCES` key, `diskette.planning.epics`.

#### Keyboard shortcut

None new. The page's "/" keeps focusing the search field.

#### Context menu entry

DEV-0147 adds the epic card's menu.

#### Keyboard navigation

After the main column in Tab order, the Epics card: its epics as one Tab stop (roving `tabindex`), Up and Down between epics, Home and End to the first and last, Right or Enter to expand and move into its tickets, Left to go back to the epic, Enter on a ticket to open the drawer, whose Escape returns focus to the ticket. "Show only its tickets" is a button on the focused epic. The chip's remove button is in Tab order before the groups.

#### Accessibility

The card is a `complementary` landmark named "Epics". The epic list is a tree (`role="tree"`, `aria-expanded` on each epic). The progress bar is decorative beside its text. Narrowing the main column announces "Showing 26 tickets of DEV-0094" through `useAnnounce`. Contrast and focus rings use the board's tokens in both themes; the expand motion follows reduced motion.

#### Components and styling

The page's body becomes a `Grid` of the main column and the card. The card is a `Sheet` with a header and the epic tree; the progress bar is `ProgressBar`; ticket lines reuse `TicketLine`; the narrow-width sheet reuses the side and bottom sheet the board's drawers use. New components are settled in the shapes, which the user approves before code.

#### Responsive layout

At 1440 px the two columns sit side by side, the card 320 px wide. From 1024 px down the card is hidden behind the "Epics" button, as a side sheet; at 390 px a bottom sheet. No sideways page scroll.

#### Read-only board

A viewer sees the card, expands epics, opens tickets and narrows the main column; the actions that change epics come with DEV-0147 and are hidden from a viewer.

#### Empty, loading and error states

No epics: "No epics yet." The card shows the page's skeleton while it loads and the page's error state when the load fails. An epic with no tickets reads "No tickets yet."

#### Live updates

A ticket's parent, column, sprint or points changed from the CLI, an agent or another browser updates the epic's progress and its grouped tickets without a reload, and a new or archived epic joins or leaves the card.

#### CLI, MCP and API parity

The data comes from the tickets the page already loads. The CLI and agents list an epic's tickets with `diskette list parent=DEV-0094`, which DEV-0054 adds.

#### Bulk operations

N/A: the card reads epics; moving several tickets stays with DEV-0088.

#### Documentation

None.

### Out of Scope

- Creating, archiving and deleting epics from the card: DEV-0147.
- Dragging rows onto an epic to make them its tickets.
- Per-epic totals in a sprint's header.

### Additional Information

- Where: `web/src/components/planning/PlanningMainWindow.vue` (the layout), the planning composables (the narrowing), and the shared epic counting with DEV-0054 and DEV-0114.
- Related: DEV-0130 adds the Planning page's filters; whichever ships second puts the epic narrowing in with them.
