# Filter Board, Tickets and Planning by epic

The Board, Tickets and Planning pages each get one Epic menu among their header filters, drawn by one shared component, `EpicFilter`. The menu opens with Select all, then a No epic row that selects the tickets that belong to no epic, then a separator and the epics, open ones first and resolved ones after. Every row starts with a checkbox, and an epic row then shows the epic glyph, its code and its title. A search field at the top of the menu narrows the epics as the user types. Choosing epics narrows the page to the tickets whose parent is one of them. The choice is saved with each page's view, Clear empties it, and the Board's address holds it. At 760 px and narrower, Planning and Tickets list Epic in their Filter and sort menu. Planning's own inline Epic menu is removed.

## Decisions

- **One component, `EpicFilter`, in `web/src/components/epics/`, drawn by all three toolbars.** Chosen by the user on 2026-12-05: "there should not be any inlined components per page. There should be a single component that is reused in all the pages it is needed." Rejected: adding an `epic` builder to `useFilterMenus` and letting each page render its menus loop as today, which keeps Epic as one more entry of a page's menu list and leaves a page free to build the epic list again.
- **`EpicFilter` is built on `FilterPopover`.** `FilterPopover` already draws a button with a count badge, the `DropMenu` with a checkbox list and, for an option with a `type`, the type glyph (the `#type` slot fills `TypeGlyph` in `FilterPopover.vue`, which `DropMenuRow.vue` draws for a row with `type`). Epic options carry `type: 'epic'`, so the glyph needs no new markup. Rejected: a new button and menu, which would copy the badge, the disabled state and the phone bottom sheet.
- **One composable, `useEpicFilter`, builds the menu's options.** It takes the chosen codes and returns the menu: open epics, then resolved epics, in the order `useEpics` already gives (`epics` in `useEpics.js`), then any chosen code no epic has any more (listed by its code, as Planning's menu does today), then No epic last in the options, with `pinned: true` on it, the marker `useFilterMenu` copies onto the menu item and `useDropMenuSearch` reads (`useFilterMenus.js` marks Unassigned and No sprint the same way). In a searchable checkbox menu `view` in `useDropMenuSearch.js` lists Select all, then the pinned rows, then a separator, then the rest, so the menu shows Select all, No epic, a separator, then the epics. When the project has no epic and no chosen code, `useEpicFilter` returns no options at all, so the menu is empty (see the next Decision). The toolbars' component and the phone menu both read it, so the list is built in one place. Rejected: the phone menu keeping its own list from the page's `menus`, which would make Planning's removal of its inline menu drop Epic from the phone.
- **The Epic menu is not one of a page's `menus`.** The `menus` of Board, Tickets and Planning stay the menus `useFilterMenus` builds from the tickets (Type, Priority, Assignee, Label, Sprint, Column). Epic is drawn after them by `EpicFilter`, and the phone's Filter and sort menu adds it from `useEpicFilter` beside them.
- **No epic is the value `NONE`, as Unassigned and No sprint are.** `matchesFilters` tests the `epic` filter so that `NONE` passes a ticket that is not an epic and has no `parent`, and picking an epic and No epic together lists both groups. An epic is not a ticket with no epic, so No epic never lists the epics, whether or not the page shows them.
- **"No epics" is `DropMenu`'s empty row, shown when the menu has no options.** `DropMenu.vue` draws one dimmed row of its `noDataText` (`aria-disabled`: the arrows can rest on it, as on any disabled menu item, and a pick ignores it) only while `items` is empty; a pinned row counts as an item, so a menu that lists No epic never shows it. `EpicFilter` passes `no-data-text="No epics"` through `FilterPopover`, and `useEpicFilter` lists No epic only when an epic, a chosen code or a chosen No epic is there to list. A project with no epic therefore shows the "No epics" row alone, with no No epic row and no Select all, since No epic would select every ticket there. This changes the approved layout, which put "No epics" above No epic; the merged `DropMenu` cannot draw both without a change to a shared component that would also add a "No items" row above Unassigned. `useEpicFilter` adds no such row and `useFilterMenu` passes no `disabled`. Rejected: a disabled option row, which the arrows can focus.
- **The Board and Tickets pages gain an `epic` key in their filters.** Planning has it already. The key joins `DEFAULT_FILTERS` of `useBoardView.js`, and the Tickets page's filter keys, so the saved view, Clear, `anyMenuFilter`, the count and the board address include it with no other code. `useFilterUrl` and `useFilterQuery` derive the address keys from `DEFAULT_FILTERS`, so the Board's address gets `epic[0]=DEV-0017` unchanged.
- **The Epic menu is listed even while the Board hides epic cards.** The menu reads every visible epic from `useEpics`, and the board's lanes hide epic cards through `useBoardEpics`; the filter narrows to tickets whose parent is the epic, whether or not the epic's own card shows.
- **The Board's announcement is unchanged.** The ticket's Accessibility paragraph says `useBoardFilterAnnouncement` counts the Epic filter with the others. The composable watches only the search text and announces `shown`, the number of tickets the lanes show, which the epic filter narrows like any filter. The Board's count (`aria-live="polite"`, "N of M tickets") also follows it. Neither changes. Announcing a menu change is outside this ticket, and this Decision corrects the ticket's line.
- **Select all and the search field come from `searchable`.** DEV-0174 made Select all automatic for every searchable checkbox menu, with no prop of its own, and `FilterPopover` already passes `searchable`, `searchAriaLabel` and the `pickAll` event to its model (`pickAll` in `useFilterMenu.js`). `EpicFilter` sets `searchable` and `search-aria-label="Search epics"`, which is also the field's placeholder (`DropMenu.vue` binds `searchAriaLabel` to `:placeholder`). Enter in an empty field picks nothing, and Enter after text picks the first matching epic, never No epic.
- **The phone's Epic submenu has no search field, no Select all and no glyph.** The phone's Filter and sort menu is a radio-style action menu whose submenus carry no field or Select all (DEV-0174, `useDropMenuSearch.js` `view` returns the list as is while a submenu is open), and `useFilterSortMenu.js` copies only `prio`, `handle` and `nobody` onto a submenu row, with no `type` and no `pinned`. The Epic submenu follows it: checkbox rows labelled by code and title, the epics in the order of `useEpicFilter`, then No epic last. Rejected: adding `type` to every submenu row, which would draw a glyph in the Type submenu too, a visible change nobody approved.
- **The Epic menu is last among a toolbar's menus, before Clear.** Each toolbar draws it inside its scrolling filter row, so it scrolls sideways with the other menus when the row is short of room.
- **A viewer gets the menu.** Filtering writes nothing. The server, the CLI, the MCP tools and the API are unchanged.

