# Read a ticket's documents in a drawer stacked beside it

**Code:** DEV-0049 · **Date:** 2026-11-01 · **Ticket:** [DEV-0049-ticket-read-a-ticket-s-documents-beside-it-in-the-reading-margin.md](DEV-0049-ticket-read-a-ticket-s-documents-beside-it-in-the-reading-margin.md) · **Mockup:** `progress/mockup/index.html`

## Summary

A ticket's Spec, Plan or any other document opens in a document drawer between the ticket drawer and the reading margin, and the accordion in the Documents section is retired. Each document row becomes one toggle button. On a wide screen the document drawer opens with one animation at a reading width of about 70 characters while the ticket drawer slides left; in a window too narrow for both drawers, and on a phone, it covers the ticket drawer with a back button. The open document is named in the address (`?doc=<path>`), reloads in place on a live update, and has its own outline rail. The keys in the ticket drawer, the "Read the spec" header button and the copy items in the ⋯ menu are DEV-0050, which builds on this work.

## Decisions

The user approved the design against the mockup on 2026-11-01. These are the decisions recorded in the ticket, followed by the choices this spec makes where the mockup and the real code differ.

From the ticket and the mockup review:

- The reading margin (`diskette.drawer.margin`) keeps its width and position. When the window runs short of room, the margin gives way first, then the document drawer narrows to its minimum of 420 px, then the ticket drawer to its minimum of 360 px. A drag on one handle never squeezes the neighbouring panel. The margin returns to its saved width when the document drawer closes.
- The document drawer opens at 680 px and is saved under its own key, `diskette.drawer.document`. Its left edge is a resize handle with the same arrow, Shift+arrow, Home, End and double click steps as the ticket drawer's.
- While the document drawer is open beside the ticket, the margin's handle moves to the document drawer's right edge.
- Below 940 px (the 160 px board gap plus both minimums) and on a phone, an open document covers the ticket drawer: same place and width, no resize handles, the ticket under it inert, and a back button at the start of its header in place of the close button. Cover and phone open with a reveal from the right edge in 280 ms and close in 180 ms. On a phone the document sheet keeps the ticket sheet's geometry.
- The outline rail reuses `OutlineRail.vue` and `useOutline.js`, whose label lookup reads `[data-kind]` in place of `.accordion[data-kind]`. It shows from three headings and hides on a phone.
- The selected row is accent-soft with an accent icon and kind, and rows have no dividers.
- After a document is added, focus goes to its new row and the document does not open.
- The empty Documents state reads "No spec yet.", and the Spec row leads the list.
- No context menu entry: the rows cover opening a document, and DEV-0050 adds a header button and keys for it.
- Reduced motion places the drawers at once, with no animation.

Choices made here, grounded in the code:

- The document drawer is rendered inside the ticket drawer's element, positioned to its right. The ticket drawer is the board's modal dialog (`role="dialog"`, `aria-modal`, `useFocusTrap`), so the document region is inside the dialog for screen readers, Tab and Escape without a second trap. The three widths are registered custom properties on the ticket drawer, so one transition moves both drawers in lockstep.
- The address is the open-document state. Open, close and toggle replace the `doc` query (`router.replace`, no history entry), keeping the board's filter keys. `useTicketRoute.open` already keeps only the filter keys, so opening another ticket drops `doc`.
- A document that opens or closes on the ticket already on screen animates. One that arrives with its ticket (a reload, a shared link, opening another ticket) takes its place at once; this includes the close when another ticket opens.
- The ticket drawer keeps its current limits (360 px minimum, no fixed maximum). The mockup's 960 px cap on the ticket drawer is left out.
- Announcements in the polite live region: "Reading the spec" on an open or a swap, "Closed the spec" on a close, and "Closed the spec: its file was removed" when a live update removes the open file.

## Design

### Widths: one stack of three panels

