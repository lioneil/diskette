# Search the Planning page's Epics card from a search field in its header

The Epics card on the Planning page gains a magnifier button in its header, before New epic (+). Activating it, or pressing Shift+F, turns the whole header into a search field that narrows the open and the Done epics to those whose code or title holds the text. Escape, or the clear button on an empty field, turns the header back and puts focus on the button. Where the card is the Epics button's sheet, Shift+F opens the sheet with the field open. The header is `SearchHeader`, the component DEV-0178 built for the Board page, so both headers search the same way. The Planning page's own filter field becomes a `SearchHeader` in the page header too, as the Board's did, so the page header gives its filter menus the room the field took.

## Decisions

- **The header is `SearchHeader`.** The title and the count go in its default slot and New epic in its `append` slot; the sheet's close button stays outside it, so it shows while searching. Approved with the design on 2026-11-18 and built by DEV-0178.
- **`SearchHeader` gains `hideButton`.** The card passes it while it loads, shows its error, or the project has no epics, so the header shows no search button then. Rejected: two header branches in the card, one with `SearchHeader` and one without, which write the title, the count and New epic twice.
- **The button's title is "Search epics (Shift+F)".** `SearchHeaderButton` titles every search button with its key, as the Board's reads "Filter by code or title (/)". The ticket's "Search epics" title was written before DEV-0178 built the button.
- **One query per page.** The query is module state in `usePlanningEpics.js`, read by the side card and the sheet's card, because the lists it narrows and the Tab stops of `usePlanningEpicsNavigation.js` are module state already. Closing the sheet empties it, so the side card never lists epics narrowed by a field it does not show; a watcher in a detached scope does it, so it holds when the page goes away with the sheet open. A query typed in the side card is kept until the page reloads, as the page filter is. Rejected: a query per card, which needs the lists and the Tab stops rebuilt per card.
- **The Done heading keeps the viewer's choice while searching.** Its count shows the matching done epics, and it hides when none match, as the approved mockup does. This settles the ticket's open question. Rejected: opening it on its own when only done epics match, which changes the heading under the viewer's hands and closes it again on the next keystroke.
- **Shift+F runs from the shortcut table.** A row in `useShortcutTable.js`'s Planning group, run by `useShortcuts.js` as Shift+N is, asks a new `usePlanningEpicsSearch` to open the search. Where the main area is narrower than 1024 px, the request opens the Epics sheet first, and the sheet's card opens its field; otherwise the side card does. Rejected: a key listener in `PlanningEpics.vue`, which both mounted cards would run.
- **Shift+F does nothing when the card has no search button.** The side card tells `usePlanningEpicsSearch` whether it can search, and the shortcut leaves the key alone when it cannot.
- **The sheet's field takes the focus when Shift+F opened the sheet.** Otherwise the sheet's close button takes it, as today, so a phone's keyboard does not rise when the sheet opens from the Epics button.
- **The Planning page header becomes a `SearchHeader`, as the Board's is.** Asked for by the user on 2026-11-21. `PageHeaderTitle` ("Planning") goes in the default slot and `PlanningToolbar`, the Epics button and Plan a sprint in `append`, with the Board's label "Filter by code or title" and its shortcut "/". Open, the field spans the page header and hides all of them, as the Board's hides its tools. The layout at each width follows the Planning header mockup (`mockup/planning-header.html`), approved by the user on 2026-11-21 as drawn: one row from a 1200 px main area (today's two rows start under 1260 px), and at 390 px Plan a sprint on the second row beside "Filter and sort".
- **The page header's search button hides while the page is not ready.** Today's field is disabled while the page loads, has no sprint or shows its error; `hideButton` leaves the button out then and turns off the "/" binding, so the key opens nothing, as today.
- **`usePlanningFilter`'s `onFieldKeydown` is removed.** It blurred an empty field on Escape; `SearchHeaderField` closes the field on Escape, so nothing calls it.
- **The matches are announced once.** `usePlanningEpicsAnnouncement` mirrors `useBoardFilterAnnouncement.js`: one watcher in a detached scope, so two mounted cards announce once, in "No epics match", "1 epic matches" and "12 epics match" after 500 ms.

## User Stories

**US-1. As someone looking for an epic on the Planning page**, _I want a search button in the Epics card's header_, **so that** _I can tell the card can be searched_. Where: this ticket.

