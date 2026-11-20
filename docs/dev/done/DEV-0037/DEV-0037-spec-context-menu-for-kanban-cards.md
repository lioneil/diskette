# Context menu for kanban cards

A kanban card opens a menu of its ticket's actions on a right click, the Menu key, Shift+F10 or a long press on a touch screen. From it a writer opens the ticket, moves it to another lane or to the top or bottom of its lane, sets its priority or assignee, copies its link or file path, archives it or deletes it, without opening the drawer; a viewer opens and copies. One menu serves every card on the board, and its items come from one composable that the Planning page can use later.

## Decisions

- **One menu for the board.** One `TicketContextMenu` is mounted in `KanbanBoard.vue` and each card opens it for its ticket, as `usePlanningRowMenu.js` does for Planning rows. A `DropMenu` inside every card, as the drawer's `TicketMenu.vue` has, was rejected: the board holds hundreds of cards and needs one menu. Merging with the Planning row menu now was rejected as the scope of DEV-0170.
- **Move to the top and bottom of its lane are in.** This answers the ticket's open question. They match the Planning row menu's top and bottom items, which keeps DEV-0170 simple, and they give a phone a way to reorder without a long drag. They follow the board's reorder rule: only while the board is sorted by planning order.
- **The items reuse the drawer's lists and wording.** The lane, priority and assignee lists come from `useFieldMenus.js`, the toasts from the `SAID` texts of `useFieldSave.js` and from `useTicketWrites.js`, the confirms from `useTicketRemoval.js`, and the copies from `useClipboard.js`, so the card and the drawer say the same thing.
- **Typing a letter jumps in every menu.** The jump is added to `useDropMenu.js`, so every `DropMenu` gains it, which follows the WAI-ARIA menu pattern.
- **Submenu rows lead with their glyph.** At desktop width a submenu panel draws the same leading glyph as the top-level panel: status dots, priority marks, avatars and icons. The row markup becomes one `DropMenuRow` molecule both panels use, replacing the two copies in `DropMenu.vue`.
- **A long press is 500 ms of a still touch.** A touch that moves more than 10 px first is a drag or a scroll. The board's drag starts a touch drag after 150 ms (`useLaneSortable.js`), so the menu opening cancels any drag that started.
- **The shortcuts row starts with a verb.** The Keyboard shortcuts modal row reads "Open the focused card's menu", matching the rows around it, where the ticket named it "Card actions".
- **The points rise from 5 to 8.** The long press, the letter jump, the submenu glyphs and the top and bottom items joined the work at design.

## User Stories

**US-1. As someone triaging the board**, _I want to right-click a card and get its actions at the pointer_, **so that** _I act on it without opening the drawer_. Where: this ticket.

**US-2. As a keyboard user**, _I want the Menu key or Shift+F10 on a focused card to open the menu under it, and to move through it with the arrows, Home, End, a typed letter and Escape_, **so that** _I never need the mouse_. Where: this ticket.

**US-3. As a phone user**, _I want a long press on a card to open the same items as a bottom sheet, without starting a drag or opening the ticket_, **so that** _I triage on a touch screen_. Where: this ticket.

**US-4. As a triager**, _I want to move the card to another lane, or to the top or bottom of its lane, with focus staying on the card_, **so that** _I carry on from where it went_. Where: this ticket.

**US-5. As a triager**, _I want to set the priority and the assignee from submenus that tick the current value_, **so that** _I see and change it in one step_. Where: this ticket.

**US-6. As anyone on the board**, _I want Copy link and Copy file path_, **so that** _I paste the ticket elsewhere_. Where: this ticket.

**US-7. As a writer**, _I want Archive and Delete permanently with the drawer's confirms, and focus on a neighboring card afterwards_, **so that** _cleaning up a lane stays on the board_. Where: this ticket.

**US-8. As a viewer**, _I want only Open, Copy link and Copy file path_, **so that** _I am never offered a change the server refuses_. Where: this ticket.

**US-9. As anyone with the menu open**, _I want its ticks to follow live changes, and the menu to close when its card leaves the board_, **so that** _I never act on a stale value_. Where: this ticket.

**US-10. As a keyboard user**, _I want the keys listed in the Keyboard shortcuts modal_, **so that** _I can find them_. Where: this ticket.

**US-11. As a planner**, _I want the same menu on Planning rows and epics_, **so that** _a ticket has one menu everywhere_. Where: sibling: DEV-0170.

**US-12. As someone opening a card**, _I want a double-click to open it_, **so that** _a single click can select it_. Where: sibling: DEV-0169.

