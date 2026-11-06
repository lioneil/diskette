---
title: Tab does nothing inside a dialog opened over an open ticket
type: bug
priority: Medium
reporter: lioneil
labels: [Quality of Life]
created: 2026-10-29T12:40:00+08:00
updated: 2026-10-31T03:13:57+08:00
points: 2
sprint: SPRINT-0001
resolved: 2026-10-31T03:13:57+08:00
rank: 114688
---

With a ticket open in the drawer, a dialog opened on top of it (Settings, the shortcuts list or the command palette) probably cannot be moved through with Tab: the drawer's focus trap catches the key first. Found by reading the code during a review; not yet reproduced in a browser.

### Steps to Reproduce

1. Run `diskette serve` and open [http://127.0.0.1:7700/board/DEV-0027](http://127.0.0.1:7700/board/DEV-0027) so the ticket drawer is open.
2. Press Ctrl+, to open Settings over the drawer.
3. Press Tab several times.

### Expected Result

Focus moves through Settings' controls (the close button, the three theme buttons) and wraps inside the dialog.

### Actual Result

Expected from the code: Tab does nothing, or focus stops moving, between the dialog's controls. To confirm in a browser.

### Environment

Web board on `main` at `c923e95` and on the refactor branch, any desktop browser.

### Severity / Impact

Keyboard users who open a dialog while reading a ticket cannot reach the dialog's controls with Tab; Escape still closes it. Workaround: close the ticket first.

### Additional Information

- Error: none.
- Where: the drawer's always-on trap, `useFocusTrap(panel, () => true)` in the ticket panel (`web/src/components/ticket/ItemDetail.vue` on the refactor branch), and the dialog's trap in `web/src/components/controls/Modal.vue`.
- Logs / screenshots: none yet.
- Suspected cause: both traps listen to `keydown` in the capture phase on `document`, and the drawer's registers first. It sees focus outside its own panel, calls `preventDefault`, and tries to focus an element inside the drawer, which is inert while the dialog is open, so focus goes nowhere. Making the drawer's trap active only while no dialog is open (`useOverlay().isAnyOpen` is false) should fix it.
- Resolution: the suspected cause was right, and `004e5c5` (PR #15) already fixed it before this ticket was picked up. The drawer's trap is now `useFocusTrap(panel, () => !isAnyOpen.value)` in `web/src/components/ticket/ItemDetail.vue`, and all six dialogs (Settings, shortcuts, command palette, new ticket, add document, confirm) open through `useOverlay`, so the drawer's trap is off while any of them is open. `web/tests/useFocusTrap.test.js` sets up both traps in mount order with a dialog open and checks that Tab between the dialog's controls is left to the browser and that Tab and Shift+Tab wrap inside the dialog. With the drawer's trap always on, the first check fails.
- Found in review: the focus ring of a document row in the drawer (Spec, Plan) hugged the row's contents with square corners. The row's `summary` in `web/src/components/document/DocSection.vue` now has 10px of side padding, taken back by a negative margin, and the `--radius-sm` corners.