**US-2. As someone searching the epics**, _I want the button, Enter, Space or Shift+F to turn the header into a search field with focus in it_, **so that** _I type at once_. Where: this ticket.

**US-3. As someone typing a query**, _I want the open and the Done epics narrowed to those whose code or title holds my text_, **so that** _I find an epic without scrolling the card_. Where: this ticket.

**US-4. As someone done searching**, _I want Escape, or the clear button on an empty field, to close the search and put focus on the button, and Tab out of a field with a query to keep it_, **so that** _I leave without losing a query I still need_. Where: this ticket.

**US-5. As a keyboard user**, _I want Down from the field to move to the first epic in the list_, **so that** _I reach a match without tabbing through the header_. Where: this ticket.

**US-6. As someone on a narrow window**, _I want Shift+F to open the Epics sheet with its search open_, **so that** _the key works at every width_. Where: this ticket.

**US-7. As a screen reader user**, _I want the button named, its key exposed, and the number of matches announced when I pause typing_, **so that** _I hear what the narrowed list holds_. Where: this ticket.

**US-8. As a viewer without write access**, _I want to search the epics too_, **so that** _I find an epic on a board I cannot change_. Where: this ticket.

**US-9. As someone learning the keys**, _I want Shift+F listed in the Keyboard shortcuts modal_, **so that** _I find the key without reading the code_. Where: this ticket.

**US-10. As someone filtering the Planning page**, _I want its search as a magnifier button that turns the page header into a search field, as on the Board_, **so that** _the filter menus get the room the field took and both pages search alike_. Where: this ticket.

**US-11. As someone typing a Planning query**, _I want the groups narrowed by code or title and the matches announced as today_, **so that** _the filter works the same from its new place_. Where: exists: `web/src/composables/usePlanningFilter.js` and `web/src/composables/usePlanningFilterAnnouncement.js`.

## Acceptance Criteria

