---
title: See each epic's progress and filter the board to one epic
type: feature
priority: Medium
reporter: lioneil
points: 8
parent: DEV-0017
created: 2026-11-01T15:07:49+08:00
updated: 2026-12-26T02:09:43+08:00
rank: 20078
labels: [v1]
---

An Epics page lists each epic with its child tickets and its progress, done over total children and done over total points, and a filter limits the board to one epic's tickets. Each board card under an epic shows that epic as a badge. The board's toolbar gains an Epic filter, and the list query language gains `parent=`, so the CLI and agents can ask for the same tickets.

### Need / Pain / Gain

Epics exist as a ticket type (`types` in `.diskette/config.yml`) and tickets name one in their `parent` field, but nothing shows an epic's children together. The drawer's Parent field opens the parent (`useTicketFields.js`), and that is the only link between them. The board's filters cover type, priority, assignee, label and sprint (`DEFAULT_FILTERS` in `web/src/composables/useBoardView.js`), and the query language has no parent key (`QueryKeys` in `internal/index/query.go`), so neither the board nor `diskette list` can show one epic's tickets. DEV-0017 itself, split into six tickets, has no place to show how far along it is.

### Business Value

Progress on a larger piece of work becomes visible at a glance, in tickets and in points, without adding them up from `diskette list`. Filtering the board to one epic lets a team work through an epic's tickets in their columns.

### User Story

As someone tracking a larger piece of work, I want to see each epic with its tickets and progress and filter the board to one epic, so that I know how far along it is and can work through its tickets.

### Acceptance Criteria

1. [ ] **Given** the sidebar, **when** the user picks Epics, **then** `/epics` opens, and the Epics entry in the Views navigation carries `aria-current="page"`.
2. [ ] The page lists every ticket of type epic outside the hidden columns, open epics first in code order and resolved epics under a collapsed "Done" heading. Each shows its code, title, column, and "4 of 7 tickets done, 13 of 29 points" with a bar.
3. [ ] A child is a ticket whose `parent` is the epic's code. Done means its column is in `workflow.resolved`. Children in the hidden columns (`archived`) are left out of the counts, as the board leaves them out.
4. [ ] Each epic expands to list its children with their type glyph, code, title, column and points, and picking one opens it in the ticket drawer.
5. [ ] **When** the user picks "Show only its tickets" on an epic, **then** the board opens filtered to that epic's children, with the epic in the address (`epic[0]=DEV-0017`) and in the toolbar's Epic filter.
6. [ ] Moved to DEV-0206 on 2026-12-05, which builds the Epic filter for the Board, Tickets and Planning pages. Criterion 5 sets that filter.
7. [ ] `diskette list parent=DEV-0017` lists that epic's children and `parent=none` the tickets with no parent, and `ticket_search` and `GET /api/v1/tickets?q=` take the same terms.
8. [ ] **Given** the page is open, **when** a ticket's parent, column or points change from the CLI, an agent or another browser, **then** the epic's children and progress update without a reload.
9. [ ] **Given** a ticket whose `parent` is an epic on the board, **then** its board card shows an epic badge in its meta row: the epic glyph (`TypeGlyph` `epic`) and the epic's title on one line, cut with an ellipsis. Its tooltip and accessible text read "Epic DEV-0017: <title>". A ticket with no parent, or whose parent is not an epic, shows no badge. Picking the badge opens the card, as the rest of the card does.

### Feature checklist

#### Settings entry

N/A: nothing on the page is a setting. Whether the "Done" heading is expanded is kept in browser storage under a new `PREFERENCES` key, `diskette.epics.done`, and the Epic filter is saved with the board's other filters under `diskette.board.view`.

#### Keyboard shortcut

`G` then `E` opens the Epics page from any page. Checked against `web/src/composables/useShortcutTable.js`: `e` edits the description only while the ticket drawer is open, where the `G` sequence takes the key first, and no browser reserves a plain letter. The table's "Go to" group gains the row, which the Keyboard shortcuts modal lists. The command palette gains "Go to Epics". If neither DEV-0052 nor DEV-0053 has shipped, this ticket adds the two-key sequences.

#### Context menu entry

Each epic card has a context menu, opened by a right click, the Menu key or Shift+F10 on the focused card, holding in this order: Open the epic (`IconExternalLink`), Show only its tickets on the board (`IconColumns3`) and Copy link (`IconLink`). Escape closes it and returns focus to the card. The component is the one DEV-0037 introduces; whichever ticket ships first builds it on `DropMenu`.

#### Keyboard navigation