## User Stories

**US-1. As someone working through an epic on the Board**, _I want an Epic menu among the filters, listing each epic by code and title with its glyph_, **so that** _I narrow the board to one epic's tickets in a few picks_. Where: this ticket.

**US-2. As someone on the Tickets page**, _I want the same Epic menu among its filters_, **so that** _I list one epic's tickets in the table_. Where: this ticket.

**US-3. As someone on the Planning page**, _I want its Epic menu to be the same component the other pages use, in place of the menu Planning builds itself_, **so that** _the menu looks and works the same on every page_. Where: this ticket.

**US-4. As someone looking for work no epic covers**, _I want a No epic row in the menu_, **so that** _I list the tickets that belong to no epic, on its own or beside chosen epics_. Where: this ticket.

**US-5. As someone with many epics**, _I want a search field at the top of the menu that narrows the epics as I type_, **so that** _I find an epic in a few keystrokes_. Where: sibling: Narrow a dropdown menu's items with a search field (DEV-0174), which builds the field; this ticket turns it on for the Epic menu.

**US-6. As someone on a phone**, _I want Epic in the Filter and sort menu of the Planning and Tickets pages_, **so that** _I filter by epic at 390 px as I do on a desktop_. Where: this ticket.

**US-7. As someone who comes back to a page**, _I want Clear to empty the Epic choice with the other filters, and a reload to keep it_, **so that** _the page shows what I left_. Where: this ticket.

