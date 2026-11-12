# Show every field in the drawer in a fixed order, assignee first

## Decisions

- **Type stays, last.** DEV-0060 has not yet moved the type to the header, so the Type chip stays in the fields row as its last chip. The row reads Assignee, Priority, Points, Due date, Labels, Type, and DEV-0060 removes the Type chip with nothing else moving. Decided with the user on 2026-11-10.
- **The popover fields are always chips.** `useTicketFields.js` stops filtering the fields edited in the popover: `chips` always holds Points, Due date and Labels, each with an `empty` flag and its placeholder text. `TicketMeta.vue` draws Assignee and Priority as their own chips, then its `v-for` over `chips`, then Type. Writing all six chips out would repeat the popover chip markup three times; one loop over six fields would need a table of prepend content and editor kinds that costs more than it saves.
- **Placeholders and names.** An empty field's text is dim: "Unassigned", "No priority", "No points", "No due date", "No labels". Its accessible name is "Assignee: Unassigned" and "Priority: None" as today, and "Points: none", "Due: none" and "Labels: none" for the popover fields, following "Epic: none" in the breadcrumbs.
- **Glyphs.** An empty Priority shows no `PriorityMark`. Points and Labels have no glyph, set or empty. The Due chip keeps its calendar glyph whether set or empty, as in the approved mockup (DEV-0060 `progress/mockup/`, `fieldsProposed`), so the icon marks the field when it has no date.
- **One placeholder class.** `.ticket-meta-unassigned` becomes `.ticket-meta-placeholder` (`--text-dim`) and serves every placeholder. The bold `.ticket-meta-priority` stays for a set priority only.
- **The shortcut in the tooltip.** The Assignee, Priority and Labels chips pass `shortcut` "A", "P" and "L" to `FieldChip`, so their tooltips end with the key and they carry `aria-keyshortcuts`, as the ticket's Accessibility section asks. `FieldChip.vue` already builds both from `shortcut` (`tip` and the `aria-keyshortcuts` binding).
- **The Add menu goes.** Removed from `useTicketFields.js`: `OPTIONAL` (replaced by `FIELDS`), `ADD_LABEL`, `ADD_ICON` with the `IconHash` and `IconTag` imports, `isSet`, `menus.add`, `slotAfter`, `add`, and the fallbacks to the Add chip in `refocus`, `place`, `closePop` and `openField`. Removed from `TicketMeta.vue`: the dashed Add `FieldChip` and the `IconPlus` import. The `lateItems`, `pickLate` and `late` menu named in the ticket were already removed by an earlier change; `menus.add` and `add` are what is left of them.
- **The popover chips lose their dead menu bindings.** Since the Sprint and Parent chips left the row, no popover chip has a `menu`, so the loop's `items`, `@pick` and `@step` bindings and the `menu?` key in the `chips` type are removed.
- **Clearing points.** Added on 2026-11-10 with the user, after the browser check found that points, once set, could not be cleared from the web, the API, MCP or the CLI. The domain `Edit` gets `ClearPoints bool`, which removes the `points:` key; giving both `ClearPoints` and `Points` is refused with "give points or clear them, not both". `PATCH /api/v1/tickets/{code}` clears on `"points": null` (JSON merge patch) and keeps the value when `points` is absent. The MCP `ticket_update` tool takes `clear_points` ("remove the story points"), since the SDK cannot tell null from absent. `diskette edit --points ""` clears, as `--due ""` does; the flag help reads "story points, or empty to clear", and a value that is not a whole number is refused with "points must be a whole number". In the drawer, saving an empty Points field on a ticket with points sends `{ points: null }`, closes the popover and toasts "<CODE> has no points".
- **Bulk operations.** N/A: the fields edit the one open ticket; the Planning page edits a selection. Added to the ticket's Feature checklist.
- **The fields in a card, beside the description.** Added on 2026-11-11 with the user, from the side card mockup in `progress/mockup-side-card/`. The fields row and the stamps line become one card of label and value rows (a bordered `Sheet`), with the stamps as its last rows after a divider. When the drawer is 680 px or wider, the card is a 232 px column right of the description and sticks 16 px below the top of the drawer body while the description scrolls. Narrower, it is under the title, with two label and value pairs per row from 460 px and one below 460 px or on a phone. Only the description shares the width: Links, Documents and Comments follow at full width, below the card when the card is the taller. The mockup's 24 px column gap and 6 px around the divider become 20 px and 8 px, on the gap scale. The divider and the stamps show only when the ticket has a stamp. While a popover is open it keeps the place it opened at as labels are added or removed, so a second click on a remove button lands where the first did; it still follows its chip when the drawer body scrolls, the drawer is resized or the card changes layout (decided with the user on 2026-11-11, after the browser check found the Labels popover jumping a line as the row wrapped).
- **Componentized.** The user asked for the card to be built from components. `PageBody` (containers) lays out main content with an `#aside` slot, beside it or above it, the aside first in the DOM so Tab reaches the fields before the description, as today. `DescriptionItem` (containers) is one term and its details in a `DescriptionList`. `TicketStamps` (ticket) shows the stamps. `TicketMetaList` (ticket) is the list both the fields and the stamps use, with the card's settings, the one or two pair columns and a row height that matches the field chip's, so the two lists line up and keep one rhythm (approved with the user on 2026-11-11, after the review found the settings written twice). `useTicketBodyLayout` decides the layout from the drawer's width. `DescriptionList` gains `size` (`small` sets `--fs-xs`) and `align` (the rows' `align-items`), and `FieldChip` gains `flush`, which pulls the chip left by its own padding so every value starts at the same edge.
- **The side pane is the only wide layout.** Decided with the user on 2026-11-12, after DEV-0152 floated the card inside the description and DEV-0153 added a Settings choice between that and a side pane. From 680 px the fields are always in the side pane; narrower, or on a phone, they are the full width card under the title. Removed with the wrap: the `wrap` placement of `PageBody` (its float, the `bleedBlock` and `bleedInline` props and the footer's `clear`), the `editing` input of `useTicketBodyLayout` and the `isEditing` that `BodyEditor` exposes for it, the three pair row of `TicketMetaList`, `TicketMeta` and `TicketStamps` (reached only by the card across a wide drawer while editing), and the `flow-root` rule in `Markdown.vue` that narrowed images and diagrams beside the float. The description's `:focus-visible` goes back to the accent `outline` with `--focus-offset`, since the inset shadow only avoided the floated card's fill. Removed with the choice: the "Ticket drawer" section of `SettingsModal.vue`, `useFieldsLayout.js` and `PREFERENCES.drawerFields`. A `diskette.drawer.fields` value already saved in a browser is left there and no longer read. The `requestAnimationFrame` in `useTicketFields.openField` stays, since an open menu closes on any scroll in every layout.

## User Stories

| | Story | What the product does today | Where it belongs |
|---|---|---|---|
| US-1 | As someone working a ticket, I want Assignee, Priority, Points, Due date and Labels always in that order, so that I find each one in the same place on every ticket. | Type, Priority and Assignee always show; Points, Due date and Labels show once set. | this ticket |
| US-2 | As someone reading a ticket, I want an empty field to show a dim placeholder, so that I see it is empty and not missing. | "Unassigned" and a bold "None" only. | this ticket |
| US-3 | As a writer, I want to click an empty field, or press `A`, `P` or `L`, to set it, so that I need no Add menu. | Add, then the field's popover. | this ticket |
| US-4 | As a writer, I want setting or clearing a field to change only its value, so that nothing moves under my pointer. | Chips appear and disappear. | this ticket |
| US-4b | As someone editing a ticket from the drawer, the CLI, MCP or the API, I want to clear its points, so that an estimate set by mistake can be removed. | No layer can clear points. | this ticket |
| US-5 | As a viewer without write access, I want the same fields, order and placeholders as plain text, so that I read every ticket the same way. | Only the set fields. | this ticket |
| US-6 | As a writer, I want to change the type from the Type chip, last in the row, until the header's type glyph takes it over. | The Type chip is first. | this ticket; DEV-0060 removes the chip |
| US-7 | As someone reading a ticket, I want the fields in a card of labeled rows, beside the description when I widen the drawer, so that I read each field by its name and the description starts right under the title. | A row of chips and a stamps line under the title. | this ticket |
| US-8 | As someone with a wide drawer, I want the fields in the side pane, so that they stay in one place while I read and edit. | The card wraps into the description unless Settings picks the pane. | this ticket |
| US-9 | As someone with a narrow drawer or a phone, I want the fields as a full width card under the title, so that the description keeps the drawer's width. | Already does this. | exists: `useTicketBodyLayout.js` (`placement` is `top` below 680 px) |
| US-10 | As someone opening Settings, I want no Fields choice once only one wide layout is left, so that Settings offers only real choices. | A "Ticket drawer" Fields radio group. | this ticket |

## Design

### Files

- Modify `web/src/composables/useTicketFields.js`: always three popover chips, with `empty`; the Add menu's code removed.
- Modify `web/src/components/ticket/TicketMeta.vue`: the new order, the placeholders, the shortcuts, no Add chip.
- Modify `web/tests/useTicketFieldsOpen.test.js`: the Add tests replaced.
- Create `web/src/components/containers/PageBody.vue`, `web/src/components/containers/DescriptionItem.vue`, `web/src/components/ticket/TicketStamps.vue`, `web/src/composables/useTicketBodyLayout.js`.
- Modify `web/src/components/containers/DescriptionList.vue` (`size`, `align`), `web/src/components/ticket/FieldChip.vue` (`flush`), `web/src/components/ticket/ItemDetail.vue` (the `PageBody` around the fields and the description).

### useTicketFields

```
FIELDS = ['points', 'due', 'labels']            // the popover fields, in the order their chips show
CHIP[f](t) -> { text, label, empty, color? }
  points  set:   "3 points"   / "Points: 3 points"
          empty: "No points"  / "Points: none"
  due     set:   "Due Nov 2"  / "Due: Nov 2, 2026", color error when overdue and not resolved
          empty: "No due date"/ "Due: none"
  labels  set:   ""           / "Labels: ui, drawer"
          empty: "No labels"  / "Labels: none"
chips   = FIELDS.map(f => ({ field: f, ...CHIP[f](t) }))
menus   = { type, priority, assignee }
refocus(field)   -> chipOf(field).focus()
place()          anchors on chipOf(field), or the opener
closePop(true)   focuses chipOf(field), or the opener
openField(field) labels: showPop('labels', chipOf('labels')); others: click the chip
watch(chips, place)                              // a chip's width changes as it is set or cleared
```

### TicketMeta

```
Flex.ticket-meta-fields (wrap, gap small, role group, "Ticket fields")
  FieldChip assignee  (ghost, shortcut A)  Avatar or Avatar nobody;  name, or dim "Unassigned"
  FieldChip priority  (ghost, shortcut P)  PriorityMark when set;     bold priority, or dim "No priority"
  FieldChip v-for chips (ghost, :expanded, @open togglePop, shortcut L on labels)
    #prepend IconCalendar on due
    labels set: LabelChips;  empty: dim c.text;  else c.text
  FieldChip type      (ghost)              TypeGlyph;                 cap(type)
```

### The card and the body

```
useTicketBodyLayout({ width, phone }) -> { beside, columns }
  beside  = !phone && width >= 680
  columns = beside || phone || width < 460 ? 1 : 2

PageBody (props: beside, asideWidth = '232px'; slots: aside, default)
  Grid  template = beside ? 'minmax(0, 1fr) <asideWidth>' : ''   gap = beside ? 'x-large' : 'large'
    Block.page-body-aside  <slot name="aside" />   beside: column 2, row 1, sticky at top 0 (the scroller's 16 px padding above it)
    Block.page-body-main   <slot />                 beside: column 1, row 1

DescriptionItem (props: term, muted)
  div.description-item (display: contents)  ->  DescriptionTerm :muted {{ term }}  +  DescriptionDetails <slot />

TicketMetaList (props: columns)
  DescriptionList size=small align=center gap=x-small column-gap=small
      columns: 1 -> '76px minmax(0, 1fr)';  2 -> '64px minmax(0, 1fr) 64px minmax(0, 1fr)'
      rows at least as tall as a field chip: 28 px, 34 px on a phone
    <slot />

TicketStamps (props: ticket, columns)
  TicketMetaList :columns
    DescriptionItem v-for s in stamps :term=s.label muted
      Opened: Avatar + reporter + ", " + RelativeTime, all dim, wrapping;  others: RelativeTime

TicketMeta (props: ticket, writes, columns)
  Sheet border rounded=small bg-color=surface role=group aria-label="Ticket fields"  (padding 6px 12px)
    Flex column gap=small
      TicketMetaList :columns
        DescriptionItem Assignee | Priority | v-for chips (c.term) | Type, each a FieldChip flush
      Divider              (when the ticket has stamps)
      TicketStamps :ticket :columns   (when the ticket has stamps)
    Teleport Popover (unchanged)

ItemDetail
  TicketTitle
  PageBody :beside
    #aside  TicketMeta :columns
    BodyEditor
  Links, Documents, Comments sections (full width)
```

`CHIP` in `useTicketFields.js` adds `term`: "Points", "Due date", "Labels".

### Visible changes

- The fields are a card of rows reading Assignee, Priority, Points, Due date, Labels, Type on every ticket, then Opened and Updated after a divider. The row of chips and the stamps line under it are gone.
- With the drawer at 680 px or wider, the card is beside the description; narrower, it is under the title. Links, Documents and Comments are full width below.
- Empty fields show dim placeholders. An empty Priority reads "No priority" with no mark, where today it reads a bold "None".
- The dashed Add chip is gone.
- Each value chip fills its value cell (`FieldChip` `block`), so its hover covers the whole cell. Added with the user on 2026-11-11.
- The description has no top padding, so its first line, and the editor's frame when it opens, start level with the card beside it; under the card it starts 16 px below. Added with the user on 2026-11-11.
- The Assignee, Priority and Labels tooltips end with "(A)", "(P)" and "(L)".
- In the 480 px drawer the card has two label and value pairs per row, and at 390 px one.

### The side pane only (2026-11-12)

```
useTicketBodyLayout({ width, phone }) -> { placement, columns }
  placement = !phone && width >= 680 ? 'pane' : 'top'
  columns   = placement === 'top' && !phone && width >= 460 ? 2 : 1

PageBody (props: placement 'top' | 'pane', asideWidth = '248px'; slots: header, aside, default, footer)
  top:  header, aside (full width, margin below), main, footer
  pane: unchanged from DEV-0153

ItemDetail
  layout = useTicketBodyLayout({ width: stack.ticket.width, phone: isPhone })
  PageBody :placement   (no aside width, no bleed props)

TicketMetaList, TicketMeta, TicketStamps: columns 1 | 2
SettingsModal: no "Ticket drawer" section
Deleted: useFieldsLayout.js, web/tests/useFieldsLayout.test.js, PREFERENCES.drawerFields
```

Visible changes: a wide drawer shows the side pane for everyone, the Settings modal loses its "Ticket drawer" section, and the description's keyboard focus ring is an accent outline again. Nothing else changes.

### Status in the fields (2026-11-12)

Decided with the user: the Status dropdown leaves the drawer header and becomes a row of the fields, in the side pane and in the card alike, and the fields take a new order.

```
TicketMeta rows: Type, Status, Priority, Assignee, Points, Due date, Labels; then the divider and the stamps
  Status row: DescriptionItem term="Status" holding <TicketStatus :ticket :writes flush block />
  (TicketStatus's root is FieldChip, so flush and block reach it as props)

ItemDetail: the header loses <TicketStatus> and its `status` ref; useDrawerShortcuts gets no `status`
useDrawerShortcuts: move -> fields.value?.openField('column')   (FieldChip carries data-field="column")
TicketStatus: comment says the chip is a row of the ticket's fields; the 760 px 12ch cap on the title is removed
```

With two pairs per row the card reads Type and Status on the first row, Priority and Assignee on the second, then Points and Due date, then Labels. `M` keeps its row in the Keyboard shortcuts modal and its tooltip "Status: Review (M)". Visible changes: the header holds the breadcrumbs, the spec button, the menu and the close button; the fields show Type first and Status second. Nothing else changes.

### Unchanged

- The accessible names of set fields, and "Assignee: Unassigned" and "Priority: None" for empty ones.
- The menus, the popovers, their keys and the toasts. The stamps keep their times and the reporter's avatar and name.
- `A`, `P` and `L` in `useDrawerShortcuts.js` call `openField` as today.

## Acceptance Criteria

1. The fields show in this order on every ticket: Type, Status, Priority, Assignee, Points, Due date, Labels.
2. An empty field shows a dim placeholder: "Unassigned", "No priority", "No points", "No due date", "No labels". An empty Points and an empty Labels show no glyph, and an empty Priority shows no priority mark.
3. Setting or clearing a field changes its value in place; no field appears, disappears or moves.
4. The Add menu is removed, with the code only it used.
5. Points, Due date and Labels open their popovers from their chips whether set or empty.
6. `A`, `P` and `L` open the Assignee, Priority and Labels fields; their tooltips end with the key and they carry `aria-keyshortcuts`.
7. A viewer without write access sees the same fields, order and placeholders as plain text.
8. Points can be cleared from the drawer (an empty Points field saved), the CLI (`edit --points ""`), MCP (`clear_points`) and the API (`"points": null`); the ticket file loses its `points:` key and the chip reads "No points".
9. The fields and the stamps show as label and value rows. With the drawer at 680 px or wider they are in a 248 px side pane the full height of the drawer body that stays in view while the body scrolls; narrower they are a full width card under the title, two pairs per row from 460 px and one below that or on a phone. Links, Documents and Comments stay full width below the description.
10. The description never wraps round the fields, the Settings modal has no "Ticket drawer" Fields choice, and the code only those used is removed.
11. The Status dropdown is a row of the fields, in the side pane or the card, and is no longer in the drawer header. `M` opens its menu there, scrolled into view, and a viewer without write access sees the status as plain text in its row.

## Verification Plan

### VP-1: The fields' data (covers AC 1, 4, 5, 6)
- **Preconditions:** the web test suite runs.
- **Expectations:** `chips` always holds points, due and labels in that order, with the placeholder texts and names above when empty and today's when set; `menus` has no `add`; `openField('labels')` opens the labels popover from the empty Labels chip; `openField` of a menu field clicks its chip.
- **Verified when:** `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` in `web/` pass, with tests covering each expectation.

### VP-2: The fields on the running board (covers AC 1 to 8)
- **Preconditions:** a scratch board served from this branch's build, with a ticket that has every field set and a ticket with none of them set.
- **Expectations:** both tickets show the six chips in the same order; the empty one shows the dim placeholders with no priority mark; setting and clearing points, a due date and a label from the empty chips keeps every chip in place; `A`, `P` and `L` open their fields and the tooltips show the keys; no Add chip; at 390 px the card shows one pair per row, in order, with no page scroll; a read-only board (served with `--host` set to the machine's LAN address and opened at that address) shows the same row as plain text.
- **Verified when:** each expectation is observed on the running board at 1440 px and 390 px, and the user sees the look in both themes.

### VP-3: Clearing points in every layer (covers AC 8)
- **Preconditions:** the Go and web test suites run.
- **Expectations:** the domain clear removes `points:` and refuses points with a clear; `PATCH` with `"points": null` clears and without `points` keeps; MCP `clear_points` clears; `edit --points ""` clears and `--points abc` is refused; `savePoints` with an empty field sends `points: null` only when the ticket has points.
- **Verified when:** `go test ./...` and `npx vitest run` pass with tests covering each expectation, and `diskette edit CODE --points ""` on a scratch board removes the key from the file.

### VP-4: The fields card and the body layout (covers AC 9)
- **Preconditions:** a scratch board served from this branch's build, with a ticket that has every field set, a long description and a link.
- **Expectations:** `useTicketBodyLayout` gives one pair below 460 px, two from 460 px, the side from 680 px and never on a phone; `PageBody` puts the aside first in the DOM and builds the two columns when beside; on the board, the card is beside the description in a drawer widened to 760 px and stays in view while the description scrolls, under the title at 480 px with two pairs per row and at 390 px with one; Links, Documents and Comments are full width in every layout.
- **Verified when:** `npx vitest run` passes with tests for the layout rule and `PageBody`, and each expectation is observed on the running board at 760 px, 480 px and 390 px.

### VP-5: The side pane only (covers AC 9, 10)
- **Preconditions:** the web test suite runs; a scratch board served from this branch's build, with a ticket that has every field set, a long description and a link.
- **Expectations:** `useTicketBodyLayout` gives `pane` from 680 px and `top` below it or on a phone, whatever the description's editing state, and never more than two pairs; `PageBody` accepts only `top` and `pane`; `SettingsModal` renders no "Ticket drawer" section; no source file references `useFieldsLayout`, `drawerFields`, `page-body-wrap`, `bleed` or a three pair template. On the board: at 760 px the fields are in the side pane, which stays in view while the body scrolls and while the description is edited; at 480 px they are the card under the title with two pairs per row, at 390 px with one; the description's focus ring shows as an accent outline; the Settings modal has no Fields choice; no sideways page scroll.
- **Verified when:** `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` in `web/` pass with tests covering the layout rule, `PageBody` and `SettingsModal`, a Grep of `web/src` for the removed names finds nothing, and each board expectation is observed at 760 px, 480 px and 390 px in both themes.

### VP-6: Status in the fields, in the new order (covers AC 1, 11)
- **Preconditions:** the web test suite runs; a scratch board served from this branch's build, with a ticket that has every field set and one with none set.
- **Expectations:** `TicketMeta` renders its rows as Type, Status, Priority, Assignee, Points, Due date, Labels, with the status read-only without write access; `M` calls `openField('column')`; the drawer header has no status chip. On the board: at 760 px the Status row is second in the side pane, at 480 px Type and Status share the card's first row, at 390 px they are the first two rows; picking a column from the Status row moves the ticket and the chip shows the new column; `M` opens the Status menu with the chip in view.
- **Verified when:** `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` in `web/` pass with tests covering the order, the read-only status and `M`, and each board expectation is observed at 760 px, 480 px and 390 px.
