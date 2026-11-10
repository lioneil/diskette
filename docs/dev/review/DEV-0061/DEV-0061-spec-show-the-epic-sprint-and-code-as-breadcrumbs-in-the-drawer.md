# Show the epic, sprint and code as breadcrumbs in the drawer header

## Decisions

- **A molecule with its own composable.** `web/src/components/ticket/TicketBreadcrumbs.vue` draws the crumbs and `web/src/composables/useTicketBreadcrumbs.js` holds their menus and picks. The epic and sprint menus move out of `useTicketFields.js`, whose `chipOf`, `slotAfter` and `refocus` look up chips inside the fields row's root and so cannot serve the header. Decided with the user on 2026-11-10.
- **The crumbs are ghost `FieldChip`s.** The Epic and Sprint crumbs are `FieldChip` with `variant="ghost"`: the chip already gives the menu (`items`), the link for a viewer (`to`), the plain text (`readOnly`), the shortcut in the tooltip and `aria-keyshortcuts`, and the ghost look of DEV-0064.
- **`SlideGroup` scrolls the crumbs.** A new container atom, `web/src/components/containers/SlideGroup.vue`, named after Vuetify's VSlideGroup, scrolls its content sideways with the scrollbar hidden and fades a clipped edge into `--surface` only while there is more to scroll that way. `useSlideGroup.js` keeps the two edges current on scroll and on resize.
- **`List` lays out a row.** `List.vue` takes `direction: 'column' | 'row'` (the name `Flex` uses), so the crumbs are an `ol` with List's list reset and no class of their own for layout.
- **`TypeGlyph` takes `disabled`.** It draws the glyph in `--text-dim`, as Vuetify's VIcon dims with `disabled`, for the glyph of "No epic".
- **`openOnArrow` on `DropMenu` and `FieldChip`.** Named in the style of Vuetify's `openOnClick` and `openOnFocus`. With it set, Down on a closed radio menu's trigger opens the menu, and the arrows, Home and End do not step the choice, since the crumb menus' first item navigates.
- **Read-only crumbs hover like the others.** A viewer's crumb links show the ghost `--hover` background (AC 8); the mockup's underline is not built. Decided with the user on 2026-11-10.
- **An unset crumb's name.** "Epic: none" and "Sprint: none", so the tooltips read "Epic: none (Shift+E)" and "Sprint: none (S)".
- **The loading header.** While the ticket loads, `ItemDetail.vue` keeps today's `.item-detail-code` span with the code alone.

## User Stories

| | Story | What the product does today | Where it belongs |
|---|---|---|---|
| US-1 | As someone reading a ticket in the drawer, I want its epic, sprint and code in a fixed place at the top, so that I know where it belongs. | The header shows the type glyph and the code; Sprint and Parent are chips in the fields row, shown only once set. | this ticket |
| US-2 | As a writer, I want to open the epic, or show the sprint on the board, from its crumb, so that I can go there in one click. | The Parent chip's menu has "Open DEV-0017"; nothing leads to the sprint. | this ticket |
| US-3 | As a writer, I want to move the ticket to another epic or sprint from the crumb, by mouse or with `Shift+E` and `S`, so that I change it where I read it. | The Parent and Sprint chips, or Add while unset; no keys. | this ticket |
| US-4 | As a viewer without write access, I want the crumbs as links, so that I can still go to the epic and the sprint. | The Parent chip is a link; the Sprint chip is plain text. | this ticket |
| US-5 | As someone on a phone or a narrow drawer, I want the header on one line with the crumbs scrolling sideways and a fade where there is more, so that nothing wraps or pushes the buttons off. | One line holding the glyph and the code. | this ticket |
| US-6 | As someone editing the fields, I want Sprint and Parent gone from the fields row and from Add, so that each shows in one place. | Both are chips and Add entries. | this ticket |

## Design

### Files

- Create `web/src/components/containers/SlideGroup.vue` and `web/src/composables/useSlideGroup.js`.
- Create `web/src/components/ticket/TicketBreadcrumbs.vue` and `web/src/composables/useTicketBreadcrumbs.js`.
- Modify `web/src/components/containers/List.vue` (`direction`), `web/src/components/ticket/TypeGlyph.vue` (`disabled`), `web/src/components/containers/DropMenu.vue` and `web/src/composables/useDropMenu.js` (`openOnArrow`), `web/src/components/ticket/FieldChip.vue` (passes `openOnArrow` to its DropMenu).
- Modify `web/src/components/ticket/ItemDetail.vue`: `TicketBreadcrumbs` replaces the header's `TypeGlyph` and `.item-detail-code` once the ticket is shown.
- Modify `web/src/composables/useShortcutTable.js` and `web/src/composables/useDrawerShortcuts.js`: the `S` and `Shift+E` rows and their actions.
- Modify `web/src/composables/useTicketFields.js` and `web/src/components/ticket/TicketMeta.vue`: Sprint and Parent leave the fields row and Add.

### SlideGroup (container atom)

```
Block.slide-group (data-more-start, data-more-end)     ::before and ::after are the 28 px fades
  Block.slide-group-scroller (ref, @scroll)              overflow-x auto, scrollbar hidden
    slot
```

