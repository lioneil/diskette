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
updated: 2026-11-17T08:36:58+08:00
links: {relates: [DEV-0054, DEV-0114, DEV-0130, DEV-0145]}
rank: 18520
resolved: 2026-11-17T08:36:58+08:00
---

The Planning page gets an Epics card at the right of its main column of sprints and the Backlog. The card lists every epic with its progress as a short list, and each epic opens in the ticket drawer. A "New epic" button in the card and Shift+N create an epic, and a + on each active and planned sprint card and on the Backlog card files a ticket there. The card is drawn apart from the main column's groups, so epics read as a separate layer above the sprint work. Requested by the user on 2026-11-08, and reworked from an expanded tree to a list on 2026-11-17 because a tree of tickets was too much for a 320 px card.

### Need / Pain / Gain

Epics have no place on the Planning page once they leave its rows (DEV-0145), and nothing on the page shows which tickets belong to which epic or how far an epic is. Today a ticket names its epic in its `parent` field, and only the drawer's Parent field follows that link.

### Business Value

Sprint planning sees the larger work at the same time as the sprints: how far each epic is, and the epic's drawer is one press away. New epics and new tickets are made where the sprints and the Backlog are.

### User Story

As someone planning a sprint, I want the epics beside the sprints with their progress, and a way to create an epic or a ticket where I plan, so that I can plan an epic's remaining work into sprints.

### Acceptance Criteria

1. [ ] At a main area of 1024 px and wider, the Planning page lays out in two sections 24 px apart, in one centered block at most 1268 px wide: the sprints and the Backlog on the left, and on the right a `Sheet` card titled "Epics" with the count, 320 px wide, which stays in view while the main column scrolls and scrolls on its own when it is taller than the window.
2. [ ] The card is a list of every epic outside the hidden columns: open epics in planning order, then done epics under a collapsed "Done" heading. Each epic is one button showing its glyph, code, title, a progress bar and "6 of 14 tickets done, 31 of 66 points".
3. [ ] A ticket belongs to an epic when its `parent` is the epic's code; done means its column is in `workflow.resolved`; tickets in the hidden columns are left out. The counting is one shared function with DEV-0054 and DEV-0114.
4. [ ] Pressing an epic opens it in the ticket drawer over the page, and closing the drawer returns focus to that epic's button. The epic's ticket list in the drawer is DEV-0114.
5. [ ] An "Epic" filter joins the Planning header's filter menus (beside Type, Priority, Assignee, Label and Column) and is set from the Epic menu, narrowing the main column's groups to the chosen epics' tickets. The Epic filter's options are the epics the card lists, in the card's order. The groups' match counts follow, the existing Clear empties the filter, and on a phone it joins the Filter and sort menu.
6. [ ] Below 1024 px of the layout's main area (the app's nav sidebar takes 232 px of the window) the card is hidden and an "Epics" button in the page header opens it, list and "New epic" button included, as a side sheet; at a phone width (760 px and under) it opens as a bottom sheet.
7. [x] The mockup at `progress/mockup-list/index.html` (the list card, the sheet, the New epic and sprint modals, the read-only, empty and loading states, in light and dark) is approved before the UI is built. Approved on 2026-11-17; it supersedes `progress/mockup/` for the card.
8. [ ] With write access, the card's header has a + button named "New epic" that opens the New ticket modal titled "New epic", with Type fixed to Epic and Sprint at "No sprint", both disabled; creating files the epic, which opens in the drawer and joins the card.
9. [ ] With write access, Shift+N on the Planning page opens New epic, and the Keyboard shortcuts modal lists the row.
10. [ ] With write access, each active and planned sprint card and the Backlog card has a + button in its header's actions, named "New ticket in <sprint name>" or "New ticket in the Backlog", that opens the New ticket modal with Sprint fixed to that group and the Epic item of Type disabled; creating files the ticket in that group and opens it in the drawer. Closed sprints have no +.
11. [ ] The New ticket modal takes preset fields that stay fixed until it is opened again; the lane button and the C shortcut open it with every field open, as today.
12. [ ] A viewer without write access sees no + button on the card, the sprint cards or the Backlog card, and Shift+N does nothing.
13. [ ] The New ticket modal's fields render at one height: a default-size select button is 34 px tall, the height of a default text field and a default button.
14. [ ] The board's sort menu item "Manual order" reads "Planning order", as the Planning page names the same order, and the hint shown when a card is moved under another sort reads "Switch to Planning order to reorder".

### Feature checklist

#### Settings entry