**US-8. As someone sharing a view of the board**, _I want the board's address to hold the epics I chose_, **so that** _a link opens the same narrowed board_. Where: this ticket.

**US-9. As a viewer without write access**, _I want the Epic menu as a writer has it_, **so that** _I narrow any page to one epic_. Where: exists: `FilterPopover.vue` has no write check, and the toolbars show their menus to a viewer today.

**US-10. As someone whose teammate or agent files an epic from the CLI**, _I want the epic in the menu without a reload_, **so that** _the menu never lags the project_. Where: exists: `useBoard.js` `tickets`, which `useLiveUpdates.js` reloads on every event, feeds `useEpics.js` `epics`.

## Acceptance Criteria

- AC-1: The Board's header shall show an Epic button after its Label menu and before Clear, reading "Epic". (US-1)
- AC-2: When the Epic menu opens, the menu shall list Select all, No epic and a separator, then the open epics and the resolved epics, in the order of the Epics card, each row starting with a checkbox and an epic row continuing with the epic glyph (drawn in the dim color for a resolved epic), its code and its title, with no check mark at its end, followed by any chosen code no epic has any more, listed by its code alone. (US-1, US-3)
- AC-3: When the user picks epics on the Board, the Board shall show only the tickets whose parent is one of the chosen epics, and the Epic button shall show the number chosen. (US-1)
- AC-4: While an Epic choice narrows the Board, the Board's count shall read "N of M tickets" for the tickets the lanes show, and the announcement of a search query's matches shall count only the tickets the lanes show. (US-1)
- AC-5: While the Board hides epic cards, the Epic menu shall still list every visible epic. (US-1)
- AC-6: The Tickets page's header shall show the Epic button after its other filter menus and before Clear, and picking epics shall narrow the table to the tickets whose parent is one of them, with the count sentence following. (US-2)
- AC-7: While the Tickets page lists no ticket or its load failed, the Epic button shall be disabled with the page's other menus. (US-2)
- AC-8: The Planning page's header shall show the same component after its other filter menus and before Clear, with the rows of AC-2, and picking epics shall narrow the page's tickets as before, with the saved choice of a person who used the inline menu still read. (US-3)
- AC-9: While the Planning page is empty or failed, the Epic button shall be disabled with the page's other menus. (US-3)
- AC-10: The Board, Tickets and Planning toolbars shall each draw `EpicFilter`, and no page shall build a list of epics for a filter menu of its own. (US-3)
- AC-11: The Epic menu shall list a No epic row under Select all, and when it is chosen the page shall show only the tickets that are not epics and have no parent. (US-4)
- AC-12: When No epic and one or more epics are chosen together, the page shall show the tickets of those epics and the tickets with no parent. (US-4)
- AC-13: If the menu lists no epic and no chosen code, then the Epic menu shall show the dimmed row "No epics", which a pick ignores, with no No epic row and no Select all. (US-4)
- AC-14: When the Epic menu opens, the menu shall show a search field named "Search epics", which is also its placeholder, and typing shall narrow the rows to the epics whose code or title holds the text, ignoring case. (US-5)
- AC-15: While a query narrows the Epic menu, the No epic row shall stay listed. (US-5)
- AC-16: The Epic button shall be the last filter menu in a toolbar's Tab order, before Clear, and its keys shall be those of the other filter menus: Enter or Space opens it, the search field takes focus, and Escape closes it with focus back on the button. (US-5)
- AC-17: While the window is 760 px wide or narrower, the Filter and sort menu of the Planning page and the Tickets page shall list Epic after the other filters, its submenu holding a checkbox row for each epic, by code and title with no glyph, then No epic, with no search field and no Select all, and a pick shall toggle the epic; while the Epic menu has no option, its submenu shall hold one dimmed "No epics" row that a pick ignores. (US-6)
- AC-18: While an Epic choice is made, the Filter and sort button's badge shall count the Epic menu with the other menus that have a choice, and Clear filters shall empty it. (US-6)
- AC-19: When the user activates Clear, the page shall empty the Epic choice with the other filters, and Clear shall show while the Epic menu is the only one with a choice. (US-7)
- AC-20: When the Board, Tickets or Planning page loads, the page shall restore the Epic choice it saved, and where a saved Epic list is unreadable it shall keep the empty default and still read the other filters. (US-7)
- AC-21: While epics are chosen on the Board, the Board's address shall hold one key per choice, `epic[0]`, `epic[1]` and so on, with No epic as `none`. (US-8)
- AC-22: When the Board opens with `epic` keys in its address, the Board shall set its Epic choice from them. (US-8)
- AC-23: Where the viewer has no write access, each page shall show the Epic menu and let it narrow the page as for a writer. (US-9)
- AC-24: When an epic is filed, renamed or archived elsewhere, the Epic menu shall show the change on its next opening without a reload. (US-10)
- AC-26: When the user activates Select all in the Epic menu, the page shall show only the tickets whose parent is one of the epics the menu lists, with no ticket that has no parent, and No epic shall stay unchosen; under a query the action shall apply to the listed matches only. (US-5)
- AC-25: The Epic button's accessible name shall be "Epic", and with a choice it shall add the count; each row shall be a `menuitemcheckbox` named by the epic's code and title, with the glyph adding nothing to the name. (US-1)

