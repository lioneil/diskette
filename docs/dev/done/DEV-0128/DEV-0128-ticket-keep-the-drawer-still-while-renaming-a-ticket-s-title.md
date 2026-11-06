---
title: Keep the drawer still while renaming a ticket's title
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 2
sprint: SPRINT-0003
created: 2026-11-06T02:01:11+08:00
updated: 2026-11-06T03:50:14+08:00
resolved: 2026-11-06T03:50:14+08:00
rank: 16384
---

Renaming a ticket's title in the drawer moves the drawer's content twice: once when the title turns into a field, and again when the rename shows an error. Found by the browser drive for DEV-0125 and reported by the user on 2026-11-06.

### Steps to Reproduce

1. Run `diskette serve` in a project and open a ticket's drawer.
2. Click the title to rename it.
3. Clear the title and press Enter.

### Expected Result

- Must: the error appears without moving anything below the title; the chips, details and body stay where they are.
- Should: entering rename keeps the title text where it was, so the text does not shift when the field appears.

### Actual Result

- Entering rename: the title block grows by 10px at 1440px (40px to 50px) and 6px at 390px (33.75px to 40px), the title text moves down and right, and everything below moves down with it.
- The error: the message line appears under the field (4px gap and a 16px line) and pushes everything below down again.

### Environment

Diskette web board on main at `787e896`, Chrome and headless Chromium.

### Severity / Impact

Cosmetic, but the drawer jumps under the pointer on every rename, and twice when the title is refused.

### Additional Information

- Where: `web/src/components/ticket/TicketTitle.vue`: the `TextField` with `class="ticket-title-field"`, `size="inherit"` and `hide-details="auto"`, and the `.dk-title-btn` button it replaces.
- Suspected cause of the first jump: `.dk-title-btn` puts the text 5px from the top and 9px from the left (4px 8px padding plus a 1px border), while `TextField` with `size="inherit"` puts it 10px from the top and 12px from the left (`.text-field-size-inherit .text-field-input` `padding-block: 9px` and `.text-field-input` `padding: 0 11px`, plus the `ControlField` border). Both use `margin: -4px -8px`.
- Cause of the second jump: `hide-details="auto"` renders the message line only while the error shows.
- Fix options for the error: show the error over the content below the field (anchored under the field, out of the flow), or keep room for it only while renaming. Decide with a mockup before building.
