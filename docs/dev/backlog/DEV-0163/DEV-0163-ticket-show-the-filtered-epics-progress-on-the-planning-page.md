---
title: Show the filtered epics' progress on the Planning page
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-16T23:51:16+08:00
updated: 2026-11-16T23:51:16+08:00
links: {relates: [DEV-0146, DEV-0114]}
rank: 156672
---

### Goal

**As someone planning a sprint**, _I want the Planning page, once narrowed to an epic, to show that epic's progress and the sprints that finished its tickets_, **so that** _I can plan the rest of the epic without opening it_.

### Need / Pain / Gain

DEV-0146 adds an Epic menu to the Planning page header (`usePlanningView.js`, `filters.epic` and `toggleEpic`) that narrows the groups to the picked epics' tickets. Once narrowed, each group reads "N of M match", and nothing on the page names the picked epic or shows how far along it is. On a phone, where the Epics card is reached through a sheet, no epic progress shows beside the narrowed page. The closed sprints that finished an epic's tickets stay collapsed, so reading its history takes one click per sprint.

### Business Value

Narrowing the page to an epic shows the whole epic in one place: what is left in the active sprint, the planned sprints and the backlog, which sprints finished the rest, and how far along it is.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A: the Epic menu keeps the filter menus' keys, and the card's buttons are reached with Tab.

#### Context menu entry

N/A

#### Keyboard navigation

The epic card is the first stop in the main column's Tab order while the Epic filter has a value: Open epic, then Show all tickets (one epic), or each epic's Open button, then Show all tickets (several). Open epic opens the epic in the ticket drawer, and focus returns to Open epic when the drawer closes. Show all tickets clears the Epic filter and puts focus on the Epic menu's button. In the Epic menu the arrows, Enter, Space and Escape work as in the other filter menus.

#### Accessibility

The card is a `section` named "Epic DEV-0017" for one epic or "2 epics" for several. Its progress bar is `aria-hidden` beside the counts in text, as the sprint card's is. Each Epic menu item keeps its name (code and title), and its progress line is `aria-hidden` with the counts in the item's description. Contrast holds in both themes, and nothing moves under reduced motion.

#### Components and styling

New: a card at the top of the main column, a Sheet like a sprint group's card. For one epic it shows the epic glyph, the code badge, the column with its dot, the title in the group title face, an 8 px success bar like the sprint card's, "6 of 14 tickets done, 31 of 66 points" and "5 in closed sprints", with Open epic and Show all tickets buttons. For several epics it shows one line each: glyph, code, title, a 96 px bar, "6 of 14 done" and an Open button. The Epic menu's items gain a 4 px bar and "6 of 14 done" under the code and title. Reuses `useEpicProgress.js` (`progressOf`), `ProgressBar`, `Badge`, `ColumnStatus` and `Button`. The mockup is approved before the UI is built.

#### Responsive layout

At 1440 px the card's actions are on the title's row. At 390 px they wrap under the title, the several-epics lines wrap the title onto its own line with the bar under it, and the Epic menu opens as a bottom sheet. No sideways scroll at either width.

#### Read-only board

A viewer without write access sees the card, the menu's progress and the opened closed sprints as a writer does. Open epic opens the drawer read-only.

#### Empty, loading and error states

- Loading and error: the card is not drawn; the page's own states show.
- An epic with no tickets: the card reads "0 of 0 tickets done, 0 of 0 points" with an empty bar, and each group with tickets says "No tickets match" under it.
- No toasts: nothing here writes.

#### Live updates

When a ticket's parent, column or points change from the CLI, an agent or another browser, the card's counts and bar and the menu's progress lines update without a reload, as the Epics card's do.

#### CLI, MCP and API parity

Browser only: `diskette list` and the MCP `ticket_list` tool already list an epic's tickets, and the counting is the web board's `useEpicProgress.js`.

#### Bulk operations

N/A: the card reads the Epic filter's selection, and the filter already takes several epics.

#### Documentation

N/A: no README or wiki page describes the Planning page's filters today, and the menu and card name themselves.

### Out of Scope

- The Epics card, the Epic menu and the Epic filter themselves, which DEV-0146 builds.
- An epic's ticket list in the drawer, which DEV-0114 builds.
- Filtering the board page by epic, which DEV-0054 covers.

### Additional information

- Source: the user's review of DEV-0146 on 2026-11-16, which asked for this filtering to be filed separately.
- Design: a draft mockup from that review is in this ticket's `progress/mockup/` folder (local only). It needs the user's approval before the UI is built.
- Related: DEV-0146, DEV-0114, DEV-0054.
- Open questions: whether the closed sprints that hold a picked epic's tickets open on their own while the Epic filter has a value, or keep today's collapsed state.
