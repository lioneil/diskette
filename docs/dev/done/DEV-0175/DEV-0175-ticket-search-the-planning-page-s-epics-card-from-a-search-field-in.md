---
title: Search the Planning page's Epics card from a search field in its header
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 6
parent: DEV-0017
created: 2026-11-18T17:49:57+08:00
updated: 2026-11-21T07:45:16+08:00
sprint: SPRINT-0005
resolved: 2026-11-21T07:45:16+08:00
rank: 166912
---

### Goal

**As someone looking for an epic on the Planning page**, _I want a search button in the Epics card's header that turns the header into a search field_, **so that** _I find an epic by its code or title without scrolling the card_.

### Need / Pain / Gain

The Epics card (`PlanningEpics.vue`) lists every open epic, then the Done ones, with no way to narrow the list. Its header holds the "Epics" title, the count and the New epic button (`planning-epics-header`). The Planning page's search field (DEV-0085) filters the sprint groups' rows only: `usePlanningEpics.js` builds `open` and `done` from every visible epic and reads no query. As epics add up, finding one means scrolling the card. Asked for by the user on 2026-11-18.

The Planning page's own filter field (`SearchInput` in `PlanningMainWindow.vue`) still takes 160 to 240 px of the page header, which DEV-0178 gave back to the Board's filter menus with `SearchHeader`. On 2026-11-21 the user asked for the Planning page header to use `SearchHeader` in this ticket too.

### Business Value

Opening, archiving or narrowing the board to an epic stays a few keystrokes however many epics a project has.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

Shift+F opens the search field, on the Planning page with nothing typed and no dialog or menu open, beside Shift+N for New epic. Shift+F is free in `useShortcutTable.js` and the browser reserves only Ctrl+F and Command+F. Where the card is the Epics button's sheet, Shift+F opens the sheet with the field open. The key gets a row in the Keyboard shortcuts modal's Planning group: "Search the epics". "/" keeps opening the Planning page's filter, which becomes the page header's search, as on the Board.

#### Context menu entry

N/A: the search is a control of the card's header, and no context menu lists the epics.

#### Keyboard navigation

The search button comes before the New epic button in the Tab order. Activating it, by click, Enter, Space or Shift+F, hides the title, the count and the New epic button and turns the whole header into the search field, with focus in it. Typing narrows the open and the Done epics to those whose code or title holds the query, ignoring case. Down from the field moves to the first epic in the list, as the arrows move between epics today (`usePlanningEpicsNavigation.js`). Escape in the field clears the query, closes the field, brings back the title, the count and the New epic button, and returns focus to the search button. Tab out of a field that holds a query keeps the field and the narrowed list; leaving an empty field closes it. The Planning page header's search works the same way: its button comes before the filter menus, and Escape or the clear button on an empty field closes it with focus on the button.

#### Accessibility

The search button is an icon button named "Search epics", with `aria-keyshortcuts="Shift+F"` and the title "Search epics (Shift+F)", the form `SearchHeaderButton` gives every search button. The field's accessible name is "Search epics". The number of matching epics is announced through `useAnnounce` when typing pauses. The field shows its focus by its caret, since the whole header is the search box; the search button and each epic keep the focus ring in both themes. With reduced motion, the header changes with no movement and no fade. The Planning page header's search button and field are named "Filter by code or title", as the Board's are, and its matches are announced as today by `usePlanningFilterAnnouncement.js`.

#### Components and styling

The header is built from `SearchHeader`, the search header component DEV-0178 adds for the Board page, made of `SearchHeaderButton` and `SearchHeaderField`. `SearchHeader` takes the title and the count in its default slot and the New epic button in its `append` slot, and draws `SearchHeaderButton` (an icon `Button` holding `IconSearch`) between them, before the New epic button. The sheet's close button stays outside `SearchHeader`, so it stays visible while searching. Open, `SearchHeader` shows `SearchHeaderField` across the header, which keeps its 60 px height; this ticket gives it the label "Search epics" and the Shift+F shortcut. Its clear button shows whenever the search header is open: with text it empties the field, and on an empty field it closes the search header as Escape does. Opening it slides the search button's magnifier to the start of the header while the title, the count and + fade out; closing runs it back. The approved design, with its sizes and timings, is [the design document](DEV-0175-design-search-the-planning-page-s-epics-card-from-a-search-field-in.md), and [the mockup](mockup/index.html) shows the closed header, the search header empty, with a query, and with a query that matches nothing, at 1440 px and in the 390 px sheet, in both themes. The borderless field and the clear button on an empty field come with `SearchHeaderField` from DEV-0178.

The Planning page header becomes a `SearchHeader` too, as `BoardToolbar.vue` builds the Board's: `PageHeaderTitle` ("Planning") in its default slot, the filter menus and sort (`PlanningToolbar`), the Epics button and Plan a sprint in `append`, with `shortcut="/"`. Open, the field spans the whole page header. Its layout at 1440 px, under 1260 px and at 390 px is shown in a mockup the user reviews before it is built.

#### Responsive layout

At 1440 px the field spans the card's header. In the Epics sheet at 390 px the field spans the header up to the sheet's close button, which stays. No sideways page scroll at either width. The Planning page header keeps its closed layout at each width, and its open search header is one row across the header.

#### Read-only board

A viewer (`can_write` false) gets the search button and the field, since searching changes nothing. The New epic button is already hidden for a viewer (`v-if="canWrite"` in `PlanningEpics.vue`), so closing the field brings back the title and the count only. The server is unchanged.

#### Empty, loading and error states

The search button is hidden while the card loads or shows its error, as the New epic button is. A query that matches no epic shows "No epics match" in the list. With no epics at all, the card shows "No epics yet." and no search button. The Planning page header shows no search button while the page loads, has no sprint or shows its error, where its field is disabled today.

#### Live updates

An epic filed, renamed, moved or archived from the CLI, an agent or another browser joins or leaves the narrowed list with the same query, since the query filters `usePlanningEpics`' lists as they update.

#### CLI, MCP and API parity

Browser only: `diskette list type=epic <text>` already finds epics by text, and the MCP list tool and `/api/v1` list tickets by type.

#### Bulk operations

N/A: the search narrows a list, and the Epics card has no selection of several epics.

#### Documentation

The Keyboard shortcuts modal's row for Shift+F, from `useShortcutTable.js`.

### Out of Scope

- Matching an epic by the codes or titles of its tickets.
- Keeping the query across page loads.
- Making the Planning page's "/" search filter the Epics card.

### Additional information

- Source: the user's request on 2026-11-18: "Search icon > click (or shortcut key) > Epics title and the + button will disappear replaced by a header sized search field."
- Joined on 2026-11-21: "Can we also add in here to reuse the SearchHeader for the Planning page's own PageHeader". Points raised from 3 to 5.
- Design: approved by the user on 2026-11-18; [the design document](DEV-0175-design-search-the-planning-page-s-epics-card-from-a-search-field-in.md) and [the mockup](mockup/index.html).
- Related: DEV-0146 added the Epics card; DEV-0085 added the Planning page's search field; DEV-0174 adds a search field to dropdown menus; DEV-0178 adds `SearchHeader`, which this ticket builds on, so it blocks this ticket.
- Settled: the Done heading keeps the viewer's choice while a query matches only done epics, as the approved mockup does; its count shows the matches.
