# Show the menu tick at the right end of the row

**Code:** DEV-0059 · **Date:** 2026-11-02 · **Ticket:** [DEV-0059-ticket-show-the-menu-tick-at-the-right-end-of-the-row.md](DEV-0059-ticket-show-the-menu-tick-at-the-right-end-of-the-row.md) · **Mockup:** `progress/mockup/index.html` in this ticket's folder, at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0059/progress/mockup/index.html` (the "After" view)

## Summary

In a checkbox or radio dropdown menu, the tick for the chosen row moves from the leading slot to a trailing column at the right end of the row. The leading slot keeps the row's glyph (avatar, type glyph, priority mark, status dot or icon) whether or not the row is chosen. Every row of a checkbox or radio menu has the trailing column, empty on unchosen rows, so labels line up. A menu whose rows have no glyph drops the leading slot. Action menus (`role="menuitem"`) are unchanged. The change is in one component, `DropMenu.vue`, plus a one-line addition to `useDropMenu.js`, and every menu on the board follows it because every menu is a `DropMenu`.

## Decisions

The user approved the mockup on 2026-11-02. These are the decisions recorded in the ticket and the mockup, followed by the choices this spec makes where the mockup and the real code differ.

From the ticket and the mockup review:

- The tick moves to a trailing `<span class="tick">` holding `IconCheck`, `aria-hidden`, drawn in `--accent`. `aria-checked` on the row stays the source of truth for screen readers.
- Leading glyph slot: 18 px wide, 24 px for avatar rows (with the 10 px row gap the avatar rows use today). Trailing tick column: 15 px wide, present on every row of a checkbox or radio menu.
- A menu whose rows have no glyph drops the leading slot.
- Action menus keep their layout: the leading icon slot, and no tick column.
- The mockup's "Board filters" menu with shortcut hints is a made-up example. No board menu has hints, so no hint is drawn or planned.
- Nothing is added to Settings, the shortcuts, the context menus or the CLI, MCP and API.

Choices made here, grounded in the code:

