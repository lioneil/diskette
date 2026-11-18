# Create, archive and delete epics from the Planning page's Epics card

Each epic in the Planning page's Epics card gets an actions menu: Open, Show only its tickets, New ticket in this epic, Copy link, Archive and Delete permanently. A planner manages an epic where they plan it, without opening the drawer. Archiving an epic says its tickets keep it as their epic, and an epic that tickets still name as their parent cannot be deleted, from the board, the CLI or the API. Two fixes found on the same page join this ticket: the Planning page drops the "No tickets match" block it drew above groups that already say so, and every field of the New ticket modal keeps a line for its hint or error, so its rows are evenly spaced and nothing moves when an error appears.

## Decisions

- **One menu per card instance, built like the Planning row menu.** A new `PlanningEpicMenu.vue` holds one `DropMenu`, and `usePlanningEpicMenu.js` gives its items and actions, as `PlanningRowMenu.vue` and `usePlanningRowMenu.js` do for rows. The side card and the Epics sheet each mount a `PlanningEpics`, so each holds its own menu; the row menu's module-level registration would let the two fight. Reusing the drawer's `useTicketActions` was rejected: its items and order differ, and it has Copy file path. Extending `usePlanningRowMenu` was rejected: it is built on sprint groups and row moves.
- **The item that files a ticket under the epic is named "New ticket in this epic",** the drawer's name for the same action (`EPIC_ITEMS` in `useTicketActions.js`), chosen by the user over the ticket's "Add a ticket".
- **Show only its tickets uses `IconFunnel`,** since it sets a filter, in place of the ticket's `IconColumns3`. The other icons are the ticket's: `IconExternalLink`, `IconPlus`, `IconLink`, `IconArchive` and `IconTrash2`.
- **Menu icons keep today's color.** A danger row has its label in the error color and its icon in the accent color, as `DropMenu.vue` draws the row menu's Delete permanently today. The mockup's red icon was not taken (the user, 2026-11-18).
- **The actions button fits the epic's code line.** It is the `OverflowButton` in a size that does not reach the title's line, placed at the epic's top right as a sibling of the epic's button.
- **Any ticket naming the epic blocks its delete, archived ones included,** so no ticket is left with a parent that does not exist (the user's choice). The board loads no archived tickets, so the menu disables Delete permanently from the tickets it has, and an epic whose only tickets are archived is refused by the server, whose message the toast shows.
- **The drawer's Delete permanently follows the same rule for an epic,** disabled with the same reason, so the drawer never offers a delete the server refuses. Its Archive asks with the epic wording too, since `useTicketRemoval.confirmArchive` serves both menus.
- **In the Epics sheet, an item that opens a dialog, a modal or the drawer closes the sheet first.** The sheet's focus trap (`useFocusTrap` in `usePlanningEpicsSheet.js`) and a modal's trap would both pull focus, so the sheet closes and returns focus to the Epics button before New ticket in this epic, Archive or Delete permanently opens its modal, as New epic does through `usePlanningEpicsLayout.onSheetNew`. Open goes through the sheet's existing `onOpen`. Show only its tickets closes the sheet so the narrowed rows show. Copy link keeps the sheet open.
- **The Planning page keeps its groups and drops the page-level no-match block.** Each group with rows already says "No tickets match" and counts "0 of N match", and keeps its Complete and + buttons; Show only its tickets on an epic with no tickets would otherwise hide the page behind one message. The toolbar's Clear and the search field's own clear remain. This amends DEV-0130's AC-32.
- **Every field of the New ticket modal keeps a line for its hint or error,** as a Vuetify field does by default, so nothing moves when an error appears (the user, 2026-11-18). The Title and Points `TextField`s keep their default reserved line. The hand-built selects (a `ControlLabel`, a `DropMenu` and a `SelectButton` in `NewTicketModal.vue`) become a `SelectField` control in `web/src/components/controls/`, which owns its label, its menu, its button and that line, as `TextField` owns its label, input and line. Hiding the text fields' line (`hide-details="auto"`) was rejected by the user: the form moved when an error appeared.
- **The ticket drawer's outline is a `DropMenu`** (the user, 2026-11-18): its list was drawn by hand in `OutlineRail.vue`, with its own rows and a `Flex` that kept its 12 px default gap, so it looked unlike every other menu. `DropMenu` gains a heading row (a group's label and file, which the arrows skip) and an indent for a heading's level; the heading in view is the menu's checked item; the rail opens the menu on hover, and from the keyboard as a menu button does. `OutlineRail.vue` keeps only its marks and drops its own list and row styles.

