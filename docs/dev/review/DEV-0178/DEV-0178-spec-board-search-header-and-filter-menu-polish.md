# Board search header and filter menu polish

The Board page's search becomes a magnifier button in the page header. Activating it, or pressing "/", turns the whole header into a search field that narrows the board by code or title, and Escape or the clear button turns it back. The search is one organism, `SearchHeader`, which DEV-0175 reuses for the Planning page's Epics card. The board's filter menus also improve: the Type menu leads each row with the type's glyph, and a menu with no items shows a dimmed row that says so, such as "No labels", in place of an empty box.

## Decisions

- **One organism, `SearchHeader`, made of `SearchHeaderButton` and `SearchHeaderField` and a slot.** Chosen by the user on 2026-11-20. Rejected: a container and a button sharing state through provide and inject, which splits one control in two; and an overlay over the header, which has to copy the header's background and leaves the covered controls in the Tab order.
- **`SearchHeader` has a default slot and an `append` slot.** Closed, it lays out the default slot, the button, then the `append` slot; open, it shows the field alone. The Board's title and count go in the default slot and its menus in `append`; the Epics card's title and count go in the default slot and its + button in `append`. Shown in the approved mockup.
- **A page puts its title inside `SearchHeader` through a new `PageHeaderTitle`.** `PageHeader`'s `title` prop becomes optional; a page that searches leaves it out and puts `PageHeaderTitle` in `SearchHeader`'s default slot, so the title hides with the rest. Rejected: search props on `PageHeader`, which give a shell a search API that cards would need again.
- **The closed header stays laid out under the field, hidden with `visibility`.** Both faces share one grid cell; while the field is open the closed face is `visibility: hidden` and `opacity: 0`, so its controls leave the Tab order and the accessibility tree, and the search button keeps its place for the closing flight to measure. Rejected: `v-show`, whose `display: none` measures the button as a zero rect, so the magnifier flew to the window's corner on close and the closed face could not fade; and `inert` under an overlay, as above.
- **The ticket count is announced while it is hidden.** The count's live region is hidden with the closed header, so a pause in typing announces the matches through `useAnnounce`, in the Planning page's words ("No tickets match", "1 ticket matches", "12 tickets match") after its 500 ms pause (`usePlanningFilterAnnouncement.js`). Rejected: keeping the hidden count rendered for screen readers only, which leaves two live regions saying the same thing in two phrasings.
- **The clear button is the search button's size.** 36 px, and 40 px at phone width, with an 18 px icon. Asked for by the user on 2026-11-20 while reviewing the mockup.
- **At 390 px the open search header is one row.** The closed Board header wraps onto two rows (title row, menus row); the open one holds only the field, so the board below moves up while searching. Shown in the approved mockup.
- **`TicketTypeMenu` is not reused whole.** It is a single-choice picker whose trigger is the ticket's glyph; the filter is a multi-choice menu with a named button and a count badge. What it does for its rows is reused: `DropMenu`'s `type` slot filled with `TypeGlyph`.
- **An empty menu shows a row instead of a disabled button.** The user asked for an empty state. The row is `DropMenu`'s new `noDataText`, Vuetify's name for it, so DEV-0174's "No matches" row is the same row.
- **The Planning page keeps its search field.** The user asked for the Board page; the Epics card's search is DEV-0175.

## User Stories

**US-1. As someone filtering by label**, _I want the Label menu to say "No labels" when no ticket has one_, **so that** _the menu does not open as an empty white box_. Where: this ticket.

**US-2. As someone filtering by type**, _I want each Type row to lead with the type's glyph, as the drawer's type menu does_, **so that** _I find a type at a glance_. Where: this ticket.

**US-3. As someone on the board**, _I want the search as a magnifier button among the header's tools_, **so that** _the filter menus get the room the field took_. Where: this ticket.

**US-4. As someone searching the board**, _I want the button, Enter, Space or "/" to turn the whole header into a search field with focus in it_, **so that** _I type at once_. Where: this ticket.

**US-5. As someone typing a query**, _I want the board to narrow by code or title as it does today_, **so that** _searching works the same_. Where: exists: `useBoardView.js` `filterTickets`, through `useTicketMatch.js` `matchesText`.

**US-6. As someone done searching**, _I want Escape, or the clear button on an empty field, to close the search and return focus to the button, and Tab out of a field with a query to keep it_, **so that** _I leave without losing a query I still need_. Where: this ticket.

**US-7. As someone coming back to the board with a query set**, _I want the search open with that query_, **so that** _I see why the board is narrowed_. Where: this ticket.

**US-8. As a screen reader user**, _I want the button named, its shortcut exposed, and the number of matches announced when I pause typing_, **so that** _I hear the count the field hides_. Where: this ticket.

**US-9. As the developer of the Epics card search**, _I want to build it from the same component_, **so that** _both headers behave alike_. Where: this ticket builds `SearchHeader` to serve any host; the Epics card's use of it is sibling: DEV-0175.

## Acceptance Criteria

