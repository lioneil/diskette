# Inline the drawer's Links and Documents add buttons in their headings

**Code:** DEV-0048 · **Date:** 2026-11-01 · **Ticket:** [DEV-0048-ticket-inline-the-drawer-s-links-and-documents-add-buttons-in-their.md](DEV-0048-ticket-inline-the-drawer-s-links-and-documents-add-buttons-in-their.md) · **Mockup:** `progress/mockup/index.html`

## Summary

The ticket drawer's Links and Documents headings each gain a small `+ Add` button right after the count, and the full-width "Add link" and "Add document" rows under the sections go away. The empty-state lines are set in italics.

## Decisions

The user approved the mockup on 2026-11-01.

- The button is the ghost `Button` at size `xs` with `IconPlus` and the text "Add", placed in the `h5` right after the `<em>` count. Its accessible name says what it adds: "Add link" or "Add document".
- The heading lays out from the left: the count sits 6 px after the title (as today) and the button 8 px after the count. This replaces the count's `margin-right: auto`, which pushed anything after it to the right edge.
- At 760 px and under, the button keeps a 28 px minimum height for touch.
- Both empty states ("No links yet.", "No documents yet.") are italic, in `SectionEmpty`.
- Amended on 2026-11-01 after review: the Add document modal opens with focus in its New document type field, which takes the autofocus from the document type list.

## Design

### Links

`useAddLink` keeps the add-link panel's `open` state inside `TicketLinks`, so the Links heading moves into `TicketLinks`: its template becomes two root nodes, the `h5` and the existing `div.dk-links`. The `h5` reads `Links <em>{{ links.length }}</em>` and, where the board may write (`canWrite && writes`), the `+ Add` button with `id="add-link"`, `aria-label="Add link"`, `:aria-expanded="open"`, `aria-controls="add-link-panel"` while the panel is open, and toggles the panel: `begin` when it is closed, `cancel` when it is open, so a second click never wipes a half-typed search. The panel `div` gets `id="add-link-panel"`. The button stays in the heading while the panel is open. `useAddLink` already returns focus to `#add-link` on Cancel, Escape and after a link is chosen, so focus lands on the new button with no change there. The bottom `SectionAddRow` goes away.

`ItemDetail` keeps the `kd-sec` wrapper and its `v-if`, and drops its own Links `h5`.

### Documents

In `ItemDetail`, the Documents `h5` gains the same button where `canWrite` holds, with `aria-label="Add document"`, calling `openDocument(shown, writes)`. The bottom `SectionAddRow` goes away. `useOverlay` already returns focus to the element focused before the modal opened, which is the button.

### Styles

`ItemDetail`'s rule for the count in section headings (which also reaches headings inside child components through `:deep`) changes: the heading gets `justify-content: flex-start`, and the count `margin-right: 8px` in place of `auto`. The button gets a shared class, `section-add`, styled in `ItemDetail` (through `:deep` so the `TicketLinks` button gets it too) for the phone minimum height.

`SectionAddRow.vue` has no user left and is deleted.

## Acceptance Criteria

1. Given the board may write, the Links heading reads `Links <count>` followed by a small `+ Add` button on the same line, and the Documents heading reads `Documents <count>` followed by the same button.
2. The full-width "Add link" and "Add document" rows under the sections are gone.
3. Clicking the Links `+ Add` opens the add-link panel at the end of the section with focus in its search field, and the button reports `aria-expanded="true"` while the panel is open. Cancel or Escape closes it and focus returns to the button.
4. Clicking the Documents `+ Add` opens the Add document modal with focus in its New document type field, and closing the modal returns focus to the button.
5. The empty states "No links yet." and "No documents yet." are italic.
6. Each `+ Add` button has the accessible name "Add link" or "Add document", and is reachable by Tab and operable with Enter and Space.
7. A viewer without write access sees no `+ Add` button, and the sections otherwise show as before.
8. At 1440 px and 390 px, in both themes, the button stays on the heading line right after the count, with no sideways scroll.

## Verification Plan

### VP-1: Build and checks (AC1 to AC8)

- **Preconditions:** the `web/` package with its dependencies installed.
- **Expectations:** `npm run lint`, `npm test` and `npm run build` succeed after the change; no file still imports `SectionAddRow`.
- **Verified when:** all three commands exit 0 and a search for `SectionAddRow` under `web/src` finds nothing.

### VP-2: The drawer in the browser (AC1 to AC6, AC8)

- **Preconditions:** `diskette serve` on this repo with the freshly built board, a ticket with links and a document, and a ticket with neither; at 1440 px and 390 px, in light and dark themes.
- **Expectations:** the headings match the approved mockup. The Links button opens the panel with focus in its search field and `aria-expanded="true"`, and Escape returns focus to the button. The Documents button opens the modal, and closing it returns focus to the button. The empty states are italic. No sideways scroll at either width.
- **Verified when:** the Manual walkthrough in the plan passes.

### VP-3: Read-only board (AC7)

- **Preconditions:** the changed templates. The serving machine always has write access, so a read-only view needs a second device on the network.
- **Expectations:** the Links button renders only under `canWrite && writes` and the Documents button only under `canWrite`, the same conditions that gated the removed rows. On a second device opening the LAN address of `diskette serve --host <address>` without `--allow-writes`, neither heading shows a button.
- **Verified when:** the diff shows those conditions, and the second-device check in the User Testing Guide passes.
