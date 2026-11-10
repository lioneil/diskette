# Move the status menu into the drawer header

**Code:** DEV-0062 · **Date:** 2026-11-10 · **Ticket:** [DEV-0062-ticket-move-the-status-menu-into-the-drawer-header.md](DEV-0062-ticket-move-the-status-menu-into-the-drawer-header.md)

## Summary

The ticket drawer's status (its column) moves from the third chip in the fields (`TicketMeta.vue`) to a menu button in the drawer header, before the "Read the spec" button. A new `TicketStatus.vue` draws it with `FieldChip.vue`. The pick and arrow-key step logic that saves a field moves out of `useTicketFields.js` into a `useFieldSave.js` composable so the header and the fields share it. `FieldChip.vue` gains a `shortcut` prop that puts the key in the tooltip.

## Decisions

Agreed with the user on 2026-11-10:

- **Mockup.** The drawer layout mockup for DEV-0060 to DEV-0064 (`docs/dev/backlog/DEV-0060/progress/mockup/index.html`, gitignored) is approved. This ticket builds only the status button and the removal of the Column chip.
- **Shape.** Option 1 of three: a `useFieldSave` composable extracted from `useTicketFields`, and a `TicketStatus.vue` molecule that uses it. Lifting `useTicketFields` into `ItemDetail.vue`, and teleporting the Column chip into the header, were rejected.
- **Look.** The button uses `FieldChip`'s existing `ghost` variant and takes today's ghost look (3 px side padding, a tinted hover with a gray border) until DEV-0064 restyles that variant to the approved rounded ghost.
- **Name.** The button's accessible name is "Status: In progress", where the chip's was "Column: In progress".
- **Tooltip with the key.** The tooltip is "Status: In progress (M)" and the button carries `aria-keyshortcuts="M"`. The accessible name has no key. The other chips take their keys in DEV-0063.
- **Estimate.** 2 points, as the ticket has it.

## User Stories

| | Story | What the product does | Where it belongs |
|---|---|---|---|
| US-1 | As someone working a ticket in the drawer, I want to see its status in the header next to its actions, so that I read it at a glance. | The status is the third chip in the fields, and its place shifts with the chips before it. | this ticket |
| US-2 | As someone working a ticket, I want to click the status and pick another column, so that I move the ticket without leaving the drawer. | The Column chip opens the column menu and moves the ticket. | this ticket |
| US-3 | As a keyboard user, I want `M` to open the status menu, and the arrows to step the column on the closed button, so that I move the ticket without the mouse. | `M` opens the Column chip's menu; the arrows step the closed chip and save after 600 ms. | this ticket |
| US-4 | As a viewer without write access, I want the status as plain text with its dot, so that I can read it and nothing offers a change I cannot make. | The Column chip is plain text for a viewer. | this ticket |
| US-5 | As someone on a phone, I want the status to fit the header with the other buttons, so that the header stays one line. | The chip wraps with the fields. | this ticket |
| US-6 | As someone watching a ticket an agent moves, I want the button to show the new column on the next live update. | The chip updates on the next live update. | this ticket |

## Design

### `useFieldSave.js` (new, `web/src/composables/`)

`useFieldSave(ticket, writes)` returns `{ pick, step, flushStep }`, moved out of `useTicketFields.js` with their behaviour unchanged:

- `pick(field, key)` saves a menu choice: a `column` through `writes.move(code, key, null)`, any other field through `writes.setFields` with its toast (the `SAID` table moves with it). A choice equal to the current value writes nothing.
- `step(field, key)` previews a value stepped with the arrow keys and saves it once the keys have been still for 600 ms (`STEP_WAIT`), flushing first when the field or the ticket changed. `flushStep()` saves a waiting step now.
- The live-update re-preview watch, the `pagehide` send and the scope-dispose cleanup move with the queue.

`useTicketFields.js` keeps what is tied to `TicketMeta`'s DOM: its `pick` calls `useFieldSave`'s and then refocuses the chip, and the `#open` parent item still opens the parent there. Its `step` and `flushStep` are `useFieldSave`'s. `column` leaves its `menus` and `names`.

### `FieldChip.vue`

A `shortcut` prop (String, default null). When it is set, the menu and popover buttons take the title `` `${label} (${shortcut})` `` and `aria-keyshortcuts` set to the shortcut. The accessible name stays `label`. The read-only and link forms ignore it, since the key does nothing for a viewer.