- AC-1: The Board page header shall show a search button holding the magnifier, named "Filter by code or title", with the title "Filter by code or title (/)" and `aria-keyshortcuts="/"`, in place of today's search field, before the filter menus. (US-3, US-8)
- AC-2: When the user clicks the search button or presses Enter or Space on it, the search header shall show a search field across the whole page header, named "Filter by code or title", in place of the title, the count, the filter menus, Clear, the divider and the sort, with focus in the field. (US-4)
- AC-3: When the user presses "/" on the Board page with no field taking the typing, the search header shall open with focus in the field. (US-4)
- AC-4: While the search header is open, when the user types, the board shall show only the tickets whose code or title contains the text, ignoring case. (US-5)
- AC-5: While the search header is open, the search header shall show a clear button named "Clear search", the size of the search button: 36 px, and 40 px at phone width. (US-6)
- AC-6: When the user activates the clear button while the field holds text, the search header shall empty the field and keep focus in it. (US-6)
- AC-7: When the user activates the clear button on an empty field, the search header shall close. (US-6)
- AC-8: When the user presses Escape in the field, the search header shall close with an empty query. (US-6)
- AC-9: When focus leaves an empty field, the search header shall close without moving focus. (US-6)
- AC-10: When focus leaves a field that holds text, the search header shall stay open with that text. (US-6)
- AC-11: When the Board page shows with a query already set, the search header shall be open with the query in the field. (US-7)
- AC-12: While the search header is open, when typing pauses for 500 ms, the app shall announce the number of matching tickets as "No tickets match", "1 ticket matches" or "N tickets match". (US-8)
- AC-13: When the search header opens, the search header shall slide the magnifier from the search button to the start of the header in 280 ms with `--ease-out`, while the closed header fades out and the text and clear button fade in. (US-4)
- AC-14: When the search header closes, the search header shall run the opening motion back in 240 ms. (US-6)
- AC-15: Where the user prefers reduced motion, the search header shall swap the closed and the open header with no movement and no fade. (US-4, US-6)
- AC-16: While the main area is wider than 940 px, the open search header shall keep the closed page header's height. (US-4)
- AC-17: While the closed page header wraps onto two rows, the open search header shall be one row holding the field. (US-4)
- AC-18: The Type filter menu shall lead each row with that type's `TypeGlyph`, on the Board page and in the Planning page's desktop toolbar. (US-2)
- AC-19: If a filter menu has no items, then the menu shall show one dimmed row with the menu's empty text: "No labels" for Label, "No types" for Type, "No priorities" for Priority, "No epics" for the Planning page's Epic menu. (US-1)
- AC-20: When a filter menu with no items opens, the menu shall put focus on its empty row, exposed as a `menuitem` with `aria-disabled="true"`. (US-1, US-8)
- AC-21: Where the viewer has no write access, the Board page header shall show the search button and the filter menus as for a writer. (US-3)
- AC-22: The `SearchHeader` component shall work in any host, given a `v-model` query, a `label`, an optional `placeholder` that defaults to the label, an optional `shortcut` key, a default slot and an `append` slot, with no dependence on `PageHeader`. (US-9)
- AC-23: When the search header closes from Escape or the clear button, the search header shall move focus to the search button. (US-6)

## Design

### SearchHeader

