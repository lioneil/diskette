---
title: Modal body overflows a phone dialog by 4 px
type: bug
priority: Low
reporter: lioneil
labels: [web]
created: 2026-12-15T21:24:25+08:00
updated: 2026-12-15T21:24:34+08:00
links: {relates: [DEV-0233]}
rank: 222208
---

### Steps to Reproduce

1. Open the board at a 390 by 844 viewport.
2. Open the Keyboard shortcuts modal with `?`, or the About modal from the user menu.
3. In the browser's console, compare the dialog's content box with its scroll width:

   ```
   const c = document.querySelector('.modal-content')
   console.log(c.scrollWidth, c.clientWidth)
   ```

### Expected Result

The modal's body fits its dialog: `scrollWidth` equals `clientWidth`.

### Actual Result

`392 388`: the body is 4 px wider than the dialog. `ModalBody` spans from -3 to 393 px in the 390 px window, from its `margin: 0 -22px` against the phone layout's padding. The dialog clips the extra width, and the page does not scroll sideways, so a few pixels of a full-width row are cut at the edges.

### Environment

The web board at phone width, in every theme. Seen on 2026-12-15 in headless Chrome during the review of the user menu.

### Severity / Impact

Low: nothing is lost today, but a row that fills the body's width loses 2 px on each side.

### Additional Information

Every modal shares the shell (`Modal.vue`, `ModalBody.vue`), so the fix is in the shell and covers them all.
