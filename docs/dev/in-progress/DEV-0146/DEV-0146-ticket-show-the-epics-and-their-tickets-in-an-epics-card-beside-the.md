---
title: Show the epics and their tickets in an Epics card beside the Planning page's sprints
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 8
parent: DEV-0017
sprint: SPRINT-0005
created: 2026-11-08T23:52:04+08:00
updated: 2026-11-16T23:50:44+08:00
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

1. [ ] At a main area of 1024 px and wider, the Planning page lays out in two sections 24 px apart, in one centered block at most 1268 px wide: the sprints and the Backlog on the left, and on the right a `Sheet` card titled "Epics" with the count, 320 px wide, which stays in view while the main column scrolls and scrolls on its own when it is taller than the window.
2. [ ] The card lists every epic outside the hidden columns: open epics in planning order, then done epics under a collapsed "Done" heading. Each epic shows its code, title, a progress bar and "18 of 26 tickets done, 99 of 120 points".
3. [ ] A ticket belongs to an epic when its `parent` is the epic's code; done means its column is in `workflow.resolved`; tickets in the hidden columns are left out. The counting is one shared function with DEV-0054 and DEV-0114.
4. [ ] Expanding an epic shows its tickets top-down, grouped under the active sprint, each planned sprint, the Backlog, and the closed sprints together under a collapsed heading. Each ticket shows its type glyph, code, title, column dot and points. Picking one opens it in the ticket drawer.
5. [ ] "Show only its tickets" on an epic adds it to an "Epic" filter that joins the Planning header's filter menus (beside Type, Priority, Assignee, Label and Column), narrowing the main column's groups to that epic's tickets, and marks the epic as picked in the card. The Epic filter's options are the epics the card lists, in the card's order. The groups' match counts follow, as the search's do, the existing Clear empties the filter, and on a phone it joins the Filter and sort menu. Picking the epic again shows every row.
6. [ ] Below 1024 px of the layout's main area (the app's nav sidebar takes 232 px of the window) the card is hidden and an "Epics" button in the page header opens it as a side sheet; at a phone width (760 px and under) it opens as a bottom sheet.
7. [x] The mockup at `progress/mockup/` (the two-column layout at 1440 px, the expanded epic, the narrowed main column and the 390 px sheet, in light and dark) is approved before the UI is built. Approved on 2026-11-16.
8. [ ] The card's header has a "Filter epics" field after the title and count that filters the epics by code or title, case-insensitive, done epics included (the Done heading opens while a done epic matches), marks the match, shows the count as "1 of 5" while filtering, and reads "No epics match." when nothing matches.
9. [ ] The New ticket modal's fields render at one height: a default-size select button is 34 px tall, the height of a default text field and a default button.
10. [ ] The board's sort menu item "Manual order" reads "Planning order", as the Planning page names the same order, and the hint shown when a card is moved under another sort reads "Switch to Planning order to reorder".

### Feature checklist

#### Settings entry

N/A: no setting. Which epics are expanded and whether the Done heading is open are kept in browser storage under a new `PREFERENCES` key, `diskette.planning.epics`. The Epic filter is kept with the other Planning filters. The Filter epics text lasts until the page is reloaded, as the page's search text does.

#### Keyboard shortcut

None new. The page's "/" keeps focusing the page's search field, and the Filter epics field does not take it.

#### Context menu entry

DEV-0147 adds the epic card's menu.

#### Keyboard navigation

After the main column in Tab order, the Epics card (below 1024 px, the "Epics" button after the page search, opening a sheet that Escape closes with focus back on the button): the Filter epics field (Escape clears its text), then its epics as one Tab stop (roving `tabindex`), Up and Down between epics, Home and End to the first and last, Right or Enter to expand and move into its tickets, Left to go back to the epic, Enter on a ticket to open the drawer, whose Escape returns focus to the ticket. "Show only its tickets" is a button on the focused epic, after it in Tab order. The Epic filter is a menu in the header's toolbar like the others.

#### Accessibility

The card is a `complementary` landmark named "Epics". The epic list is a tree (`role="tree"`, `aria-expanded` on each epic). The progress bar is decorative beside its text. Narrowing the main column announces the match count, such as "26 tickets match", through `useAnnounce` as the other filters do, and the Filter epics text announces "2 epics match" or "No epics match" after a pause. Contrast and focus rings use the board's tokens in both themes; the expand motion follows reduced motion.

#### Components and styling

The page's body becomes a `Grid` of the main column and the card. The card is a `Sheet` with a header and the epic tree; the progress bar is `ProgressBar`; ticket lines reuse `TicketLine`; the narrow-width sheet reuses the side and bottom sheet the board's drawers use. New components are settled in the shapes, which the user approves before code.

#### Responsive layout

At 1440 px the two sections are side by side, the card 320 px wide. Below 1024 px of main area the card is hidden behind the "Epics" button, as a side sheet; at a phone width a bottom sheet. No sideways page scroll.

#### Read-only board

A viewer sees the card, expands epics, opens tickets and narrows the main column; the actions that change epics come with DEV-0147 and are hidden from a viewer.

#### Empty, loading and error states

No epics: "No epics yet." with no Filter epics field. No epic matches the Filter epics text: "No epics match." The card shows the page's skeleton while it loads and the page's error state when the load fails. An epic with no tickets reads "No tickets yet."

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