## Design

### The `epic` filter rule

`matchesFilters` in `web/src/composables/useTicketView.js` changes its `epic` line from `f.epic.includes(t.parent)` to a private `matchesEpic`. A ticket with a parent passes when its parent is chosen, as the line did before, and a ticket passes when `NONE` is chosen, it is not an epic (`t.type !== 'epic'`) and it has no `parent`. The Board's `filterTickets` (`useBoardView.js`), the Tickets page's `rows` (`useTicketsView.js`) and the Planning page's `usePlanningFilter.js` call `matchesFilters`, so all three pick up the rule. Tested in a new `web/tests/useTicketView.test.js`: a parent in the chosen list, a parent outside it, `NONE` with and without a parent, `NONE` with an epic ticket (not passed), `NONE` beside an epic, and an empty list that filters nothing.

### `useEpicFilter`

`web/src/composables/useEpicFilter.js`. Interface: `useEpicFilter(chosen)`, where `chosen` is a ref or getter of the chosen codes (read with `toValue`), returning `{ menu }`, a computed `{ key: 'epic', label: 'Epic', options }`, the shape of a `FilterMenu` in `useFilterMenus.js`. Options, in order:

```
open epics        { value: code, label: "CODE Title", type: 'epic' }
resolved epics    the same, after the open ones (the order of epics in useEpics)
chosen but gone   { value: code, label: code }
No epic           { value: NONE, label: 'No epic', pinned: true }
```

No epic is listed only when at least one of the first three groups is not empty or `NONE` is chosen, so a project with no epic gets an empty `options` list and `FilterPopover` shows `noDataText`.

Data flow: `useEpics().epics` (open, then resolved, epics of columns the board shows) and the chosen codes give the first three groups; `NONE` comes from `useTicketView`. A chosen `NONE` is never treated as a gone code. The composable holds no state of its own, so each caller gets its own computed over the shared epics, and it creates no watcher. The "No epics" row is not an option: `EpicFilter` sets `noDataText`. Errors: none; a missing `title` leaves the label as the code. Tested in a new `web/tests/useEpicFilter.test.js`: order, labels, the glyph type, a gone code listed by its code, No epic last with `pinned: true`, no options with no epic and nothing chosen, and a live change to the tickets changing the options.

### `EpicFilter`

