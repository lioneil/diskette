# Choose the drawer's fields layout in Settings, with a side pane

Feature plan. Spec: `DEV-0153-spec-choose-the-drawer-s-fields-layout-in-settings-with-a-side.md`, in this folder.

## Code grounding

- Create: `web/src/composables/useFieldsLayout.js`: the shared Fields choice, mirroring `web/src/composables/useDoneWindow.js` (`restore`, the module `setting` ref, `wire` in a detached `effectScope`).
- Modify: `web/src/preferences.js`: `PREFERENCES`, add `drawerFields: 'diskette.drawer.fields'` with a comment.
- Modify: `web/src/composables/useTicketBodyLayout.js`: `useTicketBodyLayout({ width, phone, editing })` returns `{ placement: 'wrap' | 'top', columns }` today.
- Modify: `web/src/components/containers/PageBody.vue`: props `placement`, `asideWidth`, `bleedBlock`, `bleedInline`; slots `aside` and default; `.page-body` (`display: flow-root`) and `.page-body-aside-wrap`.
- Modify: `web/src/components/shells/DrawerBody.vue`: `.drawer-body` and `.drawer-body-reading` set `--drawer-body-padding-top` and their `padding`.
- Modify: `web/src/components/ticket/TicketMeta.vue`: the root `Sheet` (`border`, `rounded="small"`, `bg-color="surface"`, `.ticket-meta` padding 6px 12px).
- Modify: `web/src/components/ticket/ItemDetail.vue`: the `TicketTitle`, the `PageBody` and the three `.item-detail-section` blocks inside `<template v-else>` in the `DrawerBody`; `layout = useTicketBodyLayout({ width: stack.ticket.width, phone: isPhone, editing: isEditing })`.
- Modify: `web/src/components/settings/SettingsModal.vue`: the `SettingsSection` list (Appearance, Board, This board); the Board section's `RadioGroup v-model="setting" label="Done column"` with `RadioOption`s is the pattern.
- Test: `web/tests/useFieldsLayout.test.js` (new, mirror `web/tests/useDoneWindow.test.js`), `web/tests/useTicketBodyLayout.test.js`, `web/tests/PageBody.test.js`, `web/tests/TicketMeta.test.js`, `web/tests/SettingsModal.test.js`.

## Confidence notes

- The shared choice copies `useDoneWindow.js`'s module ref and detached scope, so the Settings modal and the drawer read the same ref and the drawer changes at once.
- The pane reaches the drawer body's edges through `DrawerBody`'s padding variables, as `BodyEditor.vue`'s `.body-editor-toolbar-wrapper` already does with `--drawer-body-padding-top`; the alternative, a `DrawerBody` slot for the pane, was rejected because the pane belongs to the ticket's body layout and `PageBody` already holds the other placements.
- Untested at plan time: none of this has run.

## Global Constraints