## User Stories

**US-1. As a planner**, _I want each epic in the Epics card to have a menu, from its actions button, a right click, the Menu key or Shift+F10_, **so that** _I act on an epic where I see it_. Where: this ticket.

**US-2. As a planner**, _I want Open in the menu_, **so that** _I edit the epic's title, description and fields in the drawer_. Where: exists: `usePlanningEpicsOpen.js` (`onOpen`), which the epic's button already calls.

**US-3. As a planner**, _I want Show only its tickets_, **so that** _the sprints and the Backlog show only that epic's tickets while I plan its work_. Where: this ticket.

**US-4. As a planner**, _I want New ticket in this epic_, **so that** _I file a ticket under the epic from the card_. Where: this ticket, through `useNewTicketModal.js` (`open('', { parent })`), which the drawer already calls.

**US-5. As a planner**, _I want Copy link_, **so that** _I share the epic_. Where: exists: `useClipboard.js` (`copyTicketLink`).

**US-6. As a planner**, _I want to archive an epic that is over and be told its tickets keep it_, **so that** _the card shows only the epics in play_. Where: this ticket.

**US-7. As a planner**, _I want to delete an epic made by mistake, and only when no ticket names it_, **so that** _no ticket is left with a parent that does not exist_. Where: this ticket.

**US-8. As a viewer without write access**, _I want the menu to offer only what I can do_, **so that** _I never pick an action the server refuses_. Where: this ticket.

**US-9. As someone using the CLI or the API**, _I want deleting an epic that tickets name to be refused with the reason_, **so that** _every client keeps the same rule_. Where: this ticket (the domain). The MCP server has no delete tool.

**US-10. As a planner with the board open**, _I want an epic archived or deleted elsewhere to leave the card without a reload_, **so that** _the card stays true_. Where: exists: `useLiveUpdates.js` reloads `useBoard`, which the card reads.

**US-11. As a planner on a phone or a narrow window**, _I want the same menu in the Epics sheet, with the actions button always shown and the menu as a bottom sheet_, **so that** _touch and a narrow window reach every action_. Where: this ticket; `DropMenu.vue` already rises as a bottom sheet at phone width.

**US-12. As a planner whose search and filters match nothing**, _I want the groups to say so once each, with no second message above them_, **so that** _the page shows one empty state_. Where: this ticket.

**US-13. As someone filing a ticket**, _I want the New ticket modal's rows of fields evenly spaced, and still when an error appears_, **so that** _the form reads as one grid and nothing jumps under my pointer_. Where: this ticket.

**US-14. As someone reading a ticket in the drawer**, _I want the outline's headings in the same menu as every other menu on the board_, **so that** _the board reads as one product and the rows are as tight as the others_. Where: this ticket.

## Acceptance Criteria