## Acceptance Criteria

- AC-1: When the user right-clicks a kanban card, the board shall open the ticket context menu for that card's ticket at the pointer, with no browser menu. (US-1)
- AC-2: When the user presses the Menu key or Shift+F10 on a focused card, the board shall open the menu under the card with focus on its first item. (US-2)
- AC-3: When a touch rests on a card for 500 ms and moves no more than 10 px, the board shall open the menu, as a bottom sheet at phone width and at the touch point otherwise. (US-3)
- AC-4: If a long press opened the menu, then the board shall leave the card in its place with no drag under way when the touch ends. (US-3)
- AC-5: If a long press opened the menu, then the board shall keep the ticket closed when the touch ends. (US-3)
- AC-6: While a touch rests on a card, the board shall show neither the browser's own long press menu nor its link preview. (US-3)
- AC-7: When a touch on a card moves more than 10 px within 500 ms, the board shall open no menu and let the drag or scroll go on as today. (US-3)
- AC-8: While the viewer can write, the menu shall list Open, Move to, Move to the top of its lane, Move to the bottom of its lane, Priority, Assign to, a separator, Copy link, Copy file path, a separator, Archive and Delete permanently, in that order, with the icons `IconExternalLink`, `IconColumns3`, `IconArrowUpDown`, `IconArrowUpDown`, `IconSignal`, `IconUser`, `IconLink`, `IconCopy`, `IconArchive` and `IconTrash2`, and Delete permanently in the danger color. (US-1, US-4, US-5, US-6, US-7)
- AC-9: While the viewer cannot write, the menu shall list only Open, a separator, Copy link and Copy file path. (US-8)
- AC-10: When the user picks Open, the board shall open the ticket in the drawer, as Enter on the card does. (US-1)
- AC-11: The Move to submenu, named "Move CODE to", shall list every lane the board shows, in the board's order, each led by its status dot, with the card's lane ticked. (US-4)
- AC-12: When the user picks another lane from Move to, the board shall move the card to that lane with the rank it has, show it there at once, and toast "Moved CODE to LANE", LANE being the lane's name such as in-progress, as a drag does. (US-4)
- AC-13: While the card is an epic whose tickets give it a lane, Move to shall disable every other lane with the hint "Follows its tickets". (US-4)
- AC-14: When the user picks Move to the top of its lane or Move to the bottom of its lane, the board shall put the card first or last among every card the board lists in its lane, filters ignored, and toast "Moved CODE within LANE", LANE being the lane's name. (US-4)
- AC-15: While the card is first among every card the board lists in its lane, filters ignored, Move to the top of its lane shall be disabled with the hint "Already first", and while it is last, Move to the bottom of its lane with "Already last". (US-4)
- AC-16: While the board is sorted by anything but planning order, both top and bottom items shall be disabled with the hint "Sorted by SORT. Sort by planning order to reorder.", SORT being the sort control's label. (US-4)
- AC-17: When the menu moves a card, the board shall put focus on the card in its new place, as soon as the card shows there, and scroll it into sight, or on the lane's collapse button when that lane is collapsed. (US-4)
- AC-18: The Priority submenu, named "Priority of CODE", shall list Critical, High, Medium, Low and Trivial, each led by its priority mark, with the ticket's priority ticked. (US-5)
- AC-19: When the user picks another priority, the board shall show it on the card at once, save it and toast "CODE priority set to PRIORITY". (US-5)
- AC-20: The Assign to submenu, named "Assign CODE to", shall list each team member who has a handle, led by their avatar, then Unassigned led by the empty avatar, with the ticket's assignee ticked. (US-5)
- AC-21: When the user picks another assignee, the board shall show it on the card at once, save it and toast "CODE assigned to HANDLE", or "CODE unassigned" for Unassigned. (US-5)
- AC-22: When the user picks the ticked value of a submenu, the board shall send no write. (US-4, US-5)
- AC-23: If the server refuses a change made from the menu, then the board shall show the card's old value again and toast the reason as a warning. (US-4, US-5)
- AC-24: When the user picks Copy link or Copy file path, the board shall copy the ticket's link or its file path with the toast the drawer's More actions menu gives. (US-6)
- AC-25: When the user picks Archive or Delete permanently, the board shall ask with the drawer's archive or delete confirm, and archive or delete the ticket on a yes. (US-7)
- AC-26: When a card is archived or deleted from the menu, the board shall put focus on the next card in its lane, else the previous one, else the lane's collapse button. (US-7)
- AC-27: When the user closes the menu with Escape, or cancels a confirm the menu opened, the board shall return focus to the card. (US-2, US-7)
- AC-28: When the user presses Right, Enter or Space on a submenu item, the menu shall open its submenu with focus on the ticked row, and Left or Escape in the submenu shall close it with focus on its item. (US-2)
- AC-29: When the user types a letter with no Ctrl, Alt or Meta in an open `DropMenu`, the menu shall move focus to the next row of the focused panel whose label starts with that letter, ignoring case and wrapping around. (US-2)
- AC-30: While a `DropMenu` is open, a typed character shall run no board shortcut, the "/" search shortcut included. (US-2)
- AC-31: The menu shall have the `menu` role, named "Actions for CODE", with `menuitem` rows; a submenu item shall set `aria-haspopup` to `menu` and set `aria-expanded`, and a submenu row shall be a `menuitemradio` with `aria-checked`. (US-2)
- AC-32: At desktop width, a submenu panel's rows shall lead with the glyph their item names, as the rows of the top-level panel do. (US-4, US-5)
- AC-33: The Keyboard shortcuts modal's "On the board" list shall show the keys "Menu or Shift F10" with the label "Open the focused card's menu", after "Move the focused card". (US-10)
- AC-34: While the menu is open, when a live update changes its ticket, the submenus shall tick the new values. (US-9)
- AC-35: If the menu's ticket is deleted, or moves to a hidden lane, while the menu is open, then the board shall close the menu. (US-9)
- AC-36: When a ticket opens in the drawer while the menu is open, the board shall close the menu. (US-1)
- AC-37: While the menu is open for a card, the board shall show that card's focus ring, as the approved mockup does. (US-1, US-2)
- AC-38: If a long press opened the menu, then the menu shall stay open when the touch ends. (US-3)