`useDrawerStack` replaces `useDrawerSize` and `useResizablePanel`. It keeps three wanted widths (ticket 480, document 680, margin 0 by default) read from `diskette.drawer.width`, `diskette.drawer.document` and `diskette.drawer.margin`, follows `window.innerWidth`, and computes one layout from the window, the wanted widths and whether a document is open:

- room = window width minus the 160 px gap.
- fitsBoth = window wider than 760 px and room at least 360 + 420.
- beside = a document is open and fitsBoth; cover = a document is open and not fitsBoth.
- ticket = wanted ticket clamped to 360 and room minus 420 when beside, else room.
- document = wanted document clamped to 420 and room minus ticket when beside, else 0.
- margin = wanted margin clamped to 0 and room minus ticket minus document.
- Each panel's maximum for a drag or a key is the room the other two leave, so no drag squeezes a neighbour.

At 1440 px with a saved margin of 200 px: closed gives 480, 0, 200; open gives 480, 680, 120. At 1100 px open: 480, 460, 0. At 960 px open: 380, 420, 0. At 939 px open: cover, 480, 0, and the margin up to 299.

The stack returns three panels with the same handle API the ticket drawer uses today (`width`, `max`, `min`, `initial`, `dragging`, `onDown`, `onMove`, `onUp`, `onResizeKey`, `setWidth`), the `beside` and `cover` flags, `animate`, `moving`, `finalWidth` (the last open document width, for the closing drawer), and a `style` object with `--dk-drawer-w`, `--dk-document-w` and `--dk-drawer-margin`, plus `--dk-stack-duration` and `--dk-stack-easing` while the widths glide. The three widths are registered with `@property` in `app.css`, so `.dk-drawer.dk-stack-moving` transitions them: 280 ms ease-out on open, 180 ms ease on close, only beside the ticket, and never with reduced motion.

### Components

- `DrawerPanel.vue` (`components/shells/`): a Gesso dock panel with a resize handle on its left edge and, when given the margin, one on its right edge. The ticket drawer and the document drawer both render through it.
- `ItemDetail.vue`: the ticket drawer renders as a `DrawerPanel` (`tag="aside"`), placed at `right: margin + document` with the ticket width, and its margin fill drawn right of the document drawer. Its own content is wrapped in an element that turns inert in cover mode. The document drawer is a child.
- `DocumentDrawer.vue` (`components/document/`): a `DrawerPanel` with `tag="section"`, `role="region"` and `aria-labelledby` its heading. Its header holds the back button (cover only), the kind icon, a heading with the kind and file name (`tabindex="-1"`), Copy file path, Open file (`/files/<path>` in a new tab) and Close (beside only). Below: `OutlineRail` over its scrolling body, and the rendered `Markdown` in an `article.dk-reading` with `data-kind`, at a measure of 66ch and the board's 15 px body size. Loading shows `SkeletonLines`, a failed load shows the warning note with the error's message and hint, and an empty file shows "This file is empty.".
- `DocSection.vue`: one row. A toggle button (kind icon, kind, file name) with `aria-pressed`, the name "Read the <kind>, <file name>" and `data-doc-path`, then the copy path button.
- `useDocumentDrawer`: the open document from the address; `open`, `close({ returnFocus })`, `toggle`, `isOpen` and `focusRow` for any caller. Given the ticket and its documents (by `useTicketPanel`), it also returns the open document, whether the last change came from the reader, announces changes, and closes the drawer when the file is removed.
- `useDocumentLabel`: the kind as a title, file name, icon, file address and copy path for a document, shared by the row and the drawer header.
- `useDocumentFile`: rewritten for the drawer. It loads the file when the document changes (scrolling to the top), reloads it in place when `useLiveUpdates().refreshed` rises (keeping the scroll position, and the text if the reload fails), drops answers that a newer load overtook, and focuses the heading when the reader opened the drawer.

### Motion