- AC-1: The Epics card shall give each epic, open and done, an actions button named "Actions for <code>", which opens and closes that epic's menu. (US-1)
- AC-2: While the window is wider than 760 px, the Epics card shall show an epic's actions button only while the pointer is over the epic, focus is within it, or its menu is open, as a Planning row shows its actions button. (US-1)
- AC-3: When the viewer right-clicks an epic, the Epics card shall open that epic's menu at the pointer. (US-1)
- AC-4: When the viewer presses the Menu key or Shift+F10 on a focused epic or its actions button, the Epics card shall open that epic's menu under its actions button. (US-1)
- AC-5: While the viewer can write, the epic menu shall hold, in order: Open, Show only its tickets, New ticket in this epic, a separator, Copy link, a separator, Archive, and Delete permanently with its label in the danger color. (US-1, US-2, US-3, US-4, US-5, US-6, US-7)
- AC-6: While the viewer cannot write, the epic menu shall hold Open, Show only its tickets, a separator and Copy link. (US-8)
- AC-7: When Escape closes the epic menu, the Epics card shall return focus to the control that opened it. (US-1)
- AC-8: When Open is picked, the board shall show the epic in the ticket drawer. (US-2)
- AC-9: When Show only its tickets is picked, the Planning page shall set its Epic filter to that epic alone and leave the search and the other filters as they were. (US-3)
- AC-10: When New ticket in this epic is picked, the board shall open the New ticket modal with its Epic field set to the epic. (US-4)
- AC-11: When a ticket is created from that modal, the Epics card shall count it under the epic. (US-4)
- AC-12: When Copy link is picked, the board shall copy the epic's link and announce it, as the row menu's Copy link does. (US-5)
- AC-13: When Archive is picked on an epic with N tickets on the board, the board shall ask "Archive <code>?" with the message "Its N tickets keep it as their epic.", "Its ticket keeps it as its epic." for one ticket, and "It moves to the archived column, hidden from the board." for none, from the epic menu and from the drawer's More actions menu alike. (US-6)
- AC-14: When the archive is confirmed, the board shall archive the epic, drop it from the Epics card and toast "Archived <code>". (US-6)
- AC-15: While an epic has tickets on the board, the epic menu and the drawer's More actions menu shall show Delete permanently disabled, with "Move its tickets to another epic first" as its tooltip and its accessible description. (US-7)
- AC-16: When Delete permanently is confirmed with the epic's code typed, the board shall delete the epic, drop it from the Epics card and toast "Deleted <code>". (US-7)
- AC-17: If any ticket, archived ones included, names a ticket as its parent, then the domain shall refuse to delete that ticket, whatever its type, with the message "<code> has N tickets: move them to another epic first" ("has 1 ticket: move it to another epic first" for one), for `diskette delete --hard` and `DELETE /api/v1/tickets/{code}?hard=1`. (US-7, US-9)
- AC-18: If the server refuses an archive or a delete, then the board shall toast the server's message and leave the Epics card as it was. (US-7)
- AC-19: When an archive or a delete from the side card's epic menu removes the epic, the Epics card shall focus the next epic in the same list, else the previous one, else the New epic button. (US-6, US-7)
- AC-20: When Show only its tickets, New ticket in this epic, Archive or Delete permanently is picked in the Epics sheet, the Planning page shall close the sheet and return focus to the Epics button before the action runs. (US-3, US-4, US-6, US-7, US-11)
- AC-21: While the window is 760 px wide or narrower, the Epics card shall always show each epic's actions button. (US-11)
- AC-22: When an epic is archived or deleted from the CLI, an agent or another browser, the Epics card shall drop it without a reload. (US-10)
- AC-23: While a search or a filter is set and no shown group has a matching row, the Planning page shall show no message above the groups, and each group with rows shall say "No tickets match". (US-12)
- AC-24: The New ticket modal shall keep a 16 px line under every field, text fields and selects alike, for its hint or error, so every row of fields is the same distance from the next. (US-13)
- AC-25: When the Title or the Points field shows an error, the New ticket modal shall show it in that field's line and leave every field where it was. (US-13)
- AC-26: While the window is a phone's width, the epic menu shall open as a bottom sheet, as `DropMenu` does at that width. (US-11)
- AC-27: When the pointer rests on the ticket drawer's outline rail, the drawer shall open the outline as a `DropMenu`, with each group's label and file as a heading row, each heading as an item indented by its level, the rows spaced as every `DropMenu`'s rows are, and the menu at most 300 px wide (less on a narrow drawer) with a long heading cut by an ellipsis. (US-14)
- AC-28: When the outline rail has focus and the viewer presses Enter, Space or the Down arrow, the drawer shall open the outline with focus on the heading in view. (US-14)
- AC-29: While the outline is open, the outline shall mark the heading in view as its checked item. (US-14)
- AC-30: When a heading is picked, the drawer shall scroll to it, expanding its section when that is collapsed. (US-14)
- AC-31: When the pointer leaves both the rail and the open outline, the drawer shall close the outline. (US-14)

