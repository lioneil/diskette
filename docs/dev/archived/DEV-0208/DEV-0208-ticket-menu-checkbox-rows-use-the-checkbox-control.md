---
title: Menu checkbox rows use the Checkbox control
type: task
priority: Medium
reporter: lioneil
labels: [web, components]
points: 2
created: 2026-12-05T21:29:43+09:00
updated: 2026-12-05T21:30:15+09:00
links: {duplicates: [DEV-0174]}
resolved: 2026-12-05T21:30:15+09:00
rank: 190464
---

### Goal

Every checkbox row in a menu draws its state with the `Checkbox` control (`web/src/components/controls/Checkbox.vue`), the native checkbox DEV-0174 adds, in place of the check mark `DropMenuRow` draws at the end of the row (`IconCheck` in the `drop-menu-row-tick` column).

### Context

DEV-0174 adds `Checkbox`, a native `input type="checkbox"` in the accent color with an `indeterminate` prop, and draws it at the start of each row of the searchable filter menus (`FilterPopover`), with Select all. The user approved that look on 2026-12-05 and asked for every other checkbox that still draws a check mark to use the new control. An audit on 2026-12-05 found three such places, all `menuitemcheckbox` rows of a `DropMenu`:

- The phone Filter and sort menu's filter submenus: `useFilterSortMenu.js`, the `submenu` rows built with `role: 'menuitemcheckbox'`, drawn by `FilterSortMenu.vue`, on the Planning and Tickets pages at 760 px and narrower.
- Planning's Sort menu, its "Done last" row: `sortItems` in `usePlanningView.js`, drawn by `SortControl.vue`.
- The Tickets page's phone menu, its "Show archived" row: `extraItems` in `useTicketsView.js`, drawn by `FilterSortMenu.vue`.

Radio rows (`menuitemradio`, such as the Sort fields, the drawer's Assignee and Type menus, `SelectField`) keep the check mark. The body editor's task lists are drawn by tiptap's `TaskItem` with native checkboxes already, and stay as they are.

### Done when

- `DropMenuRow` draws `Checkbox` at the start of every `menuitemcheckbox` row, with `aria-hidden`, `inert` and no pointer events, so the row stays the one control and keeps `aria-checked`; a checkbox row draws no check mark.
- The three places above show the checkbox, checked and unchecked, in both themes and at 390 px.
- No `menuitemcheckbox` row in `web/src` draws `IconCheck`, and the `drop-menu-row-tick` column is drawn for radio rows only.
- The unit tests of `DropMenuRow`, `FilterSortMenu`, `SortControl` and the two views cover the checkbox row, and `npm test` and the lint pass in `web/`.

### Out of Scope

- Radio rows, which keep the check mark.
- The body editor's task list checkboxes.
- Form checkboxes outside menus: none exist today; `Switch` keeps its switch look.

### Additional information

- Source: the user's request on 2026-12-05: "file a ticket to bring all others that still uses the icon checkbox to use the new controls/Checkbox.vue".
- Related: blocked by DEV-0174, which adds `Checkbox`.