`web/src/components/epics/EpicFilter.vue`, an organism of the epics folder made of `FilterPopover`. Interface: `v-model` (the chosen codes, `string[]`) and `disabled` (`makeDisabledProps`). It sets `text="Epic"`, `searchable`, `search-aria-label="Search epics"` (the props `makeSearchableProps` in `web/src/props/makeSearchableProps.js` declares, which `FilterPopover` passes to `DropMenu`), passes `disabled` through, and sets `no-data-text="No epics"`. It sets no prop for Select all: `useDropMenuSearch.js` adds the row to every searchable checkbox menu that has an epic to tick. The shared mockup, `/Users/lioneil/Code/lioneil/diskette/docs/dev/done/DEV-0174/mockup/index.html`, shows the menu with its rows, Select all, the search field and the keys. The user approved the shared mockup on 2026-12-05, with its Rows control set to Checkbox. Every row of the menu, Select all and No epic included, starts with the native `Checkbox` control (`web/src/components/controls/Checkbox.vue`, added by DEV-0174), then the epic glyph, code and title for an epic, with no check mark at the end. The menu's order is Select all, No epic, a separator, then the epics. A query that matches no epic leaves No epic, a separator, then the dim "No matches" row, with no Select all. Select all ticks every epic the query leaves listed, reads Deselect all when all are ticked, shows `aria-checked="mixed"` when some are, and never ticks No epic.

```
EpicFilter (v-model, disabled)
  FilterPopover (text="Epic", :options, searchable, search-aria-label="Search epics", no-data-text="No epics", :disabled)
```

Data flow: it calls `useEpicFilter(model)` and passes `menu.options` to `FilterPopover`, which toggles values in the model. The glyph comes from `FilterPopover`'s `#type` slot. The checkbox comes from `DropMenuRow.vue` (a `Checkbox` on every `menuitemcheckbox` row), and the Select all row and the pinned order from `view` in `useDropMenuSearch.js`; a glyph-less No epic row keeps the empty leading slot, so it aligns with the others. Tested in a new `web/tests/EpicFilter.test.js`: the button's text and badge, a pick updating the model, the rows with the glyph, the disabled state, the search field's name and placeholder, No epic staying listed under a query that matches nothing, Enter in the empty field picking nothing, the "No epics" row alone in a project with no epic, and Select all ticking the listed epics and leaving No epic unticked.

### Board and Tickets filters

`DEFAULT_FILTERS` in `useBoardView.js` gains `epic: []`, so `restore`, `save`, `filtering`, `clear` and `anyMenuFilter` in `useBoardFilters.js` and `useFilterUrl.js` include it. `useTicketsView.js` keeps `MENU_KEYS` for the menus `buildMenus` makes, and its restore, `anyMenuFilter` and `clear` read a new `FILTER_KEYS` that adds `epic`; `filters` gains `epic: []`. The JSDoc types of the filters and of `menus` follow. Tested by extending `useBoardViewRestore.test.js` (restore and an unreadable epic list), `useBoardFilters.test.js` (`anyMenuFilter`, `clear`, the count), `useFilterUrl.test.js` (`epic[0]` written and read, `none`) and `useTicketsView.test.js` (restore, `clear`, `rows`).

### Toolbars and the phone menu

`BoardToolbar.vue`, `TicketsToolbar.vue` and `PlanningToolbar.vue` each draw `EpicFilter`, with its `v-model` on `filters.epic`, inside their scrolling filter row after the `FilterPopover` loop; Tickets and Planning pass their existing disabled state. `usePlanningView.js` drops its inline `epicMenu`, the `useEpics` import and the `epicGone` code from `menus`. `useFilterSortMenu.js` reads `useEpicFilter(() => filters.epic)` and appends its menu after the page's menus, in the rows, the picks and the count; its submenu rows copy `prio`, `handle` and `nobody` only, so the Epic rows have a checkbox, a code and a title and no glyph, and No epic is the last row. Tested by moving the Epic cases of `usePlanningView.test.js` to `useEpicFilter.test.js`, extending `useFilterSortMenu.test.js` (Epic after Column on Planning and after Column on Tickets, its picks, its count, No epic) and `BoardToolbar.test.js`, `TicketsMainWindow.test.js` and `PlanningMainWindow.test.js` (the button shows, and a pick narrows the page).

