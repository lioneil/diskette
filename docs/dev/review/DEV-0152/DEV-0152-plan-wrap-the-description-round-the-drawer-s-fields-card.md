# Wrap the description round the drawer's fields card

Feature plan. Spec: `DEV-0152-spec-wrap-the-description-round-the-drawer-s-fields-card.md`, in this folder.

## Code grounding

- Modify: `web/src/composables/useTicketBodyLayout.js`: `BESIDE_WIDTH`, `TWO_PAIR_WIDTH` and `useTicketBodyLayout`, which today takes `{ width, phone }` and returns `{ beside, columns }`.
- Modify: `web/src/components/containers/PageBody.vue`: the `beside` prop, the `Grid` root, `.page-body-aside-beside` (sticky) and `.page-body-main-beside`.
- Modify: `web/src/components/ticket/TicketMetaList.vue` (`columns` and its `template` computed), `TicketMeta.vue` and `TicketStamps.vue` (the `columns` prop's JSDoc type `1 | 2`).
- Modify: `web/src/components/ticket/BodyEditor.vue`: `defineExpose({ edit })`; `isEditing` comes from `useBodyEditor` in its script.
- Modify: `web/src/components/ticket/ItemDetail.vue`: `const layout = useTicketBodyLayout({ width: stack.ticket.width, phone: isPhone })` and `<PageBody :beside="layout.beside.value">`; `description` is `useTemplateRef('description')` on the `BodyEditor`.
- Test: `web/tests/useTicketBodyLayout.test.js`, `web/tests/PageBody.test.js`, `web/tests/TicketMetaList.test.js`.
- Read only: `web/src/composables/useTicketFields.js`: the `ResizeObserver` on the card's root places an open popover again when the card's width changes, which covers the switch between `wrap` and `top`.

## Confidence notes

- The float sits in `PageBody`, which already puts the aside first in the DOM; the main content's lines run round it because neither `.page-body-main` nor `BodyEditor`'s root and read block start a formatting context (`BodyEditor.vue` `.body-editor`, `.body-editor-editable`: no `overflow`, `display: flex` or `flow-root`). The implementer checks this on the running build.
- The gap as padding on a `--surface` fill: a float paints above the in-flow blocks' backgrounds and below their inline content (CSS 2.1 Appendix E, steps 4, 5 and 7), so the description's hover fill stops at the gap and its text is untouched. A margin would leave the fill showing in the gap.
- Rejected: `shape-outside` with `shape-margin`, which moves the text away but leaves the hover fill showing in the gap.
- Untested at plan time: none of this has run; the tests and the User Testing Guide check it.

## Global Constraints

- The layout rule, exactly: `placement = !phone && width >= 680 && !editing ? 'wrap' : 'top'`; `columns = placement === 'wrap' || phone || width < 460 ? 1 : width < 680 ? 2 : 3`.
- `PageBody` props, exactly: `placement: 'wrap' | 'top'` (default `'top'`) and `asideWidth: String` (default `'232px'`); slots `aside` and default; the aside first in the DOM. No `beside` prop is left.
- `wrap`, exactly: the root `display: flow-root`; the aside `float: inline-end`, `width: calc(<asideWidth> + 24px)`, `padding: 0 0 14px 24px`, `background: var(--surface)`, with the card 232 px wide inside it; no sticky. `top`: the aside full width with 16 px below it.
- `TicketMetaList` three pair template, exactly: `'64px minmax(0, 1fr) 64px minmax(0, 1fr) 64px minmax(0, 1fr)'`.
- `BodyEditor` exposes `{ edit, isEditing }`.
- `PageBody` `bleedBlock` and `bleedInline` (default `'0px'` each); `ItemDetail.vue` passes `7px` and `11px`. The description's focus ring is `box-shadow: inset 0 0 0 var(--focus-width) var(--accent)`. `openField` opens the chip in a `requestAnimationFrame` after `scrollIntoView`. Image-only paragraphs and `.markdown-diagram` are `display: flow-root`.
- Componentize: the layout stays in `PageBody`; nothing about the float is written in `ItemDetail.vue`, `TicketMeta.vue` or `BodyEditor.vue`.
- Visible changes the user approved, and no others: from 680 px the card wraps in the description and scrolls with it; while editing it is across with three pairs and the editor is full width; the description's hover fill stops at the card's gap. Below 680 px and on a phone nothing changes.
- Code and comments name no ticket codes, tasks or specs. Commits are Conventional Commits subjects with no trailer and no attribution of any kind.

## Phase 1: The card wrapped in the description

### Task 1: The layout rule, PageBody's placements and the three pair rows

**Kind:** core (the layout rule decides where the fields are at every width and state)
**Breaking cases:** width 680 while editing must give `top` with three pairs, and 679 while editing two (an edge with a state, targets a rule that reads editing only above the width); a phone at 1000 px while not editing must give `top` with one pair (the phone flag over the width, targets a rule that wraps on width alone)

**Files:**
- Modify: `web/src/composables/useTicketBodyLayout.js`, `web/src/components/containers/PageBody.vue`, `web/src/components/ticket/TicketMetaList.vue`, `web/src/components/ticket/BodyEditor.vue`
- Test: `web/tests/useTicketBodyLayout.test.js`, `web/tests/PageBody.test.js`, `web/tests/TicketMetaList.test.js`

**Interfaces:**
- Produces: `useTicketBodyLayout({ width: MaybeRefOrGetter<number>, phone: MaybeRefOrGetter<boolean>, editing?: MaybeRefOrGetter<boolean> }) -> { placement: ComputedRef<'wrap' | 'top'>, columns: ComputedRef<1 | 2 | 3> }`.
- Produces: `PageBody` props `placement: 'wrap' | 'top'`, `asideWidth: String`.
- Produces: `TicketMetaList` prop `columns: 1 | 2 | 3`.
- Produces: `BodyEditor` exposes `isEditing` (a `Ref<boolean>`, read as a boolean through the component's ref).

- [x] **Step 1: Tests first.**
  - `useTicketBodyLayout.test.js`: replace the `beside` expectations. Not editing: 459 gives `{ top, 1 }`, 460 `{ top, 2 }`, 679 `{ top, 2 }`, 680 `{ wrap, 1 }`. Editing: 680 gives `{ top, 3 }`, 679 `{ top, 2 }`. Phone at 1000, not editing: `{ top, 1 }`. Refs and getters are followed, `editing` included, and a missing `editing` counts as false.
  - `PageBody.test.js`: the aside comes first in the DOM; `placement="wrap"` gives the root `page-body-wrap` and the aside `page-body-aside-wrap`; the default gives neither; no `--grid-template` style is set in either.
  - `TicketMetaList.test.js`: `columns: 3` gives the three pair template.
- [x] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useTicketBodyLayout.test.js tests/PageBody.test.js tests/TicketMetaList.test.js`. Record the first assertion failure as `Failure seen`.
- [x] **Step 3: Implement.**
  - `useTicketBodyLayout.js`: the rule above with `toValue`, constants renamed for what they are (`WRAP_WIDTH` 680, `TWO_PAIR_WIDTH` 460), JSDoc for the new option and return.
  - `PageBody.vue`: a `Block` root (`page-body`, `display: flow-root`) in place of the `Grid`, with the aside `Block` then the main `Block`; the `wrap` classes carry the float, the width, the padding and the fill; `top` puts 16 px under the aside. Remove the sticky and grid rules. The header comment describes both placements and why the gap is padding on a fill.
  - `TicketMetaList.vue`: `columns` 3 and its template; JSDoc type `1 | 2 | 3`.
  - `BodyEditor.vue`: `defineExpose({ edit, isEditing })`.
- [x] **Step 4: Run them, watch them pass**, then `npm run lint && npm run lint:rules && npx vitest run && npm run build`.
- [x] **Step 5: Commit:** `git commit -m "feat(web): wrap the description round the fields card and stack it while editing"` with the files of this task only (staged by path).

### Task 2: The drawer reads the layout

**Kind:** peripheral (wiring)
**Breaking cases:** opening the editor at 760 px with the labels popover closed, then closing it, must move the card across and back with no reload (a sequence of states, targets a layout read once); the read-only board must wrap from 680 px (no editor, targets an editing flag that is undefined)

**Files:**
- Modify: `web/src/components/ticket/ItemDetail.vue`, `web/src/components/ticket/TicketMeta.vue`, `web/src/components/ticket/TicketStamps.vue`

**Interfaces:**
- Consumes: `useTicketBodyLayout`, `PageBody` `placement`, `BodyEditor`'s exposed `isEditing`, with the signatures in Task 1.

- [x] **Step 1: Wire it.** In `ItemDetail.vue`, `useTicketBodyLayout({ width: stack.ticket.width, phone: isPhone, editing: () => !!description.value?.isEditing })`, and `<PageBody :placement="layout.placement.value">`. In `TicketMeta.vue` and `TicketStamps.vue`, the `columns` JSDoc type becomes `1 | 2 | 3`. Remove whatever only the side column used.
- [x] **Step 2: Check:** `npm run lint && npm run lint:rules && npx vitest run && npm run build`, and `grep -rn "beside" web/src` prints nothing about the layout.
- [x] **Step 3: Commit:** `git commit -m "feat(web): lay the drawer's fields out from the editing state"` with this task's files.

Covered by: User Testing Guide steps 1 to 8.

### Testing

- [x] **Unit** · the layout rule's placements and pairs, editing and phone included; `PageBody`'s order and placements; the three pair template.
- [x] **Feature** · N/A: the board is checked running, in the User Testing Guide.
- [x] **Verification** · Spec VP-1 and VP-2: tick only after each Verified when holds. Rehearsed on the running board on 2026-11-11 at 760, 480 and 390 px. Read-only on a second device and the look in both themes: Needs you, in the User Testing Guide.

##### Manual *(covers VP-1, VP-2)*
1. `cd /storage/development/lioneil/diskette/web && npm run lint && npm run lint:rules && npx vitest run && npm run build`: all pass (VP-1).
2. Drive the User Testing Guide below (VP-2).

## User Testing Guide

*Rehearsed 2026-11-11: driven once, 0 steps corrected and re-driven.*
*Needs you: Walkthrough step 9 (a second device on your network, for the read-only board), and your own look at both themes in step 8.*

### Setup
1. Build the board and the CLI from this branch: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`.
2. Copy the repository to a scratch folder and fill every field on DEV-0063: `rsync -a --delete --exclude node_modules --exclude .git --exclude web ./ /tmp/diskette-board/ && cd /tmp/diskette-board && /tmp/diskette edit DEV-0063 --assignee lioneil --priority High --points 5 --due 2026-11-03 --label ui --label drawer`.
3. Serve it in the foreground: `/tmp/diskette serve --port 7791`, then open http://127.0.0.1:7791/board/DEV-0063.

### Walkthrough *(covers VP-2)*
1. Drag the drawer's left edge until the drawer is about 760 px wide. The card is at the top right of the description, and the description's text runs beside it, then under it at the full width. The title runs across above both.
2. Scroll the drawer body: the card moves up with the text and leaves the view. Links, Documents and Comments, further down, are full width.
3. Scroll back up and hover the description: its gray hover fill reaches the card's gap and stops there on every side, with no gray above or right of the card. Click the card's Type chip and press Escape to close its menu, then press Tab: the description is focused, and its focus ring runs just inside the description's edges and stops at the card's gap too.
4. Click the description to edit it: the card moves above the editor and runs across with three pairs per row (Assignee, Priority, Points; Due date, Labels, Type; then Opened and Updated), and the editor and its toolbar are full width. Press Escape: the card is back at the top right and the text runs round it again.
5. Scroll the drawer body down until the card is out of view, then press `P`: the drawer scrolls the card back into view and the Priority menu opens and stays open. Press Escape. Press `L`: the labels popover opens under the Labels chip in the wrapped card. Press Escape.
6. Open the description editor, add a fenced code block with a long line and a small table as the description's first lines, and save: both narrow beside the card. While the editor is open, click another ticket's card on the board: the first click closes the drawer, and a second click opens that ticket with its card wrapped. Go back to DEV-0063 and undo the description change with the editor.
7. Drag the drawer back to 480 px: the card is under the title with two pairs per row, and the description is full width below it. Narrow the window to about 390 px: one pair per row, and the page does not scroll sideways.
8. Switch to the dark theme in Settings and repeat step 1: the gap round the card matches the drawer's background, and the card's border is a faint lighter line.
9. Read-only, on a second device such as a phone: stop the server, start it with `/tmp/diskette serve --port 7791 --host <this machine's LAN address>` (find it with `hostname -I`), and open `http://<LAN address>:7791/board/DEV-0063` on the other device in a wide window: the card is wrapped in the description, with plain text values.

### Cleanup
1. Stop the server with Ctrl+C and delete `/tmp/diskette-board`.