An organism with the generic name `SearchHeader`, in `web/src/components/shells/` beside `PageHeader`, since the generic folders hold atoms and molecules. Interface: `v-model` (the query), `label` (the button's and the field's accessible name), `placeholder` (defaults to `label`), `shortcut` (the key shown in the button's title and `aria-keyshortcuts`, and bound to open it; `null` for none), a default slot and an `append` slot. It exposes `open()`, so a host can open it from a key of its own, as DEV-0175's Shift+F at phone width needs.

```
SearchHeader (shells/)
  Flex.search-header (row, fills its host's row)
    closed face (v-show when closed)
      slot (default)
      SearchHeaderButton (label, shortcut)
      slot name="append"
    SearchHeaderField (v-if open; v-model, label, placeholder)
```

It holds the open state and starts open when the query is not empty. Opening focuses the field; closing from Escape or the clear button returns focus to the button, and closing on blur leaves focus alone. The motion measures the button's magnifier before the swap and slides the field's magnifier from there (a FLIP), with the fades of AC-13 and AC-14; under `prefers-reduced-motion: reduce` it swaps with neither. Tested in a new `web/tests/SearchHeader.test.js`: open by click and by the shortcut, focus on open and on close, Escape, clear on text and on empty, blur on empty and with text, open on mount with a query, slots and labels, and the animated path with `animate` stubbed (the flight's start, the close waiting for the animation, a second close ignored, an open during a close).

### SearchHeaderButton and SearchHeaderField

`SearchHeaderButton` is a molecule in `controls/`: an icon `Button` holding `IconSearch`, named by `label`, titled "`label` (`shortcut`)" when a shortcut is given, with `aria-keyshortcuts`. `SearchHeaderField` is a molecule in `controls/`: a `SearchInput` at `size="large"`, `variant="plain"`, `clearable`, `persistent-clear`, `:shortcut="false"`, with no focus ring, emitting `close` on Escape, on the clear button with no text, and on blur with no text. Their parts of `SearchHeader.test.js` cover them, with a case each for the button's name and title.

### SearchInput

Gains Vuetify's `persistentClear` prop, which shows the clear button whenever the field shows, and a `click:clear` event sent on every press of it. The clear button keeps today's 18 px square in every other field; `SearchHeaderField` sizes it as the search button. `web/tests/SearchInput.test.js` gains the two cases.

### PageHeader and PageHeaderTitle

`PageHeader`'s `title` becomes optional. `PageHeaderTitle`, a new component in `shells/`, draws the page heading with the look `page-header-title` has today; `PageHeader` draws its `title` through it, and a page that searches puts it in `SearchHeader`'s default slot. Planning keeps passing `title`. `web/tests/PageHeader.test.js` gains a case without a title.

### BoardToolbar

Replaces its `SearchInput` with `SearchHeader` (`label="Filter by code or title"`, `shortcut="/"`, `v-model` on `useBoardView`'s `text`): `PageHeaderTitle` and the count in the default slot, the filter menus, Clear, the divider and the sort in `append`. The narrow layout keeps its container rule at 940 px, moved onto the slot content. A new `useBoardFilterAnnouncement`, the Board's counterpart of `usePlanningFilterAnnouncement`, announces the matches after 500 ms while the query changes; tested with fake timers in a new `web/tests/useBoardFilterAnnouncement.test.js`.

### DropMenu empty row

`DropMenu` gains `noDataText` (default "No items"). With no items, the panel draws one row with that text in `--text-dim`, at a menu row's font and padding, as a `menuitem` with `aria-disabled="true"`, and `useDropMenu`'s `show` focuses it as the first row. Enter and Space on it pick nothing, and Escape closes the menu as from any row. `web/tests/DropMenu.test.js` gains the empty case.

### Type glyphs and the empty texts in the filter menus

`useFilterMenu` passes each option's `type` through to its item, and the Type options of `useBoardFilters` and `usePlanningView` carry `type` with the value. `FilterPopover` fills `DropMenu`'s `type` slot with `TypeGlyph`, the line `TicketTypeMenu.vue` uses, and passes a `noDataText` prop through to `DropMenu`. Each menu definition in `useBoardFilters` and `usePlanningView` that can be empty carries its `noDataText`, which the Board and Planning toolbars pass to `FilterPopover`. `web/tests/useFilterMenu.test.js` gains the `type` case.

## Verification Plan

### VP-1: Opening, typing and closing the search header (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-22, AC-23)

- **Preconditions:** the web unit suite; a board served by `diskette serve` from a scratch copy of a project with tickets, opened at 1440 px.
- **Expectations:** the button opens the field by click, Enter, Space and "/"; typing narrows the board; the clear button, Escape and blur close or keep the field as the criteria say, with focus where they say; returning to the board with a query shows the field open; `SearchHeader` renders and works mounted alone with both slots.
- **Verified when:** `SearchHeader.test.js` and `SearchInput.test.js` pass with a case per criterion, and in the browser each criterion's outcome is seen, including the button's name, title and `aria-keyshortcuts` in the accessibility tree.

### VP-2: Announcing the matches (covers AC-12)

- **Preconditions:** the web unit suite with fake timers.
- **Expectations:** a change of the query announces the matches once, 500 ms after the last change, in the three phrasings.
- **Verified when:** `useBoardFilterAnnouncement.test.js` passes with a case for none, one and many matches and for a burst of typing that announces once.

### VP-3: Motion and layout (covers AC-13, AC-14, AC-15, AC-16, AC-17)

- **Preconditions:** the served board in a real browser at 1440 px and 390 px, in the light and the dark theme, with and without reduced motion emulated.
- **Expectations:** the magnifier slides and the headers fade in the times given; reduced motion swaps them; the open header keeps the closed height at 1440 px and is one row at 390 px; no sideways page scroll.
- **Verified when:** each state matches the approved mockup at both widths and in both themes, and the measured header heights and durations match the criteria.

### VP-4: The filter menus (covers AC-18, AC-19, AC-20)

- **Preconditions:** the web unit suite; the served board with a project whose tickets have no labels, at 1440 px and 390 px, in both themes; the Planning page at 1440 px.
- **Expectations:** the Type menu leads its rows with glyphs on both pages; the Label menu shows "No labels", focused, read as a disabled item; Escape closes it.
- **Verified when:** `DropMenu.test.js` and `useFilterMenu.test.js` pass with the new cases, and the menus look as in the approved mockup, the phone bottom sheets included.

### VP-5: A viewer's board (covers AC-21)

- **Preconditions:** the served board with write access off.
- **Expectations:** the search button and the filter menus show and work as for a writer.
- **Verified when:** a viewer opens the search, types a query that narrows the board, and opens the Label menu.

## Amendments

- 2026-11-20, review: Decision "The closed header is hidden with `v-show`" changed to "The closed header stays laid out under the field, hidden with `visibility`". With `display: none` the closing flight measured the hidden button as a zero rect and the closed face could not fade, so AC-13 and AC-14 failed.
- 2026-11-20, review: AC-19 changed to add "No epics" for the Planning page's Epic menu. The Epic menu opens empty in a project with no epics and showed the default "No items".
