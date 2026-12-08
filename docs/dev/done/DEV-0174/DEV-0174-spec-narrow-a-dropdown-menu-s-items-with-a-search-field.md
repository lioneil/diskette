# Narrow a dropdown menu's items with a search field

A `DropMenu` that opts in with `searchable` shows a search field above its list. Typing narrows the list to the items whose label holds the text, headings and separators stay tidy, and the row that clears a value (Unassigned, No epic, No sprint) stays listed under any text. A query that matches nothing shows a dim "No matches" row. The field takes focus when the menu opens, Down moves into the list, Enter picks the first match, and the number of matches is announced when typing pauses. A checkbox menu with the field also opens its list with a "Select all" row, which ticks every item the query leaves listed and reads "Deselect all" once they are all ticked. Every row of a checkbox menu, searchable or not, leads with a native `Checkbox` control in place of the check mark at the row's end, and in a searchable one the rows that clear a value come right under Select all. The menus that turn the field on are the assignee and epic menus of the ticket drawer and the New ticket modal, and the Assignee, Label and Sprint filter menus of the Board, Tickets and Planning toolbars. `FilterPopover` passes the two new props through to `DropMenu`, so the Epic filter menu that DEV-0206 builds turns the field on with the same two props.

## Decisions

- **`searchable` and `searchAriaLabel` come from a new factory, `makeSearchableProps`, in `web/src/props/`.** `DropMenu`, `FilterPopover`, `FieldChip` and `SelectField` each declare the pair, and `EpicFilter` in DEV-0206 passes it on, so it is a concept that more than one component shares and CLAUDE.md's props rule requires a factory. Rejected: writing the two props by hand in each component, which `local/props-from-factory` then fails.
- **The field appears only where `searchable` is set.** Decided by the user on 2026-12-05. A menu with `searchAriaLabel` and no `searchable` shows no field. Rejected: showing the field whenever a menu passes a label, which gives one prop two meanings.
- **The field is `SearchInput` at `size="small"`, `clearable`, with `shortcut` off.** "/" focuses the board's search, so the field binds no key.
- **The field is outside the element with role `menu`.** A menu's children are menu items, groups and separators only, so the panel becomes a plain container that holds the field and a list with role `menu`. A menu without `searchable` keeps its single element with role `menu`.
- **Filtering is done in `useDropMenu`, on the list it already builds as `view`.** Every index the composable hands out (`pick(i)`, `hoverItem(i)`, `rowIndex`, `itemOf`) then stays an index into the narrowed list, so no caller maps between two lists. Rejected: filtering in the callers' item builders, which would repeat the rules in each.
- **A row that clears a value is marked `pinned: true` on its menu item.** A pinned row stays listed under any query, and counts as a match only when its label holds the query. The item builders (`useFieldMenus`, `useFilterMenus`) set it, so `useDropMenu` needs no knowledge of Unassigned or No epic. Rejected: finding the row by an empty key, which the filter menus do not have (they use the value `NONE`).
- **The query is trimmed and compared in lower case.** "Ali " finds "alice". An all-space query counts as empty.
- **"No matches" is a dim row that the arrows and a pick skip. A checkbox menu draws it after the pinned rows and a separator, and a radio menu draws it first, then a separator, then the pinned rows.** It reuses `DropMenuRow` and the `drop-menu-empty` class that the `noDataText` row has. It has `role` `presentation` so the arrows skip it, which differs from the `noDataText` row, a `menuitem` that `show` can focus. A menu with no items at all keeps its `noDataText` row, and the field narrows nothing there.
- **The number of matches is announced 500 ms after typing pauses, as "No matches", "1 match" or "N matches".** The delay is the one `useBoardFilterAnnouncement` uses (`ANNOUNCE_DELAY`). The count is the items whose label holds the query, leaving out the pinned rows and the Select all row, and it is the same number the Select all row names.
- **Select all is on for every searchable checkbox menu, with no prop of its own.** The row acts on the items a query leaves listed, so it has no meaning without the field; the filter menus are the only searchable checkbox menus today, and a radio or action menu has nothing to tick. `FilterPopover`'s pass-through stays at `searchable` and `searchAriaLabel`, and DEV-0206's `EpicFilter` gets the row from them. Rejected: a third prop, `selectAll`, which every caller of a searchable checkbox menu would have to set to get what the user asked for in all of them.
- **The mockup is approved with checkbox rows, on 2026-12-05.** The user approved `mockup/` with its Rows control set to "Checkbox": a native box at the start of each checkbox row, no check mark at the end, and the clearing row under Select all.
- **A new control, `Checkbox`, draws a native `input` of type `checkbox`.** It is `web/src/components/controls/Checkbox.vue`, shows the browser's own box in `accent-color: var(--accent)`, takes `v-model` (Boolean) and an `indeterminate` Boolean prop (Vuetify's name) that it binds to the input's DOM property, which has no HTML attribute. The user's words: "It should use native, and not from svg icons." Rejected: drawing the box with the `square`, `square-check` and `square-minus` icons, and building on `ControlSelection`, whose input is hidden at `opacity: 0` behind a drawn visual.
- **`DropMenuRow` draws `Checkbox` at the start of every row whose role is `menuitemcheckbox`, searchable menu or not, and the check mark at the end only for a radio row.** This covers the filter menus, the phone Filter and sort submenus (`useFilterSortMenu`, `FilterSortMenu.vue`), Planning's "Done last" row (`usePlanningView`, `SortControl.vue`) and the Tickets phone menu's "Show archived" row (`useTicketsView`). The user folded this sweep into the ticket on 2026-12-05. Out of scope: the task lists of the body editor (Tiptap), and the check mark of radio rows, which stays.
- **Inside a row, the `Checkbox` is display only.** It has `aria-hidden`, `inert`, `tabindex` -1 and no pointer events, so the row, a `Button` with role `menuitemcheckbox`, stays the only control and keeps `aria-checked` as `true`, `false` or `mixed`. A native input inside a `button` breaks the HTML content model for buttons; the user accepted that with the approval of the inert display-only box.
- **In a checkbox menu with Select all, the pinned rows come right under it, then a separator, then the items.** `useDropMenu` does the reordering, so `useFieldMenus` and `useFilterMenus` keep their order, and radio and action menus keep the clearing row where it is. With no match there is no Select all, since nothing is left to tick: the pinned rows come first, then a separator, then "No matches", as the mockup draws it. A radio menu (the drawer's Assignee) draws "No matches", a separator, then the clearing row, as the mockup's drawer state does.
- **Select all is a row `useDropMenu` adds to `view`, followed by the pinned rows and a separator, and a pick on it emits `pickAll`.** Its targets are the listed plain items that are not pinned, not disabled and have no submenu, so it never ticks Unassigned, No epic or No sprint. It reads "Deselect all" when every target is ticked. Its `aria-checked` is `true`, `mixed` or `false`, and its `Checkbox` is checked when all targets are ticked and indeterminate when some are. Under a query it shows the match count as dim text after its label. With no target ("No matches" or no items) it is not listed. Drawn in the mockup (`menus.js`, the `data-bulk` row). Rejected: a footer row, since the user asked for a separated row at the top.
- **`DropMenu` emits `pickAll` with the targets' keys and the new state.** `FilterPopover` turns it into a union or a removal on its model, so one pick changes the selection once and the board filters once.
- **Submenus get no field and no Select all.** Decided by the user on 2026-12-05. The phone Filter and sort menu (`FilterSortMenu`) keeps its submenus as they are, and a menu that sets `searchable` has no submenu items.
- **Open row of the epic menu.** The drawer's epic menu starts with an action row, "Open ABC-0001". It is marked `pinned`, so it stays listed under any query: it opens the current epic and picks no value, so narrowing it away would hide the action. Decided on 2026-12-05. Rejected: filtering it by its label, which hides the action while the user searches for another epic.

## User Stories

**US-1. As a developer who builds a menu**, _I want to opt a `DropMenu` into a search field with one prop and name the field with another_, **so that** _a short menu stays as it is and a long one gets the field_. Where: this ticket.

**US-2. As someone picking a person, an epic, a label or a sprint from a long list**, _I want the field focused when the menu opens, and the list to narrow as I type_, **so that** _I find the item in a few keystrokes_. Where: this ticket.

**US-3. As someone reading a narrowed menu that has headings and separators**, _I want a heading only while an item under it matches, and no separator at the top, at the end or twice in a row_, **so that** _the list never shows an empty group or a stray line_. Where: this ticket.

**US-4. As someone who searched for something that does not exist**, _I want a "No matches" row, and the row that clears the value still listed_, **so that** _I know the search found nothing and can still clear the field's value_. Where: this ticket.

**US-5. As a keyboard user**, _I want Down to move from the field to the first match, Up on the first item to return to the field, Enter in the field to pick the first match, and Escape and Tab to close the menu as they do today_, **so that** _I never leave the keyboard_. Where: this ticket; the closed radio trigger's stepping is exists: `triggerKeydown` in `web/src/composables/useDropMenu.js`.

**US-6. As someone ticking several labels or people in a filter menu**, _I want the query kept after each pick and cleared when the menu closes_, **so that** _I tick several matches in turn and open the menu fresh next time_. Where: this ticket.

**US-7. As someone with a menu open while the data changes**, _I want the same query applied to the new list_, **so that** _a member added from the CLI or an epic filed by an agent shows or hides by the text I typed_. Where: this ticket.

**US-8. As a screen reader user**, _I want the field named for its list, outside the menu element, and the number of matches announced when I pause_, **so that** _I hear what the narrowing did_. Where: this ticket.

**US-9. As someone picking an assignee, an epic, a label or a sprint, or filtering by them**, _I want the field in those menus and no field in the short fixed menus_, **so that** _long lists are searchable and short ones stay uncluttered_. Where: this ticket.

**US-10. As the developer of the Epic filter menu in DEV-0206**, _I want `FilterPopover` to pass `searchable` and `searchAriaLabel` through to `DropMenu`_, **so that** _`EpicFilter` turns the field on without changing this work_. Where: this ticket builds the pass-through; `EpicFilter` is sibling: DEV-0206.

**US-11. As someone on a phone**, _I want the field under the grabber at the top of the bottom sheet, in view while the items scroll_, **so that** _I search a long list with my thumb and the on-screen keyboard_. Where: this ticket.

**US-12. As a viewer without write access**, _I want the field in the board and Planning filter menus that I can open today_, **so that** _I narrow them as a writer does_. Where: this ticket; the drawer chips are read-only for a viewer, exists: `:read-only="!canWrite"` in `web/src/components/ticket/TicketMeta.vue`.

**US-13. As someone filtering by several labels, people or sprints**, _I want a Select all row that ticks every item my query leaves listed, and Deselect all to untick them_, **so that** _I choose a group in one pick, and never tick the row that means nobody or none_. Where: this ticket.

**US-14. As someone choosing in a checkbox menu**, _I want a native checkbox at the start of every row_, **so that** _I see at a glance which rows are ticked, as in any form, in the filter menus, the phone submenus, Done last and Show archived_. Where: this ticket.

**US-15. As a developer who needs a checkbox**, _I want a `Checkbox` control that is the browser's own box with an indeterminate state_, **so that** _every checkbox looks and works alike, and a menu row reuses it_. Where: this ticket.

## Acceptance Criteria

- AC-1: Where a `DropMenu` sets `searchable`, the menu shall show a search field above its list, drawn by `SearchInput` at `size="small"`, clearable, with no "/" key bound; where it does not, the menu shall draw no field and keep its single element with role `menu`. (US-1)
- AC-2: When a menu with the field opens, the menu shall put focus in the field, including a radio menu with a checked item. (US-2)
- AC-3: When the user types in the field, the menu shall list only the items whose label holds the text, ignoring case and the spaces around the text. (US-2)
- AC-4: While a query is set, the menu shall list a heading only when at least one item under it, up to the next heading, is listed. (US-3)
- AC-5: While a query is set, the menu shall list no separator before the first row, after the last row or directly after another separator. (US-3)
- AC-6: While a query is set, the menu shall list every item marked `pinned`, whether or not its label matches, in its place in a radio or action menu and as AC-34 says in a checkbox menu that lists Select all. (US-4)
- AC-7: If no item's label holds the query, then the menu shall show a dim "No matches" row, skipped by the arrows and by a pick, after the pinned rows and a separator in a checkbox menu, and before a separator and the pinned rows in a radio menu. (US-4)
- AC-8: When the user presses Down in the field, the menu shall move focus to the first row, which is Select all when it is listed; when the user presses Up on the first listed item, the menu shall move focus to the field. (US-5)
- AC-9: When the user presses Enter in the field, the menu shall pick the first listed item that matches, is not pinned and is not disabled, skipping the Select all row, and shall pick nothing when none does or when the field holds no text. (US-5)
- AC-10: When the user presses Escape in the field, the menu shall close and return focus to its trigger, with or without text; when the user presses Tab, the menu shall close. (US-5)
- AC-11: When the user picks an item of a checkbox menu, the menu shall keep its query and its open state, and shall keep focus in the field when the pick was Enter in the field. (US-6)
- AC-12: When the menu closes, the menu shall clear its query, so the next opening lists every item. (US-6)
- AC-13: While the menu is open, when its items change, the menu shall list the new items narrowed by the same query. (US-7)
- AC-14: When typing in the field has paused for 500 ms, the app shall announce the number of matches, leaving out the pinned rows and the Select all row, as "No matches", "1 match" or "N matches". (US-8)
- AC-15: Where a menu sets `searchAriaLabel`, the field shall take it as its accessible name, and the field shall not be a child of the element with role `menu`. (US-8)
- AC-16: The assignee and epic menus of the ticket drawer and of the New ticket modal shall show the field, named "Search assignees" and "Search epics"; the Assignee, Label and Sprint filter menus of the Board, Tickets and Planning toolbars shall show it, named "Search assignees", "Search labels" and "Search sprints", wherever the page offers that menu. (US-9)
- AC-17: The Type, Priority, Column and Sort menus, the context menus, the drawer's sprint and type menus, the New ticket modal's other menus, and the submenus of the phone Filter and sort menu shall show no field and no Select all row, and a radio menu such as the drawer's assignee menu shall show no Select all row. (US-9)
- AC-18: Where `FilterPopover` sets `searchable` and `searchAriaLabel`, it shall pass both to its `DropMenu`. (US-10)
- AC-19: While the window is at phone width, a menu with the field shall show it under the grabber at the top of the bottom sheet, and the field shall stay in view while the items scroll, with no sideways page scroll. (US-11)
- AC-20: Where the viewer has no write access, the Board, Tickets and Planning filter menus shall show the field as for a writer, and the drawer's chips shall stay read-only. (US-12)
- AC-21: While a radio menu is closed, its trigger's arrow keys shall step through every item of the menu, whatever the last query was. (US-5)
- AC-22: Where a searchable `DropMenu` has role `menuitemcheckbox` and lists at least one item that can be ticked, the menu shall open its list with a "Select all" row, followed by the pinned rows and a separator. (US-13)
- AC-23: When the user activates Select all, the menu shall tick every listed item that is not pinned and not disabled, shall leave every other row as it was, and the row shall then read "Deselect all". (US-13)
- AC-24: When the user activates Deselect all, the menu shall untick those items only. (US-13)
- AC-25: While some but not all of those items are ticked, the Select all row shall have `aria-checked` set to `mixed`; while all are, `true`; while none, `false`. (US-13)
- AC-26: While a query is set, the Select all row shall show the number of listed matches as "1 match" or "N matches" and act on those items only; where no item matches, the menu shall list no Select all row. (US-13)
- AC-27: When the user activates Select all or Deselect all, the menu shall stay open, keep its query and keep focus on that row. (US-13)
- AC-28: When the Select all row picks, `DropMenu` shall emit `pickAll` once with the keys of the ticked or unticked items, and `FilterPopover` shall add those values to its model or remove them. (US-13)
- AC-29: When the user presses Enter or Space on a row of a checkbox menu, the menu shall pick that row, stay open and keep focus on it; when the user presses Home or End on a row, the menu shall focus the first or last row. (US-5)
- AC-30: The `Checkbox` control shall draw a visible native `input` of type `checkbox` in the accent color, shall bind its `v-model` (Boolean) to the input's `checked`, and shall set the input's DOM property `indeterminate` from its `indeterminate` prop. (US-15)
- AC-31: Every row of a menu whose role is `menuitemcheckbox`, searchable or not, shall draw a `Checkbox` at the start of the row, before its glyph, avatar or mark, and no check mark at the end; a radio row shall keep its check mark and draw no `Checkbox`. (US-14)
- AC-32: The `Checkbox` inside a row shall be display only, with `aria-hidden`, `inert`, `tabindex` -1 and no pointer events, and the row shall keep role `menuitemcheckbox` with `aria-checked` set to `true`, `false` or `mixed`. (US-14)
- AC-33: The Select all row's `Checkbox` shall be checked when every target is ticked and indeterminate when some are. (US-13)
- AC-34: In a checkbox menu that lists Select all, the menu shall list the pinned rows right under it, then a separator, then the items or the "No matches" row. (US-13)
- AC-35: The phone Filter and sort submenus, Planning's "Done last" row and the Tickets phone menu's "Show archived" row shall draw the `Checkbox` of AC-31 and AC-32 and toggle as they do today. (US-14)

## Design

### makeSearchableProps

A props factory in `web/src/props/makeSearchableProps.js`, built as `makeHintProps` is: a `searchableProps` object and `makeSearchableProps(defaults)` that returns it through `applyDefaults`. It declares `searchable` (Boolean, default `false`: a menu shows a search field above its list) and `searchAriaLabel` (String, default `''`: the field's accessible name). `DropMenu`, `FilterPopover`, `FieldChip` and `SelectField` spread it with no argument. `web/tests/makeSearchableProps.test.js` follows `makeHintProps.test.js`.

### The field in DropMenu

With `searchable`, `DropMenu` draws its panel as a plain container and moves role `menu` and the `ariaLabel` to an inner list:

```
Sheet.drop-menu.drop-menu-searchable (no role, data-popover="menu")
  Flex (direction="column", gap="none").drop-menu-body
    SheetGrabber (phone width only)
    SearchInput.drop-menu-search (v-model="query", size="small", clearable, :shortcut="false", aria-label=searchAriaLabel)
    Flex.drop-menu-list (direction="column", gap="none", role="menu", aria-label=ariaLabel)
      DropMenuRow.drop-menu-empty (role="presentation", "No matches")   only while hasNoMatches
      the rows, headings and separators of itemRows
      DropMenuRow.drop-menu-empty (noDataText)   only while the menu has no items
```

The panel does not scroll in this mode: `.drop-menu-searchable` is a flex column with `overflow: hidden`, and `.drop-menu-list` takes the remaining height with `overflow-y: auto` and `min-height: 0`, so the field stays in view while the rows scroll under it. A menu without `searchable` renders exactly as today. The `keydown` handler stays on the panel, so the field's keys reach it. The existing `drop-menu` positioning, `maxHeight` and the phone rules apply to the panel unchanged.

### Filtering in useDropMenu

`useDropMenu` gains a `query` ref and `props.searchable`. `view` still builds the items (or the phone submenu view); a second computed narrows it when `props.searchable` is set and the trimmed query is not empty:

1. A row stays when it is a plain item whose `itemTitle` text, lower-cased, includes the lower-cased trimmed query, or when it is `pinned`.
2. A heading stays when a row kept in step 1 follows it before the next heading.
3. Separators are then dropped where they come first, last or directly after another separator.

`itemRows` reads the narrowed list, and so do `pick`, `hoverItem`, `rowIndex` and `itemOf`, which already read `view`. Narrowing is reactive on `props.items`, so a list that changes while the menu is open is narrowed again with the same query. `noMatches` is true while the query is set, the menu has items, and no item's label holds the query (a pinned row that is only kept for being pinned does not count). The composable's signature is unchanged and its return gains `query` and `noMatches`; `MenuItem` gains `pinned?: boolean`. `close()` and `show()` set `query` to the empty string.

### Keyboard and focus

`show()` focuses the field in a searchable menu and the first row (or the checked row of a radio menu) otherwise. `keydown`, when the event target is the field, runs a field branch before the row logic:

- Down focuses the first row of `rows()` (Select all when listed) and ends the event; Up does nothing.
- Enter picks the first listed item that matches, is not disabled and is not the Select all row, through the same path as a click on it, once the field holds text. With the field empty, or while an input method is composing, Enter picks nothing, so opening the drawer's Assignee menu and pressing Enter never replaces the assignee. A checkbox menu keeps its focus in the field after that pick, where a click on a row focuses the row as today. A radio menu closes and returns focus to the trigger. With no such item, Enter does nothing.
- Tab closes the menu as today. Escape is the window's capture handler, which closes the menu before the field's own clear-on-Escape runs.
- Home, End, Left, Right and Space reach the input, and a printable key stops propagating, as the typeahead branch does, so no board shortcut runs.

From a row, `keydown` handles Up on the first row by focusing the field. The typeahead branch (a letter jumps to the next row) is skipped while the field has focus, since the field takes the letter. `triggerKeydown` is unchanged: `stepTarget(props.items, key)` reads `props.items`, never the narrowed list.

### Announcing matches

`useDropMenu` watches `query` and, 500 ms after the last change, announces through `useAnnounce` the count of items whose label holds the query, leaving out the pinned rows and the Select all row, which is the count the Select all row names: "No matches", "1 match" or "N matches". It sets one timer per instance, clears it when the query empties or the menu closes, and releases it in `onScopeDispose`, as the composable already does for the hover timer. It announces only while the menu is open and the query is set.

### Checkbox

A control in `web/src/components/controls/Checkbox.vue`, built as `Switch.vue` is: `makeControlProps()` (`label`, `errorMessages`, `hideDetails`, `hint`, `disabled`), `defineModel` Boolean, `useSplitAttrs` (class and style to the root `label`, other attributes to the input), and the hint and error line under the label through `ControlHint`, `ControlErrorMessages`, `useControlHint`, `useErrorMessages`, `useControlDetails` and `useDescribedBy`. Its own prop is `indeterminate` (Boolean, default `false`), bound to the input's `indeterminate` property with `:indeterminate`, which Vue sets as a property. The input is the visible native box with `accent-color: var(--accent)`, 14 px, and `ControlSelection.vue`'s hidden input is not reused. A menu row passes `hide-details` and no label. `web/tests/Checkbox.test.js` covers the input type, `v-model`, `indeterminate`, `disabled` and the label.

### Checkbox rows

`DropMenuRow` draws `Checkbox` first in its content for a row whose `role` is `menuitemcheckbox`, with `:model-value="row.checked === true"`, `:indeterminate="row.checked === 'mixed'"`, `hide-details`, `aria-hidden="true"`, `inert`, `tabindex="-1"` and a class that sets `pointer-events: none`, and draws the end tick only when the role is `menuitemradio`. The leading glyph, avatar or mark follows the box when the menu has one. A menu that mixes radio and checkbox rows, such as the Planning sort menu with its Done last row, shows the box on the checkbox row only. Nothing else in the row changes: the row is still the `Button` with `aria-checked` as `row.checked`.

### Select all in a checkbox menu

`useDropMenuSearch`, which `useDropMenu` calls, builds the head of a checkbox menu's list while `props.searchable` is set, `props.role` is `menuitemcheckbox`, no submenu is open and at least one target exists: a row `{ key: 'select-all', label, bulk: true, role: 'menuitemcheckbox', checked, note }`, then the narrowed list's `pinned` rows in their order, then `{ separator: true }`, then the rest of the narrowed list with its separators cleaned again (none first, last or doubled). The targets are the plain items of the narrowed list that are not `pinned`, not `disabled` and have no submenu. `label` is "Select all", or "Deselect all" when every target is `checked`. `checked` is `true` when every target is ticked, `'mixed'` when some are and `false` when none are. `note` is "1 match" or "N matches" while a query is set and absent otherwise. A menu with no target keeps the narrowed list as it is, so a menu showing "No matches" lists no Select all row, and `DropMenu` draws its pinned rows and "No matches" in the order the menu's role sets. `pick(i)` on the Select all row calls `onPickAll(keys, !all)` with the targets' `itemValue` keys and does not call `onPick`. Because the row is in `view`, `rows()`, Down from the field, Up on the first row, Home and End, and the `focusRow` after a pick treat it as the first row with no further code. `DropMenuRow` draws `row.note` as dim text after the label. `DropMenu` gains the event `pickAll`, `(e: 'pickAll', keys: string[], checked: boolean): void`, and `useDropMenu` gains an optional sixth parameter `onPickAll`. `useFilterMenu` returns `pickAll(values, on)`, which sets the model to its union with `values` when `on` and to the model without `values` otherwise; `FilterPopover` passes it as `@pick-all`. `MenuItem` gains `bulk?: boolean` and `note?: string`, and `checked` may be `'mixed'`.

### FilterPopover, FieldChip and SelectField

Each spreads `makeSearchableProps()` and passes `:searchable` and `:search-aria-label` to its `DropMenu`. `FilterPopover` is the interface DEV-0206's `EpicFilter` builds on: it takes `searchable` and `searchAriaLabel` and passes both through, and it handles `pickAll`, so an `EpicFilter` built on it needs nothing more for Select all. `FieldChip` passes them for the drawer's assignee and epic chips, and `SelectField` for the New ticket modal's Assignee and Epic fields.

### Pinned rows and the menus that turn the field on

`useFieldMenus` marks `Unassigned` (`assigneeItems`) and `No epic` (`epicItems`) `pinned: true`. `useFilterMenus` marks the `Unassigned` option of the Assignee menu and the `No sprint` option of the Sprint menu `pinned: true` and gives the Assignee, Label and Sprint menu definitions `searchable: true` and a `searchAriaLabel` ("Search assignees", "Search labels", "Search sprints"). `useFilterMenu` copies `pinned` from each option onto its item. The Board, Tickets and Planning toolbars pass `m.searchable` and `m.searchAriaLabel` to `FilterPopover`. `TicketMeta` sets `searchable` and `search-aria-label="Search assignees"` on the assignee chip, `TicketBreadcrumbs` sets them for the epic chip ("Search epics"), and `NewTicketModal` sets them on its Assignee and Epic `SelectField` through a `search` text on the two field entries of its `rows`. The Sprint filter menu exists on the Tickets page only, and only while the project uses sprints.

### Layout at phone width

At phone width (`isPhone`, 760 px) the panel is the bottom sheet that `drop-menu-phone` styles today, `max-height: 70vh`. The grabber is the first child and the field follows it, so the field is under the grabber. The list scrolls inside the sheet. The field's text is 16 px at phone width through `SearchInput`'s own rule, which stops phone browsers zooming. On a phone the `dismiss` handler ignores resize and scroll, so the on-screen keyboard does not close the menu.

### Tests

`web/tests/useDropMenu.test.js` covers the narrowing rules, keys, focus, announcement and close behaviour (core). `web/tests/DropMenu.test.js` covers the markup (the field, the Select all row, the `Checkbox` rows, role `menu` on the inner list, names, "No matches"; peripheral). `web/tests/FilterPopover.test.js`, `FieldChip.test.js` and `SelectField.test.js` cover the pass-through. `web/tests/useFieldMenus.test.js`, `useFilterMenus.test.js` and `useFilterMenu.test.js` cover the pinned and searchable data, and `BoardToolbar.test.js`, `TicketMeta.test.js`, `TicketBreadcrumbs.test.js` and `NewTicketModal.test.js` cover the wiring. Layout and states are checked in a real browser, since happy-dom lays nothing out.

## Verification Plan

### VP-1: Field and filtering rules (covers AC-1, AC-3, AC-4, AC-5, AC-6, AC-7, AC-13)

- **Preconditions:** the web unit suite; items with headings, separators, a pinned row and mixed-case labels.
- **Expectations:** the field shows only where `searchable` is set; a query narrows by label, ignoring case and outer spaces; headings, separators, pinned rows and "No matches" follow the rules; a change of items while open is narrowed again.
- **Verified when:** `useDropMenu.test.js` and `DropMenu.test.js` pass with a case per criterion, each shown to fail with its code line broken, and in the browser the assignee menu of the drawer narrows as the criteria say.

### VP-2: Keyboard and focus (covers AC-2, AC-8, AC-9, AC-10, AC-11, AC-12, AC-21, AC-29)

- **Preconditions:** the web unit suite; a served board with a team of five and several labels, at 1440 px.
- **Expectations:** the field has focus on open; Down, Up, Enter, Escape and Tab act as the criteria say; a filter menu keeps its query across picks and clears it on close; a closed radio trigger steps the whole list.
- **Verified when:** the unit cases pass, and in the browser a keyboard-only run of the assignee, epic and Label menus shows each outcome with focus where the criteria say.

### VP-3: Names and announcements (covers AC-14, AC-15)

- **Preconditions:** the web unit suite with fake timers; a served board and the browser's accessibility tree.
- **Expectations:** the field's name is the label it was given and the field is outside the element with role `menu`; one announcement follows a pause of 500 ms in the three phrasings, and a burst of typing announces once.
- **Verified when:** the unit cases pass, and the accessibility tree shows the field named "Search assignees" beside the menu element.

### VP-4: The menus that turn the field on (covers AC-16, AC-17, AC-18)

- **Preconditions:** the web unit suite; a served board with sprints on, at 1440 px.
- **Expectations:** the listed menus show the field with the listed names, and no other menu does; `FilterPopover` forwards both props.
- **Verified when:** the wiring and pass-through tests pass, and in the browser each listed menu shows its field while the Type, Priority, Column, Sort, context and submenu menus show none.

### VP-5: Phone width (covers AC-19)

- **Preconditions:** a served board in a browser at 390 px.
- **Expectations:** the field is under the grabber, stays in view while the items scroll, and the page does not scroll sideways.
- **Verified when:** a screenshot at 390 px shows the sheet with the grabber then the field, scrolling the list leaves the field in place, and the page's scroll width equals its width. The on-screen keyboard is checked on a real phone by the user.

### VP-6: A viewer's board (covers AC-20)

- **Preconditions:** the board opened as a viewer (`can_write` false).
- **Expectations:** the filter menus show the field; the drawer's assignee and epic chips are plain text.
- **Verified when:** the Board filter menu narrows by typing in a viewer's browser, and the drawer shows no chip that opens a menu.

### VP-7: Select all (covers AC-22, AC-23, AC-24, AC-25, AC-26, AC-27, AC-28, AC-33, AC-34)

- **Preconditions:** the web unit suite; a served board with five people, labels and sprints, at 1440 px, and a drawer for the radio case.
- **Expectations:** a filter menu with the field opens with Select all and a separator; Select all ticks the listed items and never the clearing row, then reads Deselect all; the box is indeterminate with some ticked; the clearing rows come right under Select all, then a separator; a query limits it to the matches and shows their count; focus and query stay; the model changes once; the drawer's assignee menu and the phone submenus have no such row.
- **Verified when:** the unit cases pass, each shown to fail with its code broken, and in the browser the Label menu run through no query, a query, a partial tick and Deselect all shows each outcome, with `aria-checked` read from the accessibility tree.

### VP-8: The Checkbox control (covers AC-30)

- **Preconditions:** the web unit suite; a browser.
- **Expectations:** the control draws the browser's own box in the accent color; `v-model` follows a click; `indeterminate` shows the dash and clears when the prop does.
- **Verified when:** `Checkbox.test.js` passes with a case per behavior, and in the browser the box is the native one, with the dash drawn for `indeterminate`.

### VP-9: Checkbox rows in every checkbox menu (covers AC-31, AC-32, AC-35)

- **Preconditions:** the web unit suite; a served board with sprints on, at 1440 px and 390 px, in both themes.
- **Expectations:** the filter menus, the phone Filter and sort submenus, Planning's Done last row and the Tickets phone menu's Show archived row draw a native box at the row's start and no end check mark; the radio rows of the sort menus keep theirs; a click or key on a row toggles it as before and the box takes no focus or pointer event of its own.
- **Verified when:** the `DropMenu.test.js` and view cases pass, and in the browser each listed menu is run with hover, focus, the dark theme and 390 px, with each row's `aria-checked` read from the accessibility tree.

## Amendments

- 2026-12-05: Enter in the search field picks the first match only while the field holds text, and picks nothing while an input method is composing. With an empty field Enter picks nothing, so opening the drawer's Assignee menu and pressing Enter never replaces the assignee.
- 2026-12-05: While the search field holds focus, the pointer moving over a row leaves focus in the field, so typing carries on. A row's hover look comes from CSS alone, as in the mockup.
- 2026-12-05: The announced count and the Select all note are one number, the items that match the query leaving out the pinned rows and the Select all row. The search lives in `useDropMenuSearch`, which `useDropMenu` calls.
- 2026-12-08 (DEV-0213): A match is a row whose label holds the query, a pinned row included, and the announced count, the Select all note and the "No matches" row all go by it. A pinned row kept only for being pinned is still no match. Typing "una" in the Assignee filter announces "1 match" for Unassigned, where it announced "No matches" over the listed row. With the query "a" over Alice, Bob, Carol and Unassigned, the Select all note and the announcement say "3 matches" while Select all still ticks only Alice and Carol, so AC-26's "act on those items only" now means the targets among those matches. This replaces "leaving out the pinned rows" in the Decisions bullet on the announced number, in AC-14, in the Design section on announcing matches and in the 2026-12-05 amendment above, and "shows their count" in VP-7 now counts a matching pinned row. Decided by the user on 2026-12-08.