## Design

### Domain: refuse to delete an epic that tickets name

`Service.Remove` in `internal/domain/move.go` reads the ticket, then lists every ticket with `s.ix.List(index.Query{All: true})`, the way `epicCodes` in `internal/domain/validate.go` lists the epics, counts the ones whose `Parent` is the code and returns a `fail.Validation` error with the message in AC-17 when the count is above zero. Validation keeps the 422 status the web board already shows as a toast; a 409 is the board's stale-file conflict. The CLI's `delete --hard` and the API's `DELETE /api/v1/tickets/{code}?hard=1` both call `Remove`, so both refuse; the API's `DELETE` without `hard=1` archives. Archive is unchanged: the tickets keep their `parent`. Tested in `internal/domain/domain_test.go`: an epic with an open ticket, an epic whose only ticket is archived, an epic with none, a non-epic ticket, and an epic with a ticket whose type was changed to feature.

### Web: the confirmations

`useTicketRemoval.js` gives `confirmArchive` the epic message of AC-13 when the ticket is an epic, counting its tickets with `useEpicProgress().progressOf(code).total`. The delete confirmation is unchanged. `useTicketActions.js` disables the drawer's Delete permanently for an epic with tickets and gives it the hint of AC-15. `DropMenu.vue` already renders a disabled row's `hint` as its `title`, which a browser reads as the row's accessible description when the row is named by its text, so `DropMenu` does not change. Tested in the existing test files of both composables.

### Web: the epic menu

`usePlanningEpicMenu.js` takes the card's `DropMenu` ref, its props and its emit, and returns `items(code)`, `pick(key)`, the code the menu is for, and the ways an epic opens the menu and asks whether it is open for it, as `usePlanningRowMenu.js` returns them. `items` builds AC-5's list for a writer and AC-6's for a reader from `useMeta().canWrite`, and disables Delete permanently from `progressOf(code).total`. `pick` runs a tick after the pick, once the menu has returned focus to its opener, as the row menu's `pick` does:

    open        -> the card's onOpen (usePlanningEpicsOpen.js), so a sheet closes as it does today
    only        -> usePlanningView().filters.epic = [code]; in a sheet, close it with focus on the Epics button
    newTicket   -> useNewTicketModal().open('', { parent: code }); in a sheet, close it first, as onSheetNew does
    copy-link   -> useClipboard().copyTicketLink(code)
    archive     -> useTicketRemoval(useTicketWrites()).confirmArchive(code), then focus per AC-19
    delete      -> confirmDelete(code), then focus per AC-19; in a sheet, close it first for both

`PlanningEpicMenu.vue` is the `DropMenu` with `role="menuitem"` and `:keep-open="false"`, as `PlanningRowMenu.vue` is. `PlanningEpics.vue` mounts one and passes each `PlanningEpic` whether its menu is open; `PlanningEpic.vue` adds the `OverflowButton` beside its button and binds `useContextMenu` on the item for the right click, the Menu key and Shift+F10, emitting the request to its card. In the sheet, the card asks the sheet to close through events, as its New epic button does today. The focus after a removal reuses the card's `data-epic` buttons and the New epic button. Unit tests cover `items` for a writer, a reader and an epic with tickets, and `pick` for each key.

### Web: the Planning page's no-match block

`PlanningNoMatch.vue` and `usePlanningNoMatch.js` are removed with their tests and their place in `PlanningMainWindow.vue`. `SprintGroup.vue` and `BacklogGroup.vue` already say "No tickets match", and `usePlanningFilterAnnouncement.js` already announces it.

### Web: the New ticket modal's gaps

The Title and Points `TextField`s keep their default `hideDetails: false`, which `useControlDetails.js` turns into a reserved 16 px line. `SelectField.vue` takes `makeControlProps` (`label`, `hint`, `errorMessages`, `hideDetails`, `disabled`) and `makeItemsProps` (`items`, `itemTitle`, `itemValue`, passed to its `DropMenu` as `FieldChip.vue` passes them), draws a `ControlLabel`, the `DropMenu` with a `SelectButton` trigger, and the same details line as `TextField` (`ControlErrorMessages` or `ControlHint` in a reserved block), and passes its slots through. `NewTicketModal.vue` writes one `SelectField` per select. Tested in a new `web/tests/SelectField.test.js` and the browser.