`useSlideGroup(scroller)` returns `moreStart` and `moreEnd` refs: `scrollLeft > 1`, and `scrollLeft + clientWidth < scrollWidth - 1`. They are updated on `scroll` and by a `ResizeObserver` on the scroller and its first child. A fade shows (`opacity: 1`) only while its flag is set, with a `--dur-fast` opacity transition; the fades take no pointer events. The root has `min-width: 0` and `flex: 1` is left to the caller.

### TicketBreadcrumbs (ticket molecule)

Props: `ticket` (the open ticket, required), `writes` (the ticket store, or null) and `copy` (the function that copies the code, the drawer's `copyCode`). It exposes `open(field)`, which opens the `epic` or `sprint` crumb's menu and does nothing when that crumb has none.

```
SlideGroup.ticket-breadcrumbs
  Block (tag nav, aria-label "Ticket location")
    List (tag ol, direction row, gap none)
      ListItem
        FieldChip.ticket-breadcrumbs-crumb[.ticket-breadcrumbs-unset]
            (field epic, variant ghost, label epic.label, shortcut Shift+E, open-on-arrow,
             items: menus.epic for a writer on a non-epic ticket, else null,
             read-only: no menu and no link, to: epic link for a viewer when set, @pick)
          #prepend  TypeGlyph (ticket-type epic, size default, disabled when unset)
          the epic's code | "No epic"
      ListItem.ticket-breadcrumbs-separator (aria-hidden)
        IconChevronRight (size small)
      ListItem
        FieldChip.ticket-breadcrumbs-crumb[.ticket-breadcrumbs-unset]
            (field sprint, variant ghost, label sprint.label, shortcut S, open-on-arrow,
             items: menus.sprint for a writer, else null,
             read-only: viewer with no sprint, to: sprint link for a viewer when set, @pick)
          #prepend  IconTimer (size small)
          the sprint's code | "No sprint"
      ListItem.ticket-breadcrumbs-separator (aria-hidden)
        IconChevronRight (size small)
      ListItem (aria-current page)
        Flex.ticket-breadcrumbs-crumb (tag span, align center, gap x-small)
          TypeGlyph (ticket-type ticket.type, size default)
          the ticket's code
          CopyButton (size x-small, title "Copy code", aria-label "Copy the ticket code", copy)
```

Its own classes: `.ticket-breadcrumbs` is `flex: 1` in the header; `.ticket-breadcrumbs-crumb` is `--fs-md`, weight 600, `--text`, tabular numbers, no wrap; `.ticket-breadcrumbs-unset` is `--text-dim`, weight 400, and sets `--field-chip-prepend-color: var(--text-dim)`; `.ticket-breadcrumbs-separator` is `--text-dim`. The SlideGroup is keyed by the ticket's code, so a newly opened ticket starts scrolled to the Epic crumb.

### useTicketBreadcrumbs

`useTicketBreadcrumbs(ticket, writes)` returns:

- `epic`: `{ code, label, link }`. `label` is `Epic: DEV-0017, Sprint data model` (the epic's title from `useBoard`'s tickets, or `Epic: DEV-0017` when it is not loaded) or `Epic: none`; `link` is `/board/DEV-0017` or null.
- `sprint`: `{ code, label, link }`. `label` is `Sprint: SPRINT-0002, Planning on the board` (the name from `useSprints`, or the code alone) or `Sprint: none`; `link` is `/board?sprint[0]=SPRINT-0002`, the query `useFilterUrl.js` parses, or null.
- `menus.epic`: `{ key: '#open', label: 'Open DEV-0017', icon: IconExternalLink, role: 'menuitem' }` when the ticket has a parent, then every epic on the board other than the ticket as `{ key: code, label: 'CODE Title' }`, then `{ key: '', label: 'No epic' }`, marked with `mark` from `useFieldMenus.js` against the parent. An epic's own ticket gets no menu (`isEpic` true).
- `menus.sprint`: `{ key: '#board', label: 'Show SPRINT-0002 on the board', icon: IconColumns3, role: 'menuitem' }` when the ticket has a sprint, then `sprintItems(sprints, current)` from `useFieldMenus.js` (planned and active sprints, then "No sprint").
- `isEpic`: whether the ticket is an epic.
- `pick(field, key)`: `#open` opens the parent with `useTicketRoute().open`; `#board` pushes the sprint's link with the router; any other key saves through `useFieldSave(ticket, writes).pick`, `parent` for the `epic` crumb and `sprint` for the `sprint` crumb, which shows today's toasts ("DEV-0059 parent set to DEV-0017", "DEV-0059 has no parent", "DEV-0059 added to SPRINT-0003", "DEV-0059 taken out of its sprint").

### openOnArrow

`useDropMenu.js`'s `triggerKeydown`: when `props.openOnArrow` is set, a plain Down on the closed trigger calls `show(e.currentTarget)` with `preventDefault`, and Up, Down, Home and End never step. Without it, nothing changes. `DropMenu.vue` declares the prop and `FieldChip.vue` declares it and passes it to its DropMenu.

### The fields row

`useTicketFields.js`: `OPTIONAL` becomes `['points', 'due', 'labels']`; `ADD_LABEL`, `ADD_ICON` and `CHIP` lose `sprint` and `parent`; `menus` loses `sprint` and `parent`; `late`, `lateItems`, `pickLate`, the `els.late` ref, `offered`, the `OPEN` key and its branch in `pick`, `sprintName`, and the imports only they used (`IconTimer`, `IconCornerDownRight`, `IconExternalLink`, `useSprints`, `useTicketRoute`, `useBoard`) are removed; `add` only opens popovers. `TicketMeta.vue`: the `late` DropMenu, the `to` binding for a parent link, and the sprint and parent icons in the chips' `#prepend` go.

### Shortcuts

`useShortcutTable.js`, drawer group, after Edit the labels: `{ keys: ['S'], label: 'Change the sprint', key: 's', action: 'sprint', write: true }` and `{ keys: ['Shift', 'E'], label: 'Change the epic', key: 'E', action: 'epic', write: true }`. `useDrawerShortcuts.js` takes a `crumbs` ref (`{ open: (field: string) => void }`), and its `sprint` and `epic` actions run `onTicket(() => crumbs.value?.open('sprint' | 'epic'))`.

### Visible changes

Each was approved on 2026-11-10 in the mockup under DEV-0060's `progress/mockup/`, with the departures in Decisions:

- The header reads Epic › Sprint › Code with an icon before each crumb; the type glyph moves from before the code into the code crumb at 16 px (it was 14 px), and the code turns from `--text-dim` to `--text`.
- "No epic" and "No sprint" show dim when unset.
- The crumbs scroll sideways inside the header's spare width with edge fades.
- The Sprint and Parent chips and their Add entries are gone from the fields row.

Any other visible difference is a regression.

## Acceptance Criteria

1. The header reads `DEV-0017 › SPRINT-0002 › DEV-0059`: the epic's code, the sprint's code and the ticket's code, with the epic glyph, `IconTimer` and the ticket's type glyph before them. The tooltips are "Epic: DEV-0017, Sprint data model (Shift+E)" and "Sprint: SPRINT-0002, Planning on the board (S)". The code crumb is in the text color and keeps the copy button.
2. A ticket with no epic shows "No epic", and one with no sprint "No sprint", in `--text-dim` with the icon dim, so the three crumbs are always there.
3. The Epic crumb's menu lists "Open DEV-0017" first (opens the epic in the drawer), then every epic and "No epic", with the current one chosen; a pick saves `parent`.
4. The Sprint crumb's menu lists "Show SPRINT-0002 on the board" first (opens `/board?sprint[0]=SPRINT-0002`), then the planned and active sprints and "No sprint", with the current one chosen; a pick saves `sprint`.
5. The code crumb is the current page (`aria-current="page"`) and opens no menu.
6. The Sprint and Parent chips are gone from `.ticket-meta-fields`, and Sprint and Parent are gone from its Add menu.
7. The header is one line at every width; the status, Read the spec, more actions and close stay on the right; the crumbs take the remaining width, scroll sideways with no visible scrollbar, fade at an edge only while there is more that way, and start scrolled to the start.
8. The crumbs use the ghost look with `--radius-control` corners.
9. An epic's own drawer shows "No epic" in the Epic crumb with no menu.
10. `S` opens the Sprint crumb's menu and `Shift+E` the Epic crumb's, for writers, and the Keyboard shortcuts modal lists "Change the sprint" and "Change the epic" under "In the ticket drawer". Down, Enter or Space opens a crumb's menu, and the arrows never step its choice while it is closed.
11. A viewer without write access sees the Epic and Sprint crumbs as links to the epic and to the board filtered to the sprint, with no menus.

## Verification Plan

### VP-1: The building blocks (covers AC 7, 10)
- **Preconditions:** the web test suite runs.
- **Expectations:** `List` with `direction="row"` lays out a row; `TypeGlyph` with `disabled` carries its dim class; `useSlideGroup` reports each edge from the scroll position; a closed radio DropMenu with `openOnArrow` opens on Down and emits no step on Up, Down, Home or End; `useTicketBreadcrumbs` gives the labels, links and menus above and each pick does what it says; `useShortcutTable` finds `S` and `Shift+E` in the drawer group.
- **Verified when:** `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` in `web/` pass, with tests covering each expectation.

### VP-2: The crumbs on the running board (covers AC 1 to 9, 11)
- **Preconditions:** a scratch board served from this branch's build, with an epic, a ticket that has that epic and a planned sprint, a ticket with neither, and the epic itself.
- **Expectations:** the header reads and behaves as AC 1 to 9 say; the menus open by click, by `S` and `Shift+E`, and by Down; picks save and toast; "Open" and "Show on the board" navigate; the fields row has no Sprint or Parent; at 390 px the header is one line with the right fade showing and no page scroll; a read-only board (served with `--host` set to the machine's LAN address and opened at that address, where `can_write` is false) shows links.
- **Verified when:** each expectation is observed on the running board at 1440 px and 390 px, and the user sees the look in both themes.
