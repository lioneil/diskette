---
title: Show the whole link kind and size Cancel to the field in the Add a link row
type: bug
priority: Medium
reporter: lioneil
labels: [web]
points: 1
created: 2026-11-06T01:56:38+08:00
updated: 2026-11-06T01:56:46+08:00
rank: 77824
---

In a ticket's Add a link row, the link kind dropdown's arrow covers the end of its label ("Blocks"), and the Cancel button is shorter than the dropdown and the search field beside it. Reported by the user on 2026-11-06.

### Steps to Reproduce

1. Run `diskette serve` in a project and open a ticket's drawer.
2. In Links, press Add to open the Add a link row.
3. Look at the kind dropdown (Blocks) and the Cancel button at the end of the row.

### Expected Result

The kind dropdown shows its whole label with the arrow clear of the text, and the dropdown, the search field and Cancel are the same height.

### Actual Result

The arrow sits over the last letters of "Blocks". Cancel is an x-small button, visibly shorter than the 34px search field and the dropdown.

### Environment

Diskette web board on main, after the field layout fix on branch `bugfix/DEV-0125-field-side-button-and-messages`, Chrome.

### Severity / Impact

Cosmetic. The link kind is harder to read, and the row looks unfinished.

### Additional Information

- Where: `web/src/components/ticket/TicketLinks.vue`, the `.dk-link-panel` row: the DropMenu trigger `Button` with `class="select dk-kind"`, the `TextField` with `hide-details`, and `<Button size="x-small" @click="cancel">Cancel</Button>`.
- Suspected cause: `.dk-link-panel .dk-kind` sets `padding: 5px 8px`, which overrides the right padding (`padding-right: 32px`) that `.select` in `web/src/styles/imago-components.css` keeps for its background arrow at `right 10px center`. Cancel uses `size="x-small"`.
- Expected fix: keep the select's room for the arrow and give the trigger the field's height, or reuse the existing select control in `web/src/components/controls/` if one fits; make Cancel as tall as the field. Check the 390px layout, where the dropdown spans the full row.