- AC-1: While the Epics card shows at least one epic and neither loads nor shows its error, the card header shall show a search button holding the magnifier, named "Search epics", with the title "Search epics (Shift+F)" and `aria-keyshortcuts="Shift+F"`, after the count and before the New epic button. (US-1, US-7)
- AC-2: While the card loads, shows its error, or the project has no epics, the card header shall show no search button. (US-1)
- AC-3: The card header shall put the search button before the New epic button in the Tab order. (US-1)
- AC-4: When the user clicks the search button or presses Enter or Space on it, the card header shall show a search field named "Search epics" across the header in place of the title, the count, the search button and the New epic button, with focus in the field. (US-2)
- AC-5: While the card is beside the lists, when the user presses Shift+F on the Planning page with nothing typed and no dialog or menu open, the card shall open its search field with focus in it. (US-2)
- AC-6: While the main area is narrower than 1024 px, when the user presses Shift+F on the Planning page with nothing typed and no dialog or menu open, the page shall open the Epics sheet with its search field open and focus in the field. (US-6)
- AC-7: While the card shows no search button, when the user presses Shift+F, the page shall open nothing. (US-2)
- AC-8: While the field holds text, the card shall list only the open and the done epics whose code or title contains the text, trimmed and ignoring case. (US-3)
- AC-9: While the field holds text, the Done heading shall count the matching done epics and keep the open or closed state the viewer gave it. (US-3)
- AC-10: While no done epic matches the text, the card shall hide the Done heading. (US-3)
- AC-11: If no epic matches the text, then the card shall show "No epics match" in the card's empty-message style in place of the lists. (US-3)
- AC-12: While the field holds text, when an epic is filed, renamed, moved or archived from the CLI, an agent or another browser, the card shall show or drop it by the same text. (US-3)
- AC-13: When the user presses Escape in the field, the card header shall close with an empty query and show the title, the count and the New epic button again, with focus on the search button. (US-4)
- AC-14: When the user activates the clear button while the field holds text, the card header shall empty the field and keep focus in it. (US-4)
- AC-15: When the user activates the clear button on an empty field, the card header shall close with focus on the search button. (US-4)
- AC-16: When focus leaves an empty field, the card header shall close without moving focus. (US-4)
- AC-17: When focus leaves a field that holds text, the card header shall stay open with the text and the narrowed list. (US-4)
- AC-18: When the user presses Down in the field, the card shall move focus to the first epic it lists. (US-5)
- AC-19: While the Epics sheet's field is open, when the user presses Escape in it, the sheet shall stay open. (US-4, US-6)
- AC-20: When the Epics sheet closes, the page shall empty the query. (US-6)
- AC-21: While the field holds text, when typing pauses for 500 ms, the app shall announce the number of matching epics, open and done, as "No epics match", "1 epic matches" or "N epics match". (US-7)
- AC-22: The open card header shall keep the closed header's height, 60 px and 64 px at phone width, with the field's magnifier 16 px from the card's left edge. (US-2)
- AC-23: When the card header opens, the card header shall slide the magnifier from the search button to the start of the header in 280 ms with `--ease-out`, while the title, the count and the New epic button fade out and the text and the clear button fade in. (US-2)
- AC-24: When the card header closes, the card header shall run the opening motion back in 240 ms. (US-4)
- AC-25: Where the user prefers reduced motion, the card header shall swap the closed and the open header with no movement and no fade. (US-2, US-4)
- AC-26: While the Epics sheet's field is open at 390 px, the sheet shall show the field across the header up to its close button, which stays shown and closes the sheet. (US-6)
- AC-27: Where the viewer has no write access, the card shall show the search button and the field, and closing the field shall show the title and the count. (US-8)
- AC-28: The Keyboard shortcuts modal shall list Shift+F as "Search the epics" in its Planning group, for a writer and a viewer. (US-9)
- AC-29: While the Planning page is ready, the page header shall show a search button named "Filter by code or title", with the title "Filter by code or title (/)" and `aria-keyshortcuts="/"`, in place of today's filter field and before the filter menus. (US-10)
- AC-30: While the Planning page loads, has no sprint or shows its error, the page header shall show no search button. (US-10)
- AC-31: When the user clicks the page header's search button, presses Enter or Space on it, or presses "/" with no field taking the typing, the page header shall show a search field named "Filter by code or title" across the whole header in place of the title, the filter menus, the Epics button and Plan a sprint, with focus in the field. (US-10)
- AC-32: When the user presses Escape in the page header's field, or its clear button on an empty field, the page header shall close with an empty filter text and focus on its search button. (US-10)
- AC-33: When the Planning page shows with a filter text already set, the page header's search shall be open with the text in the field. (US-10)
- AC-34: While the page header's search is open, the Epics card beside the lists shall keep its top 16 px below the page header's bottom edge. (US-10)
- AC-35: The Planning page header shall keep the closed layout and the one-row open layout the approved Planning header mockup shows at 1440 px, at 1100 px and at 760 px and narrower, with no sideways page scroll. (US-10)
- AC-36: While the Planning page loads, has no sprint or shows its error, when the user presses "/", the page header shall open nothing, as today's disabled field takes no focus. (US-10)
- AC-37: While the page behind is inert, as under the Epics sheet, the ticket drawer or a dialog, when the user presses "/", the page header shall open nothing. (US-10)
- AC-38: When the Epics sheet closes while the page header's search is open, the page shall move focus to the page header's field, which hides the Epics button. (US-6, US-10)
- AC-39: If a search header's query is emptied while focus is outside its field, as the sheet's closing does to the side card's query, then the search header shall close without moving focus. (US-4)
- AC-40: When the Planning page shows with an epics query kept from an earlier visit, the side card's search shall be open with the query. (US-3)

## Design

### usePlanningEpics: the query

`web/src/composables/usePlanningEpics.js` gains a module-level `query` ref, returned with the rest. `open` and `done` keep only the epics that `useTicketMatch.js` `matchesText` matches against the query, trimmed and lowercased. `epics` and `none` keep every visible epic, since the count badge, the "No epics yet." state and `usePlanningView.js`'s Epic filter menu read them. A new `noMatch` computed is true when the project has epics and none matches. `visibleCodes` follows the narrowed lists. Tested in `web/tests/usePlanningEpics.test.js`.

### usePlanningEpicsSearch: Shift+F's request

A new `web/src/composables/usePlanningEpicsSearch.js` with module state: `requested` (a search was asked for and no card has opened it yet) and `available` (the side card can search). `request()` returns false when `available` is false; otherwise it sets `requested`, opens the sheet through `usePlanningEpicsSheetState`'s `sheetOpen` when its `wide` is false, and returns true. `take(sheet)` returns true, once, to the card the request is for: the sheet's card when the area is narrow, the side card when it is wide. Tested in a new `web/tests/usePlanningEpicsSearch.test.js`.

### usePlanningEpicsSheetState and usePlanningEpicsLayout

