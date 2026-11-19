# Change a ticket's type from the drawer header's type icon

The type glyph at the start of the code crumb in the drawer header becomes the control that changes the ticket's type: a click, `T` or the arrow keys change it there, and the Type row leaves the fields card, so the type is read and changed in one place.

## Decisions

- **An icon `Button` in a `DropMenu`, built in `TicketBreadcrumbs.vue`.** The approved mockup draws an x-small icon button around the 16 px glyph inside the code crumb, so the trigger is `Button` with `icon` and `size="x-small"`, as `CopyButton` beside it is, inside `DropMenu`'s `#trigger` slot, as `TicketMenu.vue` builds its More actions trigger. Rejected: a `FieldChip` with only a `#prepend`, which pads 5 px before and 8 px after the glyph and draws a chip where the mockup draws an icon button.
- **The type menu joins the crumbs' composable.** `useTicketBreadcrumbs.js` gains the type's name, its menu (`typeItems` from `useFieldMenus.js`, the items the Type chip shows today), `pick('type', key)`, `step` and `flushStep` from `useFieldSave.js`, and `open('type')`, so `T` reaches the menu through the `crumbs` ref `useDrawerShortcuts.js` already holds.
- **The arrows step, Alt+Down opens.** The ticket's Keyboard navigation names both "the down arrow opens the menu" and "the arrows step the type without opening the menu, like the other field menus". The Priority and Assignee chips step with the arrows and open with Alt+Down, Enter or Space (`triggerKeydown` in `useDropMenu.js`), and the type button does the same, so it gets no `openOnArrow`.
- **The configured types.** The web board's type list is `TYPES` in `web/src/composables/useFieldMenus.js` (feature, task, bug, epic), the same four as `types` in `.diskette/config.yml`; the menu uses it as the Type chip does today. Reading the list from the config is out of scope, as the ticket's Out of Scope keeps adding and renaming types out.
- **The read-only glyph is today's.** A viewer's code crumb keeps the plain 16 px `TypeGlyph`, which gains `role="img"`, the accessible name "Type: Feature" and the same `title`.
- **An epic gets the menu too.** An epic's header shows only the code crumb, and its glyph opens the type menu, as the Type chip changes an epic's type today.
- **The button's padding is `Button`'s.** The x-small icon button pads 2 px, as `CopyButton` does; the mockup drew 3 px. The glyph moves 2 px right of where it is drawn today.

## User Stories

**US-1. As a writer working a ticket in the drawer**, _I want to change its type from the glyph in the code crumb_, **so that** _I change it where I read it_. Where: this ticket.

**US-2. As a keyboard user**, _I want `T` to open the type menu, and the arrows to step the type on the focused glyph_, **so that** _I change the type without the mouse_. Where: this ticket.

**US-3. As a viewer without write access**, _I want the glyph to name the type_, **so that** _I can read the type with a screen reader or a tooltip_. Where: this ticket.

**US-4. As someone editing the fields**, _I want the Type row gone from the fields card_, **so that** _the card holds the fields I edit most_. Where: this ticket.

## Acceptance Criteria

- AC-1: When a writer clicks the type glyph in the code crumb, on a ticket or an epic, the drawer shall open a menu listing Feature, Task, Bug and Epic, each with its glyph, with the current type checked. (US-1)
- AC-2: When the writer picks a type, the drawer shall save it, redraw the glyph in the new type's icon and color, and show the toast "DEV-0076 is now a task". (US-1)
- AC-3: If the save fails, the drawer shall show the error toast and keep the old glyph, as the Type chip does today. (US-1)
- AC-4: The glyph button shall have the accessible name "Type: Bug" (the current type), the tooltip "Type: Bug (T)", `aria-keyshortcuts="T"`, `aria-haspopup="menu"` and `aria-expanded`; the code crumb around it shall keep `aria-current="page"` and open no menu. (US-1, US-2)
- AC-5: When a writer presses `T` in the drawer, the drawer shall scroll the glyph into view and open the type menu, and the Keyboard shortcuts modal shall list "Change the type" (T) under "In the ticket drawer" for writers only. (US-2)
- AC-6: While the menu is closed and the glyph has focus, Up, Down, Home and End shall step the type, saving it once the keys have been still for 600 ms or focus leaves the crumbs; Alt+Down, Enter and Space shall open the menu; Escape shall close it with focus back on the glyph. (US-2)
- AC-7: Tab shall reach the Epic crumb, the Sprint crumb, the type glyph and the copy button in that order. (US-2)
- AC-8: Where the viewer has no write access, the glyph shall be a plain icon with the accessible name and tooltip "Type: Bug", no menu shall open, and `T` shall do nothing. (US-3)
- AC-9: The fields card shall have no Type row. (US-4)
- AC-10: When the type changes from the CLI or another browser, the glyph shall redraw on the next live update. (US-1)

