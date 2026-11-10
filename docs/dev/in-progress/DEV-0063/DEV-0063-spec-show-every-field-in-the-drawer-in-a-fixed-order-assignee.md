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

## Design

### Files

- Modify `web/src/composables/useTicketFields.js`: always three popover chips, with `empty`; the Add menu's code removed.
- Modify `web/src/components/ticket/TicketMeta.vue`: the new order, the placeholders, the shortcuts, no Add chip.
- Modify `web/tests/useTicketFieldsOpen.test.js`: the Add tests replaced.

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

### Visible changes

- The fields row reads Assignee, Priority, Points, Due date, Labels, Type on every ticket.
- Empty fields show dim placeholders. An empty Priority reads "No priority" with no mark, where today it reads a bold "None".
- The dashed Add chip is gone.
- The Assignee, Priority and Labels tooltips end with "(A)", "(P)" and "(L)".
- In the 480 px drawer and at 390 px the row wraps, in the same order.

### Unchanged

- The accessible names of set fields, and "Assignee: Unassigned" and "Priority: None" for empty ones.
- The menus, the popovers, their keys, the toasts and the stamps line.
- `A`, `P` and `L` in `useDrawerShortcuts.js` call `openField` as today.

## Acceptance Criteria

1. The fields show in this order on every ticket: Assignee, Priority, Points, Due date, Labels, then Type until DEV-0060 removes it.
2. An empty field shows a dim placeholder: "Unassigned", "No priority", "No points", "No due date", "No labels". An empty Points and an empty Labels show no glyph, and an empty Priority shows no priority mark.
3. Setting or clearing a field changes its value in place; no field appears, disappears or moves.
4. The Add menu is removed, with the code only it used.
5. Points, Due date and Labels open their popovers from their chips whether set or empty.
6. `A`, `P` and `L` open the Assignee, Priority and Labels fields; their tooltips end with the key and they carry `aria-keyshortcuts`.
7. A viewer without write access sees the same fields, order and placeholders as plain text.
8. Points can be cleared from the drawer (an empty Points field saved), the CLI (`edit --points ""`), MCP (`clear_points`) and the API (`"points": null`); the ticket file loses its `points:` key and the chip reads "No points".

## Verification Plan

### VP-1: The fields' data (covers AC 1, 4, 5, 6)
- **Preconditions:** the web test suite runs.
- **Expectations:** `chips` always holds points, due and labels in that order, with the placeholder texts and names above when empty and today's when set; `menus` has no `add`; `openField('labels')` opens the labels popover from the empty Labels chip; `openField` of a menu field clicks its chip.
- **Verified when:** `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` in `web/` pass, with tests covering each expectation.

### VP-2: The fields on the running board (covers AC 1 to 8)
- **Preconditions:** a scratch board served from this branch's build, with a ticket that has every field set and a ticket with none of them set.
- **Expectations:** both tickets show the six chips in the same order; the empty one shows the dim placeholders with no priority mark; setting and clearing points, a due date and a label from the empty chips keeps every chip in place; `A`, `P` and `L` open their fields and the tooltips show the keys; no Add chip; at 390 px the row wraps in order with no page scroll; a read-only board (served with `--host` set to the machine's LAN address and opened at that address) shows the same row as plain text.
- **Verified when:** each expectation is observed on the running board at 1440 px and 390 px, and the user sees the look in both themes.

### VP-3: Clearing points in every layer (covers AC 8)
- **Preconditions:** the Go and web test suites run.
- **Expectations:** the domain clear removes `points:` and refuses points with a clear; `PATCH` with `"points": null` clears and without `points` keeps; MCP `clear_points` clears; `edit --points ""` clears and `--points abc` is refused; `savePoints` with an empty field sends `points: null` only when the ticket has points.
- **Verified when:** `go test ./...` and `npx vitest run` pass with tests covering each expectation, and `diskette edit CODE --points ""` on a scratch board removes the key from the file.