### Web: the outline on `DropMenu`

`DropMenu.vue` and `useDropMenu.js` take two more item fields: `heading` (a row with the item's `label` and a dimmed `detail`, drawn as the outline's group head is today, which the arrows and a pick skip, as they skip a separator) and `indent` (0, 1 or 2 steps of padding before the label). `OutlineRail.vue` keeps its marks and replaces its hand-built `Sheet` and buttons with one `DropMenu`, fed by a composable that builds the items from `useOutline()` (`groups`, `headings`, `active`): per group a heading row, the group's headings as items with `indent` from their level and `checked` on the one in view, and a separator between groups. A pick calls `go(n)`. The rail opens the menu on pointer enter, at the rail's top left as the popover sits today, and closes it a short delay after the pointer leaves both the rail and the menu; on the focused rail, Enter, Space and the Down arrow open it. Tested in `web/tests/DropMenu.test.js`, `web/tests/useDropMenu.test.js` and a test of the new composable.

### Mockup

`progress/mockup/index.html` shows the actions button, the writer's, the reader's and the disabled-Delete menus, and the Archive and Delete dialogs in both themes at 1440 and 390 px. The user approved it on 2026-11-18, with today's icon color.

## Verification Plan

### VP-1: Domain delete guard (covers AC-17)

- **Preconditions:** a scratch project with an epic that an open ticket names, an epic that only an archived ticket names, an epic that no ticket names, and a feature ticket.
- **Expectations:** `diskette delete --hard --yes` and `DELETE /api/v1/tickets/{code}?hard=1` refuse the first two epics with AC-17's message and delete the other two.
- **Verified when:** the domain tests pass, and a run of the CLI and of the API on the scratch project shows the refusals with the message and exit code 2 or status 422, and the deletes go through.

### VP-2: The menu's items and gestures (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-21, AC-26)

- **Preconditions:** the board served in a browser on a project with open and done epics, one with tickets and one without, opened once as a writer and once with `can_write` false.
- **Expectations:** each epic has its actions button, shown on hover and focus at 1440 px and always at 760 px and narrower; the button, a right click, the Menu key and Shift+F10 open the menu; the writer and the reader see their item lists in order; Escape returns focus to the opener; at 390 px the menu is a bottom sheet.
- **Verified when:** each gesture opens the menu on both an open and a done epic, the item lists match AC-5 and AC-6 exactly, focus is back on the opener after Escape, and the 390 px menu is a bottom sheet, in both themes.

### VP-3: Open, Show only its tickets, New ticket in this epic and Copy link (covers AC-8, AC-9, AC-10, AC-11, AC-12, AC-20)

- **Preconditions:** the board as a writer, with a search or another filter set before the pick for AC-9, at 1440 px and in the Epics sheet below 1024 px.
- **Expectations:** Open shows the drawer; Show only its tickets narrows the rows to the epic with the other filters kept; New ticket in this epic opens the modal with the Epic field set, and the created ticket is counted under the epic; Copy link copies the link; in the sheet, every item but Copy link closes it with focus on the Epics button first.
- **Verified when:** each item's result is seen in the browser, and the clipboard holds the epic's link.

### VP-4: Archive and delete (covers AC-13, AC-14, AC-15, AC-16, AC-18, AC-19, AC-22)

- **Preconditions:** the board as a writer, with an epic with several tickets, one with one ticket, one with none, and one whose only ticket is archived; a terminal on the same project.
- **Expectations:** Archive asks with the wording for each count, from the epic menu and from the drawer; a confirmed archive drops the epic and toasts; Delete permanently is disabled with its reason on an epic with tickets, in both menus; a confirmed delete of the empty epic drops it and toasts; the epic whose only ticket is archived is refused with the server's message and stays; focus goes to the next epic, the previous one, or New epic; an epic archived from the terminal leaves the card without a reload.
- **Verified when:** each dialog, toast, disabled row, refusal and focus target is seen in the browser, and the unit tests of `useTicketRemoval`, `useTicketActions` and `usePlanningEpicMenu` pass.