The ticket drawer wraps `DocumentDrawer` in a `Transition` with `enter-active-class="dk-document-opening"`, `leave-active-class="dk-document-closing"`, `:duration="{ enter: 280, leave: 180 }"` and `:css` bound to the stack's `animate`. A leaving element is no longer patched, so the classes it was rendered with (`cover` or not) and its `--dk-document-final` width stay with it while it closes.

- Beside: the widths glide. While opening or closing, the drawer clips its content, which is laid out at `--dk-document-final` against its right edge so nothing reflows, and its handles are hidden. The header fades in once the drawer is in place, then the body 70 ms later (200 ms each); closing fades the content out in 80 ms.
- Cover and phone: no width changes. The drawer is revealed from the right edge (`clip-path`, 280 ms ease-out) and hidden back (180 ms ease). The content fades the same way.
- Swap: the drawer stays mounted; the body's content, keyed by path, crossfades in 90 ms.
- Reduced motion: `animate` is false, so the `Transition` runs without CSS and the widths do not glide.

### Address and live updates

`?doc=<path>` names the open document, the link the accordion and `useMarkdown` already produce. A doc that is not among the shown ticket's documents shows nothing. A live event for the open ticket raises `refreshed`: `useTicketPanel` reloads the ticket and `useDocumentFile` reloads the file. If the reloaded ticket no longer lists the open document, the drawer closes and the live region says so.

### Focus and Escape

A row click (or Enter or Space on a row) that opens a document moves focus to the drawer's heading; a swap leaves focus where it is. Escape is handled once, in `useTicketPanel`: with a document open it closes the document and focuses its row, else it closes the ticket. The close and back buttons do the same. `useFocusTrap` skips controls inside an inert element, so Tab stays in the covering document. After a document is added, `useAddDocument` closes the modal without restoring focus and focuses the new row.

## Acceptance Criteria