- Every menu goes through `DropMenu.vue`, so the rule is written once there. The callers are `FieldChip.vue` (the drawer's Type, Priority, Column and Assignee menus), `TicketMeta.vue` (the sprint and parent menu opened from Add, and the Add menu itself, an action menu), `NewTicketModal.vue`, `FilterPopover.vue`, `SortControl.vue`, `TicketLinks.vue` (the link kinds) and `TicketMenu.vue` (the ⋯ actions, an action menu). No caller changes.
- The styles go in `DropMenu.vue`'s scoped style. `web/src/styles/imago-components.css` is a verbatim Gesso copy (`.mi`, `.check`, `.lbl` at lines 304 to 309), and nothing in the mockup needs a Gesso change: the new widths override `.mi .check` with a more specific selector, and the tick column is a new class.
- The lead slot keeps Gesso's `check` class on its span. The class name now describes the slot loosely, but it keeps the action menus' existing `.dk-actions .check:empty` rule and Gesso's accent color on action icons exactly as they are, which is what "unchanged" requires. Renaming it would restyle the action menus.
- The 18 px width applies to choice menus only, through `.dk-menu:not(.dk-actions) .mi .check`, so an action menu's 15 px icon slot is unchanged.
- The `.dk-lead` row class and its two rules are removed (criterion 5), because they existed to swap the avatar for the tick. The avatar row still needs a 24 px slot and a 10 px gap, so the row class becomes `dk-avatar-row` with those two rules and nothing else.
- "No row has a glyph" is decided per menu from its items (a `handle`, `nobody`, `type`, `prio`, `dot` or `icon` on any item), in a new `hasGlyph` computed returned by `useDropMenu`. The component script cannot hold it, because `local/no-littering` refuses an arrow function nested inside a `computed` argument. A menu that mixes glyph and glyphless rows (a sprint menu with a "No sprint" row) keeps the slot on every row and leaves it empty on the glyphless ones, so labels stay aligned.
- Sequencing: DEV-0058 is implemented first. After it, `DropMenu.vue` has no `.prio.highest` or `.prio.lowest` overrides, `PriorityMark.vue` draws a Lucide icon per level, and the priorities are Critical, High, Medium, Low and Trivial. This spec and its plan are written against that state.

## Design

### Row markup

A row of a checkbox or radio menu is, in order: the leading slot (`<span class="check">`, present when the menu has a glyph on any row), `<span class="lbl">`, and `<span class="tick" aria-hidden="true">`, which holds `IconCheck` only when the row is chosen. A row of an action menu is the leading slot (always present, hidden by the existing `.check:empty` rule when it is empty) and the label, with no tick.

The leading slot holds only the glyph. The `IconCheck` branch leaves the slot's `v-if` chain, so the first branch is the avatar.

```html
<button
  v-for="(it, i) in items"
  :key="it.key"
  :class="['mi', { 'dk-avatar-row': it.handle || it.nobody, 'dk-danger': it.danger }]"
  type="button"
  :role="it.role || role"
  :aria-checked="(it.role || role) === 'menuitem' ? undefined : it.checked"
  tabindex="-1"
  @click="pick(i)"
>
  <span v-if="role === 'menuitem' || hasGlyph" class="check">
    <Avatar v-if="it.handle" :handle="it.handle" />
    <Avatar v-else-if="it.nobody" nobody title="Unassigned" />
    <TypeGlyph v-else-if="it.type" :type="it.type" />
    <PriorityMark v-else-if="it.prio" :level="it.prio" />
    <span v-else-if="it.dot" class="status-dot" :style="{ '--dot': it.dot }" aria-hidden="true"></span>
    <component :is="it.icon" v-else-if="it.icon" />
    <slot v-else name="lead" :item="it" />
  </span>
  <span class="lbl">{{ it.label }}</span>
  <span v-if="(it.role || role) !== 'menuitem'" class="tick" aria-hidden="true">
    <IconCheck v-if="it.checked" />
  </span>
</button>
```

### Styles

In `DropMenu.vue`'s scoped style, the `.dk-lead` rules are replaced and the tick column is added. The widths are the mockup's.

```css
.dk-menu:not(.dk-actions) .mi .check {
  width: 18px;
}
.dk-menu .mi.dk-avatar-row {
  gap: 10px;
}
.dk-menu .mi.dk-avatar-row .check {
  width: 24px;
  height: 24px;
}
.dk-menu .mi .tick {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: var(--accent);
}
```

The `.lbl` rule in Gesso is `flex: 1`, so the label takes the free width and the tick column ends the row. The menu grows by the tick column and one row gap (15 px plus 8 px) at most, and the panel's existing placement keeps it inside the window at 1440 px and at 390 px.

### What each menu looks like

| Menu | Caller | Leading slot | Trailing column |
| --- | --- | --- | --- |
| Assignee (drawer, New ticket) | `FieldChip.vue`, `NewTicketModal.vue` | avatar, 24 px, "Unassigned" shows the placeholder avatar | tick on the chosen row |
| Type | same | type glyph | tick |
| Priority | same | priority icon | tick |
| Column and lane | same | status dot | tick |
| Sprint and parent (Add) | `TicketMeta.vue` late menu, `NewTicketModal.vue` | none, the slot is dropped | tick (the late menu opens with nothing chosen, so every cell is empty) |
| Board filters | `FilterPopover.vue` | avatar on Assignee, none on the others (priority filter: whatever DEV-0058 gives its options) | tick |
| Sort | `SortControl.vue` | none | tick |
| Add link kinds | `TicketLinks.vue` | none | tick |
| ⋯ actions, Add field | `TicketMenu.vue`, `TicketMeta.vue` | icon, unchanged | none, unchanged |

### Unchanged

Keyboard handling (`useDropMenu`'s `keydown`, `triggerKeydown`, the first focus on the checked row), the radio menu's stepping from its closed trigger, the position logic and the panel classes do not change. `rows()` in `useDropMenu` finds rows by `.mi`, so the new spans do not affect it.

## Acceptance Criteria

1. **Given** a menu row with a leading glyph is chosen, **then** the glyph stays in the leading slot and a tick shows at the right end of the row, after the label.
2. **Given** a row is not chosen, **then** its right end is empty, and the labels of chosen and unchosen rows line up.
3. **Given** a menu whose rows have no glyph (the sort menu, the link kinds), **then** the empty leading slot is dropped and the tick shows at the right end as in criterion 1.
4. Action menus (`role="menuitem"`, no choice) are unchanged.
5. The avatar override in `DropMenu.vue` that swapped the avatar for the tick (`.dk-lead`) is removed, since the avatar no longer gives way.
6. Every checkbox and radio menu on the board follows the rule: the drawer's field menus, the New ticket modal, the board filters, the sort menu and the Add link kinds.

## Verification Plan

### VP-1: The glyph stays and the tick moves to the right end (covers AC 1, 2)

- **Preconditions:** Vitest for `DropMenu`; `diskette serve` on this repo; DEV-0010 (a feature, priority High) open in the ticket drawer, with DEV-0058 merged.
- **Expectations:** in the Assignee, Type, Priority and Column menus, the chosen row keeps its avatar, glyph, priority icon or dot in the leading slot and shows a tick in a column after the label. Unchosen rows show nothing in that column, and every row's label starts at the same left edge.
- **Verified when:** the unit tests pass, and in a headless browser the chosen row's lead slot is non-empty, its `.tick` holds an SVG and is to the right of its `.lbl`, the other rows' `.tick` are empty, and the `.lbl` left offsets of all rows in the menu are equal.

### VP-2: A menu without glyphs drops the leading slot (covers AC 3)

- **Preconditions:** Vitest for `DropMenu`; `diskette serve` on this repo; the board open with Sort available.
- **Expectations:** the Sort menu and the Add link kinds have no leading slot, and the tick shows at the right end of the chosen row. The labels start at the row's left padding.
- **Verified when:** the unit tests pass, and in a headless browser the Sort menu's rows have no `.check` element and the chosen row's `.tick` holds an SVG.

### VP-3: Action menus are unchanged (covers AC 4)

- **Preconditions:** Vitest for `DropMenu`; `diskette serve` on this repo; DEV-0010 open.
- **Expectations:** the ⋯ menu (Copy link, Copy file path, Archive, Delete permanently) and the Add menu have the leading icon slot at its previous width, no tick column, no `aria-checked`.
- **Verified when:** the unit tests pass, and in a headless browser the ⋯ menu rows' lead slot is 15 px wide and they hold no `.tick`.

### VP-4: The avatar override is gone and the avatar stays (covers AC 5, 1)

- **Preconditions:** the source tree after the change; the Assignee menu open for DEV-0010 with the team's `lioneil` chosen.
- **Expectations:** `DropMenu.vue` holds no `dk-lead` and no avatar-for-tick rule. The chosen assignee row shows the avatar in a 24 px slot and the tick at the right end.
- **Verified when:** `grep -rn "dk-lead" web/src` prints nothing, and the headless run shows the chosen row's `.avatar` inside a 24 px `.check`.

### VP-5: Every menu on the board follows the rule, in both themes and at both widths (covers AC 6, 2)

- **Preconditions:** `diskette serve` on this repo; the board at 1440 px and at 390 px, in the light and the dark theme; a board with `can_write` true, and the same board with `can_write` false.
- **Expectations:** the drawer's Type, Priority, Column and Assignee menus, the New ticket modal's menus, the board's filter menus, the Sort menu and the Add link kinds all show the leading glyph where the rows have one and the tick at the right end. The tick passes 3:1 against the panel and the hover row in both themes. No menu causes sideways page scroll and each stays inside the window. A viewer without write access sees the filter and Sort menus in the new layout and no field menus.
- **Verified when:** the headless run finds, in each of those menus, exactly one `.tick` holding an SVG per chosen row, no horizontal overflow of the page at 390 px, and the panel's bounding box inside the viewport, and the human walkthrough confirms the look in both themes.