## Design

### useTicketContextMenu

A composable in `web/src/composables/useTicketContextMenu.js`, shaped as `usePlanningRowMenu.js`: module-level state holds the registered `DropMenu` and the code it is open for.

```
useTicketContextMenu(menu?) -> {
  items(code) -> MenuItem[],
  pick(key),
  current,            // ref of the code
  register(menu),
  menuFor(code) -> { show(el, opener, at) },
}
```

`items` reads the card from `useBoard`, the access from `useMeta`, the sort from `useBoardView`, and builds the list of AC-8 or AC-9. The submenus come from `useFieldMenus`, each row given the `menuitemradio` role:

```
laneItems(columns, card.column, columnOf(code))   // columnOf from useEpicProgress
priorityItems(card.priority)
assigneeItems(team, card.assignee)
```

Item keys are `open`, `top`, `bottom`, `copy-link`, `copy-path`, `archive` and `delete`, and for submenu rows:

```
lane:NAME
priority:NAME
assignee:HANDLE
```

`pick` runs a tick after the pick, as the Planning row menu does, since the menu closes and returns focus to the card first. A ticked value returns without a write. Each key goes to:

```
lane:NAME          move(code, NAME, null)                  // useTicketWrites
top                move(code, column, 0)
bottom             move(code, column, others)              // others: the lane's other cards
priority:NAME      setFields(code, { priority }, SAID.priority(code, NAME))
assignee:HANDLE    setFields(code, { assignee }, SAID.assignee(code, HANDLE))
copy-link          copyTicketLink(code)                    // useClipboard
copy-path          copyPath(card.path)
archive            confirmArchive(code)                    // useTicketRemoval(useTicketWrites())
delete             confirmDelete(code)
open               open(code)                              // useTicketRoute
```

`SAID` moves out of `useFieldSave.js` into a shared export. After a move, focus goes to the card as `useCardMoveKeys.js` puts it there, by its `data-card` attribute with scrolling into sight; after a removal, to the neighbor of AC-26.

Tested in `useTicketContextMenu.test.js`: the item list for a writer, a viewer, an epic with tickets, a sorted board, a first and a last card; each key's write and its arguments; no write for a ticked value; focus after a move and after a removal.

### TicketContextMenu

`web/src/components/ticket/TicketContextMenu.vue`, a molecule holding one menu:

```
DropMenu (role menuitem, keepOpen false, items from items(current), @pick pick)
  #priority
    PriorityMark (level item.prio)
```

It registers its `DropMenu` through `useTicketContextMenu(menu)`. A watch closes the menu when `current` is no longer a card on the board (AC-35). `KanbanBoard.vue` mounts it once.

### KanbanCard gestures