`wide` moves from a per-call ref in `usePlanningEpicsLayout.js` to module state in `usePlanningEpicsSheetState.js`, so `usePlanningEpicsSearch` reads the width the layout measures. `usePlanningEpicsLayout` writes it as today and empties `usePlanningEpics`' query whenever `sheetOpen` turns false. `web/tests/usePlanningEpicsLayout.test.js` gains the query case.

### usePlanningEpicsSheet: the focus on open

The sheet's open watcher reads `usePlanningEpicsSearch`'s `requested` before it waits for the render; when a search was requested, it leaves the focus to the card's field and skips the close button. Tested through `web/tests/PlanningEpics.test.js` or a sheet case beside it.

### SearchHeader: hideButton

`web/src/components/shells/SearchHeader.vue` gains a `hideButton` Boolean prop that leaves `SearchHeaderButton` out; the slots and an open field are unchanged. `useSearchHeader.js` already copes with no button: the flight is skipped and no focus moves. `web/tests/SearchHeader.test.js` gains the case.

### PlanningEpics: the header

The header row holds `SearchHeader` (`v-model` on the query, `label="Search epics"`, `shortcut="Shift+F"`, `hide-button` unless the card can search) and, after it, the `actions` slot with the sheet's close button. The title and the count go in the default slot and New epic in `append`. The card can search when its state is `ready` or `empty` and the project has epics. "No epics match" shows as an `EmptyMessage` with `centered`, as "No epics yet." does. A keydown handler on the header moves focus from the field to the first `[data-epic]` of the card on Down. The side card writes `available`; each card takes the request meant for it after it renders and calls the header's `open()`. Tested in `web/tests/PlanningEpics.test.js`.

### usePlanningEpicsAnnouncement

A new `web/src/composables/usePlanningEpicsAnnouncement.js`, a copy of `useBoardFilterAnnouncement.js`'s shape for the epics: it watches the query and, while it holds text, announces `open.length + done.length` after 500 ms. The card calls it. Tested in a new `web/tests/usePlanningEpicsAnnouncement.test.js` with fake timers.

### PlanningMainWindow: the page header

`web/src/components/planning/PlanningMainWindow.vue`'s `PageHeader` drops its `title` prop and its `SearchInput`, and holds a `SearchHeader` (`v-model` on `usePlanningFilter`'s `text`, `label="Filter by code or title"`, `shortcut="/"`, `wrap`, `hide-button` unless the state is `ready`) with `PageHeaderTitle` in the default slot and `PlanningToolbar`, `PlanningEpicsButton` and Plan a sprint in `append`, as `BoardToolbar.vue` builds the Board's. The layout rules under 1260 px and at 760 px move onto the slot content, and `--planning-main-window-header` takes the open header's height while the search is open, so the Epics card's sticky top and the scroll padding follow it. `usePlanningFilter.js` loses `onFieldKeydown`. Tested in `web/tests/PlanningMainWindow.test.js` and `web/tests/usePlanningFilter.test.js`, and in the browser against the approved mockup.

### The shortcut

`web/src/composables/useShortcutTable.js` gains `{ keys: ['Shift', 'F'], label: 'Search the epics', key: 'F', action: 'searchEpics' }` in the Planning group after New epic, with no `write` flag. `web/src/composables/useShortcuts.js` gains `searchEpics`, which returns false off the Planning page or when `request()` returns false. Tested in `web/tests/useShortcutTable.test.js` and `web/tests/useShortcutsGo.test.js`.

## Verification Plan

### VP-1: Searching the side card (covers AC-1, AC-2, AC-3, AC-4, AC-8, AC-9, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18)

- **Preconditions:** the web unit suite; the Planning page served by `diskette serve` from a scratch copy of this repository at 1440 px, which has open and done epics.
- **Expectations:** the button shows only when the card can search, before New epic; it opens the field by click, Enter and Space; typing narrows both lists by code or title; the Done heading counts matches, keeps its state and hides with no done match; a query with no match shows "No epics match"; Escape, the clear button and blur close or keep the field with focus where the criteria say; Down reaches the first epic; an epic renamed from the CLI joins or leaves the narrowed list.
- **Verified when:** `PlanningEpics.test.js`, `usePlanningEpics.test.js` and `SearchHeader.test.js` pass with a case per criterion, and in the browser each criterion's outcome is seen, including the button's name, title and `aria-keyshortcuts` in the accessibility tree.