- The setting, exactly: section title "Ticket drawer", after Board, text "Where a ticket's fields are shown in a wide drawer. Remembered in this browser."; `RadioGroup` label "Fields"; options `wrap` "Wrapped in the description" (default) and `pane` "In a side pane" with the hint "Below 680 px the fields run across under the title."; storage key `diskette.drawer.fields`; an unknown or unreadable value gives `wrap`.
- The layout rule, exactly: `wide = !phone && width >= 680`; `placement = !wide ? 'top' : setting === 'pane' ? 'pane' : editing ? 'top' : 'wrap'`; `columns = placement === 'top' ? (phone || width < 460 ? 1 : width < 680 ? 2 : 3) : 1`.
- `PageBody`: slots `header`, `aside`, default, `footer`, in that DOM order in every placement; `placement: 'wrap' | 'top' | 'pane'`; in `wrap` and `top` the footer clears the float.
- The pane, exactly: grid `minmax(0, 1fr)` and the aside width, the aside in column 2 across rows 1 to 3; aside width 248 px (passed by `ItemDetail.vue`; 232 px in the other placements); fill `var(--surface-2)`; `border-inline-start: 1px solid var(--border)`; reaching the drawer body's top, inline end and bottom edges through `--drawer-body-padding-top`, `--drawer-body-padding-inline` and `--drawer-body-padding-bottom` (fallback `0px`); at least the drawer body's height; its content padded by `--drawer-body-padding-top` at the top and sticky at `top: calc(-1 * var(--drawer-body-padding-top, 0px))` (a sticky top is measured inside the scroller's padding, as for `BodyEditor.vue`'s toolbar). In the pane, the chips' hover and open fill is one step deeper (`--field-chip-hover`), The empty assignee shows its glyph with no disc.
- `TicketMeta` takes the shared variant set through `makeVariantProps` (default `solid`, today's card); `plain` has no border, fill or padding. (The brief said `outlined`; `web/tests/colorAndVariantSet.test.js` requires every `variant` prop to use the shared set `solid | soft | outline | ghost | plain`.)
- Componentize: the pane and every placement stay in `PageBody`; the shared choice in `useFieldsLayout`; nothing about the layout in `ItemDetail.vue` beyond passing props and filling slots.
- Visible changes the user approved, and no others: the Settings section; the pane with "In a side pane" from 680 px. With "Wrapped in the description" nothing changes from DEV-0152.
- Code and comments name no ticket codes, tasks or specs. Commits are Conventional Commits subjects with no trailer and no attribution of any kind.

## Phase 1: The pane and its setting

### Task 1: The shared choice and the layout rule

**Kind:** core (the rule decides the layout from the choice, the width and the editing state)
**Breaking cases:** a stored `"side"` (an old or mistyped value) must give `wrap` (input away from the two values, targets a restore that trusts storage); `pane` at 680 px while editing must stay `pane`, and at 679 px must give `top` with two pairs (an edge with a state, targets a rule that checks editing before the setting)

**Files:**
- Create: `web/src/composables/useFieldsLayout.js`
- Modify: `web/src/preferences.js`, `web/src/composables/useTicketBodyLayout.js`
- Test: `web/tests/useFieldsLayout.test.js`, `web/tests/useTicketBodyLayout.test.js`

**Interfaces:**
- Produces: `useFieldsLayout() -> { setting: Ref<'wrap' | 'pane'> }`.
- Produces: `useTicketBodyLayout({ width, phone, editing?, setting?: MaybeRefOrGetter<'wrap' | 'pane'> }) -> { placement: ComputedRef<'wrap' | 'top' | 'pane'>, columns: ComputedRef<1 | 2 | 3> }`; a missing `setting` counts as `wrap`.

- [x] **Step 1: Tests first.** `useFieldsLayout.test.js`, mirroring `useDoneWindow.test.js`: it restores `pane`; an unknown stored value and a throwing `getItem` give `wrap`; setting `pane` writes it to `diskette.drawer.fields`. `useTicketBodyLayout.test.js`: with `setting: 'pane'`, 680 gives `{ pane, 1 }` editing or not, 679 gives `{ top, 2 }`, 459 `{ top, 1 }`, a phone at 1000 `{ top, 1 }`; every existing case still passes with no `setting`.
- [x] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useFieldsLayout.test.js tests/useTicketBodyLayout.test.js`. Record `Failure seen`.
- [x] **Step 3: Implement** the composable, the preference key and the rule.
- [x] **Step 4: Run them, watch them pass**, then `npm run lint && npm run lint:rules && npx vitest run && npm run build`.
- [x] **Step 5: Commit:** `git commit -m "feat(web): keep a fields layout choice and lay the drawer out from it"`.

### Task 2: The pane in PageBody, the drawer body's padding and the plain fields

**Kind:** peripheral (layout and style)
**Breaking cases:** a ticket with a three-line description in the pane must still draw the pane's fill to the drawer's bottom edge (short content, targets a pane as tall as its rows); in `wrap`, a description shorter than the card must still start the sections below the card (a short main column, targets a footer that does not clear)

**Files:**
- Modify: `web/src/components/containers/PageBody.vue`, `web/src/components/shells/DrawerBody.vue`, `web/src/components/ticket/TicketMeta.vue`
- Test: `web/tests/PageBody.test.js`, `web/tests/TicketMeta.test.js`

- [x] **Step 1: PageBody.** Add the `header` and `footer` slots in the DOM order of the constraints, the `pane` placement with its grid and its pane, and the footer's clear in `wrap` and `top`. Keep `wrap` and `top` exactly as they are. Update the header comment. Tests: the four parts come in order in each placement; `pane` marks the root and the aside with their pane classes; the footer has its clearing class outside `pane`.
- [x] **Step 2: DrawerBody.** Add `--drawer-body-padding-inline` and `--drawer-body-padding-bottom` beside `--drawer-body-padding-top` in `.drawer-body` and `.drawer-body-reading`, and write each `padding` from the three variables, with the same values as today.
- [x] **Step 3: TicketMeta.** `variant: 'outlined' | 'plain'` (JSDoc), mapping `plain` to a `Sheet` with no border and no fill and no padding. Test: `plain` gives no border class and the `plain` class.
- [x] **Step 4: Check:** `npm run lint && npm run lint:rules && npx vitest run && npm run build`.
- [x] **Step 5: Commit:** `git commit -m "feat(web): add a full-height side pane to the page body"`.

Covered by: `PageBody.test.js`, `TicketMeta.test.js`, User Testing Guide steps 2 to 6.

### Task 3: The drawer and the Settings modal

**Kind:** peripheral (wiring and a form)
**Breaking cases:** switching the choice with the drawer open must change the layout at once (a live change, targets a choice read once); reloading after choosing the pane must keep it (reused state, targets a choice that is not saved)

**Files:**
- Modify: `web/src/components/ticket/ItemDetail.vue`, `web/src/components/settings/SettingsModal.vue`
- Test: `web/tests/SettingsModal.test.js`

- [x] **Step 1: ItemDetail.** Read `useFieldsLayout()`'s `setting` into `useTicketBodyLayout`. Put `TicketTitle` in `#header`, `TicketMeta` in `#aside` with `:variant`, `BodyEditor` as the default slot and the three sections in `#footer`, all inside `PageBody`, with `:aside-width` 248px in `pane` and 232px otherwise. The sections keep their `.item-detail-section` blocks and their `v-if`s.
- [x] **Step 2: SettingsModal.** The "Ticket drawer" section after Board, as the constraints give it, bound to `useFieldsLayout()`'s `setting`. Test: choosing "In a side pane" sets the shared choice to `pane`.
- [x] **Step 3: Check:** `npm run lint && npm run lint:rules && npx vitest run && npm run build`.
- [x] **Step 4: Commit:** `git commit -m "feat(web): choose the drawer's fields layout in Settings"`.

Covered by: `SettingsModal.test.js`, User Testing Guide steps 1 to 9.

### Testing

- [x] **Unit** · the shared choice's restore and save; the rule with the setting; `PageBody`'s order and `pane`; `TicketMeta` `plain`; the Settings choice.
- [x] **Feature** · N/A: the board is checked running, in the User Testing Guide.
- [x] **Verification** · Spec VP-1 and VP-2: tick only after each Verified when holds. Rehearsed on the running board on 2026-11-11 at 760, 600, 480 and 390 px. Read-only on a second device and the look in both themes: Needs you, in the User Testing Guide.

##### Manual *(covers VP-1, VP-2)*
1. `cd /storage/development/lioneil/diskette/web && npm run lint && npm run lint:rules && npx vitest run && npm run build`: all pass (VP-1).
2. Drive the User Testing Guide below (VP-2).

## User Testing Guide

*Rehearsed 2026-11-11: driven once, 0 steps corrected and re-driven.*
*Needs you: Walkthrough step 9 (a second device on your network, for the read-only board), and your own look at both themes in step 8.*

### Setup
1. Build the board and the CLI from this branch: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`.
2. Copy the repository to a scratch folder and fill every field on DEV-0063: `rsync -a --delete --exclude node_modules --exclude .git --exclude web ./ /tmp/diskette-board/ && cd /tmp/diskette-board && /tmp/diskette edit DEV-0063 --assignee lioneil --priority High --points 5 --due 2026-11-03 --label ui --label drawer && /tmp/diskette new "A short ticket" --type task`. The last command prints the new ticket's code, DEV-0154; its description is only the new ticket template's few lines.
3. Serve it in the foreground: `/tmp/diskette serve --port 7791`, then open http://127.0.0.1:7791/board/DEV-0063 and drag the drawer's left edge until it is about 760 px wide.

### Walkthrough *(covers VP-2)*
1. The card is wrapped in the description, as before. Open Settings (the gear at the top right): after Board there is a "Ticket drawer" section, with Fields set to "Wrapped in the description" and a second option, "In a side pane", with the hint "Below 680 px the fields run across under the title."
2. Choose "In a side pane" and close Settings: the drawer now has a gray pane on the right, from the top of the drawer body to its bottom, with a border on its left, holding the fields and dates with no card border. The title, description, Links, Documents and Comments are in the column to its left.
3. Scroll the drawer body to the Comments: the fields stay in view at the top of the pane, and the pane's fill runs all the way down.
4. Hover each chip in the pane: its hover fill shows clearly on the gray. Press `L`: the labels popover opens under the Labels chip in the pane. Scroll the body a little: the chip stays in view at the top of the pane and the popover stays under it. Drag the drawer's edge to about 600 px with the popover still open: the card moves across under the title and the popover follows the Labels chip there. Press Escape and drag back to 760 px.
5. Click the description to edit it: the pane stays where it is and the editor fills the left column. Scroll down: the editor's toolbar stays under the drawer header, left of the pane. Press Escape. Click the title to edit it: it edits in the left column. Press Escape.
6. Open http://127.0.0.1:7791/board/DEV-0154, the short ticket Setup made: the pane's fill still reaches the bottom of the drawer, and its Assignee reads "Unassigned" after the empty-avatar glyph.
7. Reload the page: the pane is still there. Drag the drawer to 480 px: the card runs across under the title with two pairs per row. Narrow the window to about 390 px: one pair per row, and the page does not scroll sideways.
8. Widen the drawer back to 760 px, open Settings and choose "Wrapped in the description": the card is wrapped in the description again. On DEV-0154, whose description is shorter than the card, Links starts below the card. Choose "In a side pane" once more, switch to the dark theme and look at the pane: its fill and border are told apart from the body. Put the theme and Fields back.
9. Read-only, on a second device such as a phone: stop the server, start it with `/tmp/diskette serve --port 7791 --host <this machine's LAN address>` (find it with `hostname -I`), and open `http://<LAN address>:7791/board/DEV-0063` in a wide window: the layout follows that device's own Fields setting, with plain text values.

### Cleanup
1. Stop the server with Ctrl+C and delete `/tmp/diskette-board`.