`KanbanCard.vue` binds the handlers of `useContextMenu`, given the card's `menuFor` and its root element, to the root's `contextmenu` and `keydown` events, and the handlers of `useLongPress` to its pointer events. The root's style turns off `-webkit-touch-callout` and `user-select` so the browser shows neither its long press menu nor its link preview (AC-6).

### useLongPress

`web/src/composables/useLongPress.js` takes a handler and returns the pointer handlers for an element. A `pointerdown` with `pointerType` touch starts a 500 ms timer; a move beyond 10 px, `pointerup` or `pointercancel` clears it. The lanes' SortableJS takes the same 10 px as its `fallbackTolerance`, so a touch that trembles less than that starts no drag and stays a press. When the timer fires, it calls the handler with the touch point, swallows the `click` and the native `contextmenu` that follow on that element, and cancels a drag under way. How SortableJS 1.15.7 behaves when a still touch passes its 150 ms delay is proven in a browser with touch emulation before the code relies on it. Timers are released with `onScopeDispose`. Tested with fake timers: fires at 500 ms, never on a move past 10 px or an early `pointerup`, never for a mouse, and swallows the following click.

### DropMenu: letter jump and submenu glyphs

`useDropMenu.js`'s `keydown` handles a single printable character with no Ctrl, Alt or Meta: it moves focus to the next row of the focused panel whose label starts with it, wrapping, and stops the event so no board shortcut runs (AC-29, AC-30). The rows of both panels become `DropMenuRow.vue`, a molecule taking the row and forwarding the `type`, `priority` and `lead` slots, so a submenu row draws its glyph (AC-32). Tested in `DropMenu.test.js`.

### IconSignal

`web/src/components/icons/IconSignal.vue`, the Lucide `signal` icon in the format `docs/wiki/coding/vue/icons.md` gives:

```
<path d="M2 20h.01" />
<path d="M7 20v-4" />
<path d="M12 20v-8" />
<path d="M17 20V8" />
<path d="M22 4v16" />
```

### Shortcuts row

`useShortcutTable.js` gains, after "Move the focused card", the row:

```
{ keys: ['Menu', 'or', 'Shift', 'F10'], label: "Open the focused card's menu" }
```

`KeyCombo.vue` adds `or` to its words, drawn as `then` and `to` are.

### Layers

Web only. Every action uses a route that exists: `move`, `edit` with `priority` or `assignee`, `delete` and `delete --hard`, with their MCP tools. The server refuses a viewer's write with 403 as today.

## Verification Plan

### VP-1: Opening and closing the menu (covers AC-1, AC-2, AC-10, AC-27, AC-28, AC-31, AC-36)

- **Preconditions:** the web unit suite; a board served by `diskette serve` from a scratch copy of a project with tickets in three lanes, opened at 1440 px as a writer.
- **Expectations:** a right click opens the menu at the pointer with no browser menu; the Menu key and Shift+F10 open it under the focused card with focus on Open; Open opens the drawer; Escape closes the menu and returns focus to the card; a ticket opening in the drawer closes the menu; submenus open and close with the keys of AC-28; the roles and ARIA states are as AC-31 says.
- **Verified when:** `useTicketContextMenu.test.js` and `KanbanCard.test.js` pass with a case per criterion, and in the browser each outcome is seen, the roles in the accessibility tree.

### VP-2: Long press on a touch screen (covers AC-3, AC-4, AC-5, AC-6, AC-7, AC-38)

- **Preconditions:** `useLongPress.test.js`; the scratch board in a browser with touch emulation, at 390 px and at 1440 px.
- **Expectations:** a still 500 ms touch opens the sheet at 390 px and the menu at the touch point at 1440 px; the card stays in place, the ticket stays closed and no browser long press menu shows; a touch that moves 10 px or more early drags or scrolls as today.
- **Verified when:** the unit tests pass, and in the emulated browser a long press opens the menu with the card's lane and rank unchanged after the touch ends, and a moving touch drags the card to another lane.

### VP-3: The items for each viewer and card (covers AC-8, AC-9, AC-11, AC-13, AC-15, AC-16, AC-18, AC-20)

- **Preconditions:** the unit suite; the scratch board as a writer and as a viewer (`can_write` false), with an epic that has tickets, and sorted by planning order and by priority.
- **Expectations:** the writer's and the viewer's lists, the submenu contents and ticks, and every disabled item with its hint are as the criteria say.
- **Verified when:** a unit case per criterion passes, and the browser shows each list and hint.

### VP-4: Changing a card from the menu (covers AC-12, AC-14, AC-17, AC-19, AC-21, AC-22, AC-23)