### VP-5: The two fixes (covers AC-23, AC-24, AC-25)

- **Preconditions:** the Planning page with a search that matches nothing, and the New ticket modal open.
- **Expectations:** no message shows above the groups, and each group with rows says "No tickets match"; every field of the modal, select or text, has a 16 px line under it and the rows are the same distance apart; an empty Title submit or a negative Points shows its error in that line, and no field moves.
- **Verified when:** the page and the modal are seen in the browser, with the fields' positions measured in the browser's layout before and after an error, and the suite passes with the no-match tests removed.

### VP-6: The outline on `DropMenu` (covers AC-27, AC-28, AC-29, AC-30, AC-31)

- **Preconditions:** the board in a browser with a ticket open in the drawer whose body and documents have enough headings to show the outline rail, DEV-0094 for one, at 1440 px, light and dark.
- **Expectations:** hovering the rail opens a menu that looks like every other `DropMenu`, rows as tight as the epic menu's, with each group's label and file as a heading row and headings indented by level; the heading in view is checked; the keyboard opens it from the focused rail and the arrows skip the heading rows; picking a heading scrolls there, opening a closed document; leaving the rail and the menu closes it.
- **Verified when:** each expectation is seen in the browser, an outline item's padding and font measure the same as an epic menu item's, and its height the same as an item of a `DropMenu` with no icons (an epic menu item is taller by its 18 px icon), and the tests of `DropMenu`, `useDropMenu` and the new composable pass.

## Amendments

- 2026-11-18, implementation: AC-17 changed from "`DELETE /api/v1/tickets/{code}`" to "`DELETE /api/v1/tickets/{code}?hard=1`". The API's plain `DELETE` archives (`Server.remove` in `internal/httpserver/writes.go`); `hard=1` deletes, as `deleteTicket` in `web/src/api/tickets.js` sends it.
- 2026-11-18, implementation: VP-1 changed from "exit code 1" to "exit code 2". A validation error exits with 2 (`fail.ExitCode`).
- 2026-11-18, review: AC-17 changed from "names an epic as its parent, then the domain shall refuse to delete the epic" to "names a ticket as its parent, then the domain shall refuse to delete that ticket, whatever its type". `Service.Update` lets an epic with tickets change its type, and a hard delete after that left its tickets with a parent that does not exist.
- 2026-11-18, review: AC-24 changed from "While no field has an error, the New ticket modal shall put the same 12 px gap between every row of fields" to "The New ticket modal shall keep a 16 px line under every field ... for its hint or error", and AC-25 from "shall show the error under that field" to "shall show it in that field's line and leave every field where it was". The user reviewed the built fix: hiding the text fields' line made the form move when an error appeared; a field keeps the line, as a Vuetify field does by default, and the selects gain it through a new `SelectField` control.
- 2026-11-18, review: US-14, AC-27, AC-28, AC-29, AC-30, AC-31 and VP-6 added. The user found the drawer's outline rail menu with rows far apart and drawn by hand, unlike every other menu, and asked for it to use the same menu.
- 2026-11-18, implementation: AC-27 changed from "and the rows spaced as every `DropMenu`'s rows are" to the same with "and the menu at most 300 px wide (less on a narrow drawer) with a long heading cut by an ellipsis". Built on `DropMenu`, the outline grew to its longest heading (about 780 px on a long spec); the old popover's width is kept through a `maxWidth` prop on `DropMenu`, the name Vuetify's `VMenu` uses.
- 2026-11-18, implementation: AC-30 changed from "opening its document first when that is closed and expanding its section when that is collapsed" to "expanding its section when that is collapsed". The ticket drawer's outline lists the ticket's headings and its comments'; a document opens in its own drawer with its own rail, so no outline heading is in a closed document. VP-6 changed from "the row height and padding of an outline item measure the same as an epic menu item's" to padding and font against an epic menu item and height against an item of a menu with no icons: the epic menu's 18 px icons make its rows 32 px against 29.6 px.