Tab order: the open epics as one Tab stop (roving `tabindex`), then the Done heading's toggle, then the done epics as one Tab stop. Up and Down move between epic cards, Home and End go to the first and last, Enter or Space expands a card, Right moves into its children and Left back to the card, and Enter on a child opens the drawer, whose Escape returns focus to the child. Inside a card, Tab reaches "Show only its tickets" and the ⋯ button. The toolbar's Epic filter works as the other filters do (`FilterPopover`): Enter or Space opens it, the arrows move between options, Space toggles one, and Escape closes it with focus back on its button.

#### Accessibility

The page has one `h1`, "Epics". Each epic is an `article` labelled by its title; the progress bar is decorative (`aria-hidden`) beside its numbers in text. The column shows its name beside the status dot. Applying the filter from the page announces "Showing the 6 tickets of DEV-0017" through `useAnnounce`. The card's epic badge carries "Epic DEV-0017: <title>" as visually hidden text, so a screen reader reads the epic with the card. Focus rings and contrast use the board's tokens in both themes, and expanding a card has no animation under `prefers-reduced-motion`.

#### Components and styling

Reuses `Button`, `DropMenu`, `SectionLabel`, `SkeletonLines`, `TypeGlyph`, `PriorityMark`, `FilterPopover`, the `ProgressBar` that `SprintProgress.vue` draws, and Gesso's `page-head`, `card`, `badge`, `bar` and `meter` classes. New: `web/src/pages/epics/index.vue` and its route, an `EpicCard` component, a `useEpics` composable that groups the board's tickets by parent, an `epic` key in `DEFAULT_FILTERS` and an Epic entry in `useBoardFilters.js`, an `EpicBadge` molecule (`Badge`, `TypeGlyph` and `VisuallyHidden`) that `KanbanCard.vue` renders in its meta row from the epic's title, looked up in the board's tickets, and a sidebar illustration for Epics, since the sidebar's illustrations cover Board, Planning, Reports, Wiki and Chat only. The mockup at `progress/mockup/` is approved before the UI is built.

#### Responsive layout

At 1440 px the cards form one column up to about 880 px wide. At 390 px they fill the width inside 16 px gutters, the progress numbers wrap under the title, and the children list as two-line rows like the Planning page's. The Epic filter joins the toolbar's filters, which already fit a phone. On a card the epic badge shrinks first, its title cut with an ellipsis, so the meta row stays on one line at both widths. No sideways scroll at either width.

#### Read-only board

The page only reads, so a viewer without write access (`can_write` false) sees the same page and filter. Opening a child shows the drawer as a reader sees it, and the server's existing refusals apply there.

#### Empty, loading and error states

- Loading: skeleton cards.
- No epics: "No epics yet. Create a ticket of type epic and set it as other tickets' parent."
- An epic with no children: "No tickets in this epic yet." and its progress reads "0 tickets".
- Load error: "Cannot load the epics." with a Retry button.
- A filter that matches nothing shows the board's existing empty-lane state, and the filter's chip clears it.
- No change is written here, so there are no write toasts; applying the filter toasts nothing, since the board shows it.

#### Live updates

The page derives everything from the board's tickets (`useBoard`), which `useLiveUpdates` reloads on every event, so a parent set from the CLI, a ticket moved to done by an agent or points changed in another browser update the children, the progress and the cards' epic badges within the debounce, and renaming an epic renames its badges. Nothing is saved here, so there is no conflicting save.

#### CLI, MCP and API parity

`diskette list parent=DEV-0017` and `parent=none` (new keys in `internal/index/query.go` with an index filter on the `parent` column, which the index already stores), `ticket_search` with the same query, and `GET /api/v1/tickets?q=parent%3DDEV-0017`. The grouped page with its progress is browser only; `diskette show` already prints a ticket's parent.

#### Documentation

The help for `diskette list` and the `query` description of `ticket_search` (`internal/mcpserver/tools.go`) mention `parent=`. The Keyboard shortcuts modal lists `G` then `E`. No README or wiki page changes.

### Out of Scope

- Creating an epic or changing a ticket's parent from this page; the drawer's Parent field does that.
- Epics nested inside epics, and a roadmap or timeline view.
- Swimlanes by epic on the board, and a colour per epic.
- An epic burndown.

### Additional Information

- Parent: DEV-0017.
- Related: DEV-0052 (Planning page, whose drawer route `/planning/<code>` the Epics page follows), DEV-0037 (card context menu), DEV-0026 (keyboard navigation).
- Open question: should the epic's own ticket count toward progress when it is moved to done before its children? Proposed: the epic is excluded from its own counts, and its column shows beside its title.
- Decided 2026-11-06: board cards show their epic as a badge (criterion 9), as Jira's cards do.
- Decided 2026-12-05: the board's Epic filter (criterion 6) moved to DEV-0206.