N/A: no setting. Whether the Done heading is open is kept in browser storage under a new `PREFERENCES` key, `diskette.planning.epics`. The Epic filter is kept with the other Planning filters.

#### Keyboard shortcut

Shift+N on the Planning page opens New epic, with write access only, and stays quiet while a menu or a modal is open, as N does. Shift+N is free: N is Plan a sprint, and the browser reserves no Shift+N. The Keyboard shortcuts modal's "On the Planning page" group gains the "New epic" row, marked as needing write access. The page's "/" keeps focusing the page's search field.

#### Context menu entry

DEV-0147 adds the epic card's menu.

#### Keyboard navigation

After the main column in Tab order, the Epics card (below 1024 px, the "Epics" button after the page search, opening a sheet that Escape closes with focus back on the button): the "New epic" button, then the epics as one Tab stop (roving `tabindex`), Up and Down between epics, Home and End to the first and last, stopping at the ends of the open and the done lists, then the Done heading. Enter and Space on an epic open the drawer, whose Escape returns focus to that epic's button. Each + on a sprint or Backlog card is a Tab stop in its header's actions, after the Start or Complete sprint button. The modal's fixed fields are skipped by Tab. The Epic filter is a menu in the header's toolbar like the others.

#### Accessibility

The card is a `complementary` landmark named "Epics", its open epics a list named "Epics" and its done epics a list named "Done epics". The progress bar is decorative beside its text. The + buttons are named "New epic", "New ticket in <sprint name>" and "New ticket in the Backlog". Changing the Epic filter announces the match count, such as "26 tickets match", through `useAnnounce` as the other filters do. A fixed field of the modal keeps full-contrast text. Contrast and focus rings use the board's tokens in both themes.

#### Components and styling

The page's body becomes a `Grid` of the main column and the card. The card is a `Sheet` with a header and the epic list; each epic is an unstyled `Button`; the progress bar is `ProgressBar`; the + buttons are icon `Button`s; the narrow-width sheet reuses the side and bottom sheet the board's drawers use. The mockup is approved (`progress/mockup-list/index.html`).

#### Responsive layout

At 1440 px the two sections are side by side, the card 320 px wide. Below 1024 px of main area the card is hidden behind the "Epics" button, as a side sheet; at a phone width a bottom sheet, with the same list and "New epic" button. On a phone a sprint card's Start or Complete button is in its body and the + stays in the header. No sideways page scroll.

#### Read-only board

A viewer sees the card and opens epics in the drawer, read-only. No + button shows anywhere and Shift+N does nothing.

#### Empty, loading and error states

No epics: "No epics yet." with the "New epic" button for a writer. The card shows the page's skeleton with no count and no + while it loads, and the page's error state ("Cannot load the sprints." with Retry) with no count and no + when the load fails. A refused create toasts the server's message, as the New ticket modal does today.

#### Live updates

A ticket's parent, column, sprint or points changed from the CLI, an agent or another browser updates the epic's progress without a reload, and a new or archived epic joins or leaves the card.

#### CLI, MCP and API parity

The data comes from the tickets the page already loads. The CLI and agents list an epic's tickets with `diskette list parent=DEV-0094`, which DEV-0054 adds, and make an epic with `diskette new --type epic`.

#### Bulk operations

N/A: the card opens one epic and a + files one ticket; moving several tickets stays with DEV-0088.

#### Documentation

The Keyboard shortcuts modal's new row. No other page changes.

### Out of Scope

- Archiving and deleting epics from the card, and the epic card's menu: DEV-0147. DEV-0147 no longer builds the "New epic" button or Shift+N.
- The epic's ticket list and progress in its drawer: DEV-0114.
- Filtering extras (an epic card above the sprints, progress lines in the Epic menu, closed sprints opening): DEV-0163.
- Expanding an epic into its tickets, the Filter epics field and the epic funnel button in the card: dropped by the 2026-11-17 rework.
- Dragging rows onto an epic to make them its tickets.
- Per-epic totals in a sprint's header.

### Additional Information

- Where: `web/src/components/planning/PlanningMainWindow.vue` (the layout), the planning composables (the narrowing), `web/src/composables/useNewTicketModal.js` (the presets), `SprintGroup.vue` and `BacklogGroup.vue` (the + buttons), and the shared epic counting with DEV-0054 and DEV-0114.
- The rework's approved decisions and shapes: `progress/rework.md`.
- Related: DEV-0130 adds the Planning page's filters; whichever ships second puts the epic narrowing in with them.