### `TicketStatus.vue` (new molecule, `web/src/components/ticket/`)

    props: ticket (Detail, required), writes (nullable)
    root: FieldChip field="column" variant="ghost" shortcut="M"
            :label="`Status: ${columnTitle(ticket.column)}`"
            :items="canWrite ? laneItems(meta.columns, ticket.column) : null"
            :read-only="!canWrite"
            @pick="pick('column', $event)" @step="step('column', $event)" @focusout="flushStep"
      #prepend: StatusDot :color="columnDot(ticket.column)"
      default: Block tag="span" class="ticket-status-title"  {{ columnTitle(ticket.column) }}
    expose: open()

`open()` presses the button, as `openField` does for a chip. `.ticket-status-title` cuts the title at 12 characters with an ellipsis at 760 px and below. The column items come from `laneItems` in `useFieldMenus.js`, which already leaves out hidden columns and carries each column's dot.

### `ItemDetail.vue` and `useDrawerShortcuts.js`

`ItemDetail.vue` renders `<TicketStatus v-if="shown" ref="status" :ticket="shown" :writes="writes" />` after the code and before the spec button, so the status shows nothing while the ticket loads. `useDrawerShortcuts` takes a `status` ref, and its `move` action calls `status.value?.open()` in place of `fields.value?.openField('column')`.

### `TicketMeta.vue`

The Column chip goes, with its `StatusDot` import and its `columnDot` and `columnTitle` uses.

### Error handling, live updates and conflicts

Unchanged: a refused move shows the move toasts of today and puts the column back, a live update redraws the button from the ticket, and a conflicting save shows the conflict notice the fields use.

## Acceptance Criteria

1. The drawer header shows the status (its dot and column title) as a menu button, before the "Read the spec" button, or before the more actions button when the ticket has no spec; nothing shows there while the ticket loads.
2. Clicking it opens the column menu with the current column chosen, and picking a column moves the ticket and updates the button.
3. The Column chip is gone from `.ticket-meta-fields`.
4. `M` opens the menu in its new place, and the arrows on the closed button step the column and save once, 600 ms after the last press.
5. A viewer without write access sees the status as plain text with its dot, and no menu opens.
6. The button is named "Status: In progress", its tooltip is "Status: In progress (M)", and it carries `aria-keyshortcuts="M"`, `aria-haspopup="menu"` and `aria-expanded`.
7. At 390 px the header stays one line, the column title is cut with an ellipsis at 12 characters, and the page does not scroll sideways.
8. The fields' other menus keep their pick, step and toasts, with their logic in `useFieldSave.js`.

## Testing

- `useFieldSave` (Vitest): the cases of `useTicketFieldsStep.test.js` move to it, plus a `column` pick and step that go through `writes.move`.
- `useDrawerShortcuts.test.js`: `M` calls `status.open()`, and A, P and L still call `openField`.
- `FieldChip` (Vitest, mounted): with `shortcut` the title holds the key and `aria-keyshortcuts` is set; the accessible name has no key; the read-only form has neither.
- `useTicketFieldsOpen.test.js` keeps passing without the column.
- Lint, the full Vitest suite and the build.

## Verification Plan

### VP-1: The status is in the header and moves the ticket (covers AC 1, 2, 3)

- **Preconditions:** a scratch copy of a diskette project served by the built binary in the foreground, one ticket with a spec and one without, opened in the drawer at 1440 px.
- **Expectations:** the status button sits before the spec button, or before the more actions button on the ticket with no spec; picking another column moves the ticket and the button shows the new column; the fields show no Column chip.
- **Verified when:** the drawer shows this for both tickets, and the moved ticket's file is in the new column's folder.

### VP-2: Keyboard and accessibility (covers AC 4, 6)

- **Preconditions:** the same drawer, focus in it.
- **Expectations:** `M` opens the status menu; Escape returns focus to the button; two Down presses on the closed button step two columns and write one move; the button's name, title and ARIA attributes are as AC 6 says.
- **Verified when:** the accessibility tree and the DOM attributes match AC 6, and the scratch project's git history shows one move for the two presses.

### VP-3: Read-only viewer (covers AC 5)

- **Preconditions:** the scratch project served read-only (a viewer with `can_write` false).
- **Expectations:** the status is plain text with its dot, clicking it opens nothing, and `M` does nothing.
- **Verified when:** no menu appears and no write is sent.

### VP-4: Phone width (covers AC 7)

- **Preconditions:** the drawer at 390 px, a ticket in a column whose title is longer than 12 characters.
- **Expectations:** the header is one line, the title ends in an ellipsis, and the page has no sideways scroll.
- **Verified when:** a screenshot shows it and `document.documentElement.scrollWidth` equals the window width.

### VP-5: The other fields still save (covers AC 8)

- **Preconditions:** the Vitest suite and the drawer from VP-1.
- **Expectations:** priority and assignee picks and steps save with their toasts as before.
- **Verified when:** the `useFieldSave` and `useTicketFields` tests pass and a priority step in the drawer writes once with its toast.