1. Each document row in the Documents section is one button: its kind icon, kind and file name, with the copy button kept at its end. The accordion, its chevron and the inline rendering of documents are gone.
2. When the user clicks a document row on a wide screen, then a document drawer opens with one animation between the ticket drawer and the reading margin, and the ticket drawer slides left to make room. The document drawer holds a header with the kind, file name, copy path, open file and close buttons, and the rendered document below it, scrolling on its own.
3. The document drawer opens at a comfortable reading width (about 70 characters of body text). Its left edge is a resize handle, like the ticket drawer's, and its width is remembered under its own key. The reading margin keeps its width and position.
4. When the window runs short of room for the ticket drawer, the document drawer, the margin and the board's gap, the margin gives way first, then the document drawer narrows to its minimum (about 420 px). Dragging one handle never squeezes the other panel. The margin returns to its saved width when the document drawer closes.
5. When the user closes the document drawer (its close button, Escape inside it, or the open row again), then it animates closed, the ticket drawer slides back, and focus returns to the row.
6. Given a document is open, when the user clicks another document's row, then the document drawer shows that document without animating again, and the open document's row shows as selected.
7. Given a window too narrow for both drawers at their minimums, or a phone, when the user opens a document, then the document drawer covers the ticket drawer (on a phone, a full sheet over the ticket's sheet) with a back button that returns to the ticket and puts focus on the row.
8. The open document is named in the address (`?doc=<path>`, the link the accordion used, so existing links open the drawer), and a reload or a shared link opens it again. Opening another ticket closes the document drawer.
9. With reduced motion, the drawers change place at once, with no animation.
10. The document drawer carries its own jump-to-section outline (`OutlineRail`, as the ticket body has) at the left of its scrolling body, built from the open document's headings, tracking the section in view, and rebuilt when another document opens. It works beside the ticket drawer's own outline.

## Verification Plan

### VP-1: The stack's widths (AC3, AC4)

- **Preconditions:** Vitest for `useDrawerStack`; `diskette serve` on this repo with a saved margin of 200 px.
- **Expectations:** the widths, give-way order, cover threshold, drag limits, saved keys and the glide rules in the Design section. With no document open, the ticket drawer and the margin behave as before this change. In the browser at 1440, 1100 and 960 px, the panels take those widths, and the margin returns to 200 px after the document closes.
- **Verified when:** the unit tests pass and the measured panel widths match at each window width.

### VP-2: Rows and the document drawer beside the ticket (AC1, AC2, AC3, AC5, AC6)

- **Preconditions:** `diskette serve` on this repo at 1440 px; DEV-0033 (spec and plan) and DEV-0010 (spec and plan).
- **Expectations:** rows are one toggle each with a copy button and no accordion. A click opens the drawer at 680 px beside the ticket, the ticket slides left, the margin keeps its place, the header shows kind, file name, copy, open file and close, and the body scrolls alone with about 70 characters a line. Another row swaps without the open animation and is selected. Close, Escape and the open row close it with the ticket sliding back and focus on the row. The document handle resizes and is remembered after a reload.
- **Verified when:** the plan's Manual walkthroughs for the document drawer phase pass.

### VP-3: Address, reload, another ticket and live updates (AC8, live updates checklist)

- **Preconditions:** Vitest for `useDocumentDrawer` and `useDocumentFile`; `diskette serve` on this repo and on a scratch project with ABC-0001 holding a spec, a plan and a design.
- **Expectations:** opening writes `?doc=<path>` and keeps the filter keys; a reload and a pasted link open the drawer at once; a Markdown link to a document opens it; opening another ticket closes it. Editing the open file from a terminal reloads it in place with the scroll kept; removing it closes the drawer and the live region says "Closed the design: its file was removed".
- **Verified when:** the unit tests pass and the Manual steps for these cases pass.

### VP-4: The document outline (AC10)

- **Preconditions:** `diskette serve` on this repo at 1440 px; DEV-0033's spec (17 headings) open.
- **Expectations:** a rail at the left of the document body, grouped as "Spec" with the file name, marking the heading in view as the body scrolls; picking a heading scrolls to it; opening the plan rebuilds it; the ticket drawer's own outline still lists only the ticket and comments. Hidden at 390 px; absent for a document with fewer than three headings.
- **Verified when:** the Manual steps pass.

### VP-5: Cover and phone (AC7)

- **Preconditions:** Vitest for `useFocusTrap`; `diskette serve` on this repo at 900 px and at 390 px.
- **Expectations:** at 900 px the document covers the ticket drawer in its place and width, with a back button and no close button or handles; Tab stays in the document; the back button and Escape return to the ticket with focus on the row. At 390 px the document is a full sheet in the ticket sheet's geometry with a back button. Both open with the reveal from the right edge.
- **Verified when:** the unit tests and the Manual steps pass.

### VP-6: Motion and reduced motion (AC2, AC5, AC9)

- **Preconditions:** `diskette serve` on this repo; headless Chrome with `reducedMotion` set to `no-preference`, then `reduce`.
- **Expectations:** with motion, opening beside glides the widths for 280 ms and closing for 180 ms, a swap only crossfades, and a reload with `?doc=` shows the drawer without a glide. With reduced motion, opening and closing change the widths in one frame and the cover reveal does not run.
- **Verified when:** sampled widths mid-transition differ from the end widths with motion, and equal them with reduced motion.

### VP-7: Accessibility, states and layout (accessibility, states, responsive checklists)

- **Preconditions:** `diskette serve` on this repo and the scratch project; both themes; 1440 px and 390 px.
- **Expectations:** rows expose `aria-pressed` and their name; the drawer is a region named by its heading; open and close are announced; focus rings show on rows, buttons, the heading and handles. Loading shows skeleton lines, a failed file the warning note, an empty file "This file is empty.". DEV-0022 shows "No spec yet."; adding a document focuses its new row without opening it. No sideways scroll at 390 px. Text and the selected row read clearly in both themes.
- **Verified when:** the Manual steps pass and the console has no errors.