- **Preconditions:** the unit suite; the scratch board as a writer, sorted by planning order.
- **Expectations:** each move, priority and assignee change shows at once, saves to the ticket's file and toasts its text; focus follows a moved card; a ticked value sends no request; a refused write puts the old value back with a warning toast.
- **Verified when:** the unit cases pass, the ticket files hold the new values after each change in the browser, and a forced 409 or 500 in a unit case restores the card.

### VP-5: Copying, archiving and deleting (covers AC-24, AC-25, AC-26, AC-27)

- **Preconditions:** the unit suite; the scratch board as a writer, with a lane of three cards.
- **Expectations:** the copies put the link and the path on the clipboard with the drawer's toasts; Archive and Delete permanently ask first and act on a yes; focus goes to the next card, the previous one, or the lane's collapse button; a cancel returns focus to the card.
- **Verified when:** the unit cases pass, and in the browser the clipboard holds each value, the ticket's folder is archived or gone, and focus is where AC-26 and AC-27 say.

### VP-6: Letter jump and shortcuts (covers AC-29, AC-30, AC-33)

- **Preconditions:** `DropMenu.test.js` and the shortcut modal's tests; the scratch board.
- **Expectations:** a typed letter moves focus to the next matching row and wraps; "c" in an open menu opens no New ticket modal; the shortcuts modal lists the new row in its place.
- **Verified when:** a unit case per criterion passes, and the browser shows the jump, no shortcut firing, and the modal row.

### VP-7: Layout and themes (covers AC-3, AC-32, AC-37)

- **Preconditions:** the scratch board at 1440 px and at 390 px, in the light and dark themes.
- **Expectations:** the card a menu is open for keeps its focus ring; submenu rows lead with their status dots, priority marks and avatars at 1440 px; a submenu opens on the left near the window's right edge; at 390 px the sheet replaces its rows with a submenu under a back row; no sideways page scroll; focus rings show in both themes; the menu matches the approved mockup in `mockup/index.html`.
- **Verified when:** each state is seen in both themes at both widths.

### VP-8: Live updates (covers AC-34, AC-35)

- **Preconditions:** the scratch board with the menu open on a card, and a shell in the scratch project.
- **Expectations:** `diskette edit` of the card's priority ticks the new value in the open Priority submenu; `diskette delete` of the card closes the menu.
- **Verified when:** both are seen in the browser.

## Amendments

- 2026-11-20, planning: AC-12 changed from "toast 'Moved CODE to LANE', as a drag does" to name LANE as the lane's name. The toast uses the column name, as a drag's does.
- 2026-11-20, planning: AC-14 changed from "among all the cards of its lane" to "among every card the board lists in its lane, filters ignored", and LANE named as the lane's name. Hidden epics are never on the board, and a filter must not change which card is first.
- 2026-11-20, planning: AC-15 changed from "first in its lane" to "first among every card the board lists in its lane, filters ignored", to match AC-14.
- 2026-11-20, planning: AC-30 changed from "a typed letter shall run no board shortcut" to "a typed character shall run no board shortcut, the '/' search shortcut included". `useSearchShortcut.js` is the one listener that does not skip an open menu.
- 2026-11-20, planning: AC-35 changed from "leaves the board" to "is deleted, or moves to a hidden lane", which says what leaving means.
- 2026-11-20, planning: AC-36 added. `useDropMenu.js` ignores a press on the opener, so a left click on the same card would open the drawer with the menu still showing.
- 2026-11-20, implementation: AC-37 added. Browser verification found the card's focus ring gone while its menu is open, where the approved mockup keeps it, so the reader loses which card the menu acts on.
- 2026-11-20, review: AC-17 changed from "put focus on the card in its new place and scroll it into sight" to add "as soon as the card shows there" and the collapsed lane's collapse button. Focus waited for the server and was then taken from wherever the user had gone, and a collapsed lane draws no card to focus.
- 2026-11-20, review: AC-31 changed to name the menu "Actions for CODE", as the approved mockup does, so a screen reader hears which ticket the menu acts on.
- 2026-11-20, review: Design of useLongPress changed from "a drag start clears it" to SortableJS taking the same 10 px as `fallbackTolerance`. SortableJS 1.15.7 starts a touch drag on any move after its 150 ms delay, so a finger trembling a few pixels would drag and never open the menu.
- 2026-11-21, implementation: AC-38 added. In touch emulation at 390 px the mouse events a browser sends after the finger lifts reached the sheet's scrim and closed the menu the long press had opened.