## Design

### useTicketBreadcrumbs

`useTicketBreadcrumbs(ticket, writes, chips)` gains:

- `type`: `ComputedRef<{ label: string }>`, `label` being `Type: ${cap(t.type)}` (`cap` from `useFormat.js`, as `names.type` in `useTicketFields.js` builds it today).
- `menus.type`: `typeItems(t.type)` from `useFieldMenus.js`, for an epic too.
- `pick('type', key)`: `save.pick('type', key)`, whose `SAID.type` gives "DEV-0076 is now a task".
- `step(key)`: `save.step('type', key)`; `flushStep()`: `save.flushStep()`.
- `open('type')`: opens `chips.type`, as `open` does for the epic and sprint chips.

### TicketBreadcrumbs

The code crumb's `TypeGlyph` becomes, for a writer:

```
DropMenu (items menus.type, role menuitemradio, keep-open false, name "Type", @pick pick('type', $event), @step step)
  #trigger { open, toggle, keys }
    Button (ref typeTrigger, icon, size x-small, aria-label type.label, title "type.label (T)",
            aria-haspopup menu, aria-expanded open, aria-keyshortcuts T, @click toggle, @keydown keys)
      TypeGlyph (ticket-type ticket.type, size default)
  #type { item }
    TypeGlyph (ticket-type item.type)
```

and for a viewer `TypeGlyph (ticket-type ticket.type, size default, role img, aria-label type.label, title type.label)`. The `nav` flushes a stepped type on `focusout`, as `TicketMeta.vue`'s card does. `chips.type` is `ref(useFieldChip(typeTrigger))`, whose `open()` clicks the button and whose `element` is scrolled into view.

### Shortcut

`useShortcutTable.js`, drawer group, after Change the epic: `{ keys: ['T'], label: 'Change the type', key: 't', action: 'type', write: true }`. `useDrawerShortcuts.js`: `type: onTicket(() => crumbs.value?.open('type'))`.

### The fields card

`TicketMeta.vue` drops the Type `DescriptionItem` and the imports only it used; `useTicketFields.js` drops `menus.type`, `names.type`, `typeItems` and `cap`.

### Visible changes

Approved on 2026-11-10 in the mockup under this ticket's `progress/mockup/`:

- The glyph in the code crumb is a button: it shows the ghost hover and the focus ring, and opens the type menu.
- The Type row is gone from the fields card.

The glyph moves 2 px right (the button's padding). Any other visible difference is a regression.

## Verification Plan

### VP-1: The suite (covers AC-1, AC-4, AC-5, AC-8, AC-9)

- **Preconditions:** the web test suite runs.
- **Expectations:** `useTicketBreadcrumbs` gives the type's label and menu, saves a pick and a step as `type`, and opens the type chip; `TicketBreadcrumbs` draws the button with its name, tooltip and ARIA attributes for a writer and a plain named glyph for a viewer; `useShortcutTable` finds `T` in the drawer group for writers only; `useDrawerShortcuts` opens the type crumb on `T`; `TicketMeta` lists no Type term.
- **Verified when:** `npm run lint`, `npm run lint:rules`, `npx vitest run` and `npm run build` in `web/` pass, with a test for each expectation.

### VP-2: The type menu on the running board (covers AC-1 to AC-10)

- **Preconditions:** a scratch board served from this branch's build, with the bug DEV-0076 and the epic DEV-0017.
- **Expectations:** the glyph opens the menu by click, `T`, Alt+Down, Enter and Space; a pick saves, redraws the glyph and toasts; the arrows step and save once still; Escape returns focus to the glyph; Tab reaches the crumbs in order; the fields card has no Type row; a type set with `diskette edit DEV-0076 --type feature` redraws the glyph; a failed save keeps the old glyph; at 390 px the page does not scroll sideways and the menu stays in the window.
- **Verified when:** each expectation is observed on the running board at 1440 px and 390 px, and the user sees the look in both themes and the read-only glyph from a second device.

## Amendments

- **2026-11-19, the glyph's shift.** Measured on the running board: the x-small icon button has a 1 px border as well as its 2 px padding, so the glyph moves 3 px right (it is 8 px into the code crumb) and the code text about 6 px. The mockup's button (1 px border, 3 px padding) drew it 1 px further still. The Decisions and Visible changes above said 2 px.
- **2026-11-19, the type menu is its own component.** The user asked for the type menu to be extracted after review: the icon `Button` in a `DropMenu` moves from `TicketBreadcrumbs.vue` into `TicketTypeMenu.vue`, beside `TypeGlyph.vue`, which `TicketBreadcrumbs.vue` renders in the code crumb. The Vue guide's Componentize and single-responsibility rules make a control with its own state, ARIA and keys its own component. Nothing visible or behavioural changes.