### VP-2: Shift+F and the sheet (covers AC-5, AC-6, AC-7, AC-19, AC-20, AC-26, AC-39, AC-40)

- **Preconditions:** the web unit suite; the served Planning page at 1440 px and at 390 px.
- **Expectations:** Shift+F opens the side card's field at 1440 px and the sheet with its field open at 390 px; it opens nothing in a project with no epics or while a field takes the typing; Escape in the sheet's field closes the field and leaves the sheet open; closing the sheet empties the query; the close button shows beside the open field.
- **Verified when:** `usePlanningEpicsSearch.test.js`, `usePlanningEpicsLayout.test.js`, `useShortcutsGo.test.js` and `PlanningEpics.test.js` pass with the cases, and each outcome is seen in the browser at both widths.

### VP-3: Announcing the matches (covers AC-21)

- **Preconditions:** the web unit suite with fake timers.
- **Expectations:** a change of the query announces the matches once, 500 ms after the last change, in the three phrasings; an empty query announces nothing.
- **Verified when:** `usePlanningEpicsAnnouncement.test.js` passes with a case for none, one and many matches and for a burst of typing that announces once.

### VP-4: Motion and layout (covers AC-22, AC-23, AC-24, AC-25, AC-26)

- **Preconditions:** the served Planning page in a real browser at 1440 px and 390 px, in the light and the dark theme, with and without reduced motion emulated.
- **Expectations:** the header keeps its height when open; the magnifier is 16 px from the card's edge; it slides and the parts fade in the times given; reduced motion swaps the headers; no sideways page scroll.
- **Verified when:** each state matches the approved mockup at both widths and in both themes, and the measured heights, offset and durations match the criteria.

### VP-5: A viewer and the shortcuts modal (covers AC-27, AC-28)

- **Preconditions:** the web unit suite; the served Planning page with write access off.
- **Expectations:** a viewer sees the search button, searches, and on closing sees the title and the count; the Keyboard shortcuts modal lists Shift+F as "Search the epics" in the Planning group for a writer and a viewer.
- **Verified when:** `PlanningEpics.test.js` and `useShortcutTable.test.js` pass with the cases, and both are seen in the browser.

### VP-6: The Planning page header's search (covers AC-29, AC-30, AC-31, AC-32, AC-33, AC-34, AC-35, AC-36, AC-37, AC-38)

- **Preconditions:** the web unit suite; the Planning header mockup approved by the user; the served Planning page at 1440 px, 1100 px and 390 px, in both themes.
- **Expectations:** the search button replaces the field and hides until the page is ready, and "/" opens nothing until then; the button, Enter, Space and "/" open the field across the header; typing narrows the groups and announces as today; Escape and the clear button on an empty field close it with focus on the button; a filter text kept from an earlier visit shows the field open; the Epics card stays 16 px under the header while searching; each width matches the mockup.
- **Verified when:** the page header's tests pass with a case per criterion, and in the browser each criterion's outcome is seen and each width and theme matches the approved mockup.

## Amendments

- 2026-11-21, planning: US-10, US-11, AC-29 to AC-35 and VP-6 added. The user asked for the Planning page header to use `SearchHeader` in this ticket.
- 2026-11-21, review: AC-36 added and VP-6 extended. The browser check found "/" opening the page header's field while the page was not ready and its button hidden; today's field is disabled then, so "/" did nothing. `SearchHeader`'s `hideButton` also turns its "/" binding off.
- 2026-11-21, review: AC-35 changed from "at 1440 px, at 1100 px and at 390 px" to "at 1440 px, at 1100 px and at 760 px and narrower". The header was one row from about 600 to 760 px while the mockup draws the phone's two rows for 760 px and narrower.
- 2026-11-21, review: AC-37 added. "/" opened the page header behind the Epics sheet, the ticket drawer and dialogs, whose page is inert; today's field could take no focus there.
- 2026-11-21, review: AC-38 added. Closing the sheet while the page search was open sent focus to the body, since the open header hides the Epics button the sheet returns focus to.
- 2026-11-21, review: AC-39 added. A side card left open with a query came back open and empty after the sheet emptied the query.
- 2026-11-21, review: AC-40 added, with the One query per page decision extended. The epics query was kept across pages with comments saying it was not; it is kept, as the page filter is, and the sheet's closing empties it even when the page goes away with the sheet open (AC-20).