## Verification Plan

### VP-1: The rule and the options (covers AC-2, AC-5, AC-11, AC-12, AC-13, AC-24)

- **Preconditions:** the web unit suite.
- **Expectations:** `matchesFilters` passes a ticket by its parent or, with No epic chosen, by being a non-epic with no parent; `useEpicFilter` lists open epics, resolved epics, gone codes, then No epic, and follows a change to the tickets.
- **Verified when:** `useTicketView.test.js` and `useEpicFilter.test.js` pass with a case for each rule above, and each test fails with its rule broken.

### VP-2: The Board's Epic menu (covers AC-1, AC-3, AC-4, AC-5, AC-25)

- **Preconditions:** the unit suite; a served board from a scratch project with two epics and children, opened at 1440 px; epic cards hidden on the board.
- **Expectations:** the Epic button follows Label and reads "Epic"; the menu lists Select all, No epic and a separator, then the epics, each row starting with a checkbox and each epic row continuing with the glyph, code and title; picking one epic leaves only its children and the badge reads 1; the count reads "N of M tickets"; the accessibility tree names the button and each row as AC-25 says.
- **Verified when:** the Board test passes and the browser shows each outcome, with the accessibility tree read for the names.

### VP-3: The Tickets page's Epic menu (covers AC-6, AC-7)

- **Preconditions:** the unit suite; the served Tickets page of the same project at 1440 px.
- **Expectations:** the Epic button follows Column and Clear; picking an epic narrows the table and its count; it is disabled while no ticket is listed.
- **Verified when:** the Tickets tests pass and the browser shows the narrowing, and a project with no ticket shows the button disabled.

### VP-4: Planning uses the shared component (covers AC-2, AC-8, AC-9, AC-10)

- **Preconditions:** the unit suite; the served Planning page at 1440 px; a browser holding a saved Planning view with an epic chosen.
- **Expectations:** the Epic button follows Column; its rows and glyph are the Board's; the saved epic is still chosen after the update; `usePlanningView` returns no `epic` entry in `menus`; the three toolbars import `EpicFilter`.
- **Verified when:** `usePlanningView.test.js` and `PlanningMainWindow.test.js` pass, a search of `web/src` finds `epicMenu` nowhere, and the browser shows the saved choice and the rows.

### VP-5: No epic and No epics (covers AC-11, AC-12, AC-13)

- **Preconditions:** the served Board, Tickets and Planning pages with epics; then a project with no epic.
- **Expectations:** No epic is the row under Select all and lists the tickets with no parent and leaves the epics out; with an epic chosen too, both groups show; in a project with no epic the menu shows one dimmed "No epics" row alone, with no No epic and no Select all, that a click or Enter does not pick.
- **Verified when:** the browser shows each case on the three pages, and the unit cases of VP-1 pass.

### VP-6: Search and keys (covers AC-14, AC-15, AC-16, AC-26)

- **Preconditions:** the served pages with at least three epics.
- **Expectations:** opening the menu puts focus in a field named and placeholdered "Search epics"; Enter in the empty field picks nothing; typing a code or a title fragment narrows the rows ignoring case; No epic stays under a query that matches nothing, followed by a separator and "No matches"; Tab order ends with Epic before Clear; Escape closes the menu with focus on the button.
- **Verified when:** `EpicFilter.test.js` passes with the search and No epic cases, and a person tries the keys on each page and sees each outcome.

### VP-6b: Select all (covers AC-26)

- **Preconditions:** the served pages with at least three epics and a ticket with no epic.
- **Expectations:** Select all is the first row, No epic the second, then a separator; activating it ticks every listed epic and leaves No epic unticked, so the page shows only tickets with an epic parent in that list and none without a parent; under a query it ticks the matches only; it then reads Deselect all.
- **Verified when:** `EpicFilter.test.js` passes with the Select all cases and the browser shows the narrowed Board, Tickets and Planning pages.

### VP-7: The phone's Filter and sort menu (covers AC-17, AC-18)

- **Preconditions:** the unit suite; the served Planning and Tickets pages at 390 px.
- **Expectations:** the menu lists Epic after the other filters; its submenu shows a checkbox row per epic by code and title, then No epic, with no field and no Select all; a pick toggles the epic and the badge counts it; Clear filters empties it.
- **Verified when:** `useFilterSortMenu.test.js` passes with the Epic cases and the browser shows the submenu, a pick, the badge and Clear filters on both pages.

### VP-8: Clear and reload (covers AC-19, AC-20)

- **Preconditions:** the unit suite; the served pages.
- **Expectations:** Clear empties the Epic choice and shows while only Epic has a choice; after a reload each page shows the epic it had; a saved view whose `epic` list is not a list of strings leaves the default and the other filters read.
- **Verified when:** the restore tests pass with the unreadable case, and the browser shows Clear and the reload on the three pages.

### VP-9: The Board's address (covers AC-21, AC-22)

- **Preconditions:** the unit suite; the served Board.
- **Expectations:** choosing an epic writes `epic[0]=DEV-0017` to the address without a history entry, No epic writes `epic[0]=none`; opening an address with epic keys sets the choice.
- **Verified when:** `useFilterUrl.test.js` passes with the write, the read and `none`, and the browser's address bar shows each.

### VP-10: A viewer and a live change (covers AC-23, AC-24)

- **Preconditions:** the served board with write access off; a terminal in the project.
- **Expectations:** a viewer opens the Epic menu and narrows each page; an epic filed from the CLI shows in the menu on its next opening with no reload.
- **Verified when:** both outcomes are seen in the browser.

### VP-11: Look and states (covers AC-1, AC-6, AC-8, AC-16)

- **Preconditions:** the served Board, Tickets and Planning pages, in the light and the dark theme, at 1440 px and 390 px.
- **Expectations:** the button and rows show hover, focus and an open menu as the other filter menus do, with legible contrast in both themes; the menu is a bottom sheet at 390 px on the Board; no sideways page scroll at either width; the approved mockup is the reference.
- **Verified when:** each state matches the approved mockup (approved 2026-12-05, Rows set to Checkbox) on each page, and the page's width equals the window's at both sizes.

## Amendments

- 2026-12-05: Refreshed against the merged dropdown search field. `EpicFilter` sets only `searchable` and `search-aria-label` (Select all is automatic, with no opt-in prop); No epic carries `pinned: true`, which `useDropMenuSearch.js` reads to list it under Select all, with "No matches" after a separator when a query matches no epic; the field's placeholder is its name; Enter in an empty field picks nothing. The "No epics" row only shows when `DropMenu` has no items, so `useEpicFilter` lists No epic only when an epic or a choice exists, and a project with no epic shows "No epics" alone (AC-13 changed, a decision for the user). The phone's Epic submenu has no glyph, field or Select all, and lists No epic last (AC-17 changed).
- 2026-12-05: A resolved epic's glyph is drawn dim, as `TypeGlyph` draws it with `disabled`, as the approved mockup shows (`epicRow`); `useEpicFilter` marks a resolved epic with `resolved`, `useFilterMenu` copies it and `FilterPopover` binds it to the glyph (AC-2 changed). The phone's Epic submenu shows one dimmed "No epics" row while the menu has no option, the same empty state the desktop menu shows (AC-17 changed); `useFilterSortMenu` builds it from the menu's `noDataText`, as a `disabled` item that `DropMenu` draws dimmed and does not pick.
- 2026-12-05: The dimmed "No epics" row is `DropMenu`'s existing empty row, a `menuitem` with `aria-disabled`, so the arrows can rest on it as on any disabled menu item; a pick ignores it (AC-13, AC-17 and VP-5 changed).
