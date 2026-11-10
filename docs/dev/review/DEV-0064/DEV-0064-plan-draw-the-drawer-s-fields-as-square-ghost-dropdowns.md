# Draw the drawer's fields as ghost dropdowns

Feature plan. One phase, one task: restyle `FieldChip.vue`'s `ghost` variant and pass it to every field of the drawer.

## Code grounding

- Modify: `web/src/components/ticket/FieldChip.vue`, the `<style scoped>` block under the comment `/* Ghost: ... */` (the `.field-chip-variant-ghost` rules): the ghost look.
- Modify: `web/src/components/ticket/TicketMeta.vue`, the `FieldChip` elements inside `.ticket-meta-fields`: pass `variant="ghost"`.
- Modify: `web/src/composables/useTicketFields.js`, the `labels` entry of `CHIP` and the `chips` JSDoc type: drop `variant`.
- Test: `web/tests/FieldChip.test.js`: the default and the ghost class.
- Unchanged: `web/src/components/ticket/TicketStatus.vue` already passes `variant="ghost"`.

## Confidence notes

- The base `.field-chip` rule in `FieldChip.vue` already sets `padding: 2px 8px`, `border: 1px solid transparent`, `border-radius: var(--radius-control)`, `background: none` and `min-height: 28px` (34 px in the `max-width: 760px` query), and `.field-chip-prepended` sets `padding-left: 5px`. Removing the ghost block's `padding: 2px 3px` gives the ghost chip those values.
- The focus ring comes from `:focus-visible` in `web/src/styles/imago-components.css` (`outline: var(--focus-width) solid var(--accent)`); `Button`'s `unstyled` prop drops Button's classes and keeps the global rule.
- The read-only chip is a `span` (`FieldChip.vue`, the `readOnly && !to` branch), and every hover rule names `button.` or `a.`, so a read-only field has no hover. A read-only board needs another device on the network (`diskette serve --host` without `--allow-writes`), so the guide cannot show it on this machine; the selectors carry it.
- Untested here: nothing was run while planning.

## Global Constraints

- `FieldChip`'s default variant stays `outline`, and the variant list in `web/src/props/makeVariantProps.js` is unchanged.
- The dashed Add chip in `TicketMeta.vue` keeps the outline variant.
- Approved visible changes: every drawer field and the status button lose their border; an overdue due date loses its error-tinted border and keeps its error text; ghost hover and open state are `--hover` with no tint, no gray border and no accent border; the Labels chip's side padding goes from 3 px to 8 px, and the status button's from 3 px to 5 px before its dot and 8 px after its title (7 px wider). Any other visible difference is a regression.
- Lessons from `CLAUDE.md`: never add a class, a lint suppression or a rule exception only to make lint pass; servers run in the foreground and are stopped before the agent finishes.

## Phase 1: The ghost look

### Task 1: Restyle ghost and use it for the drawer's fields

**Kind:** peripheral (styling and markup)
**Breaking cases:** an overdue due date (error color) as a ghost chip must keep its red text with no border (targets the removed outline color mix); the Labels chip, which held its own ghost padding, must take the 8 px padding (targets a caller that relied on the old 3 px).

**Files:**
- Modify: `web/src/components/ticket/FieldChip.vue`
- Modify: `web/src/components/ticket/TicketMeta.vue`
- Modify: `web/src/composables/useTicketFields.js`
- Test: `web/tests/FieldChip.test.js`

**Interfaces:**
- Consumes: `FieldChip` props `variant: 'solid' | 'soft' | 'outline' | 'ghost' | 'plain'` (default `'outline'`), `useVariant(props, 'field-chip')` returning `variantClass` = `field-chip-variant-<variant>`.

- [x] **Step 1: Ghost style.** In `FieldChip.vue`, replace the ghost block with:

```css
/* Ghost: no border and no fill at rest; the neutral hover background on hover and while open */
button.field-chip-variant-ghost:hover,
a.field-chip-variant-ghost:hover,
.field-chip-variant-ghost[aria-expanded='true'] {
  background: var(--hover);
}
```

- [x] **Step 2: Drawer fields.** In `TicketMeta.vue`, add `variant="ghost"` to the Type, Priority and Assignee `FieldChip`s and to the `v-for` chip, and remove `:variant="c.variant"` from the `v-for` chip. Leave the dashed Add chip as it is.
- [x] **Step 3: Chip data.** In `useTicketFields.js`, change the `labels` entry of `CHIP` to `labels: (t) => ({ text: '', label: \`Labels: ${t.labels.join(', ')}\` })`, and drop `, variant?: 'ghost'` from the `chips` type in the JSDoc.
- [x] **Step 4: Tests.** In `web/tests/FieldChip.test.js`, add two tests with the file's `mount` helper and `items`: `it('draws the outline variant by default')` expects the trigger's `classList` to contain `field-chip-variant-outline`; `it('draws the ghost variant when asked')` mounts with `variant: 'ghost'` and expects `field-chip-variant-ghost` and no `field-chip-variant-outline`. Covered by: these tests and User Testing Guide steps 2 to 6.
- [x] **Step 5: Run** `cd web && npm run lint && npm run lint:rules && npx vitest run` → all pass.
- [x] **Step 6: Commit** `feat(web): draw the drawer's fields as ghost dropdowns`.

### Testing

- [x] **Unit** · `web/tests/FieldChip.test.js`: the default renders `field-chip-variant-outline`; `variant: 'ghost'` renders `field-chip-variant-ghost`.
- [x] **Feature** · N/A: the change is CSS and markup; the board run below checks it.
- [x] **Verification** · Spec VP-1 and VP-2: 985 tests pass, `makeVariantProps.js` unchanged; computed styles on the running board match VP-2 at 1910 px and 390 px.

##### Manual *(covers VP-1, VP-2)*
1. `cd /storage/development/lioneil/diskette/web && npx vitest run tests/FieldChip.test.js` → passes.
2. Build and serve the scratch board: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette && rsync -a --exclude node_modules --exclude .git --exclude web ./ /tmp/diskette-board/ && cd /tmp/diskette-board && /tmp/diskette edit DEV-0063 --assignee lioneil --due 2026-11-01 --parent DEV-0017 --label ui --label drawer && /tmp/diskette serve --port 7791`.
3. Open http://127.0.0.1:7791/board and open DEV-0063's drawer.
4. In the console, for each `.ticket-meta-fields [data-field]` and the header's `[data-field="column"]`: class contains `field-chip-variant-ghost` (Add: `field-chip-variant-outline`), computed `border-top-color` transparent, `background-color` transparent, `height` 28 px, `padding-right` 8 px, `padding-left` 5 px with a glyph and 8 px without, `border-radius` equal to `--radius-control`.
5. Hover a field: `background-color` equals `--hover`. Tab to a field: the outline is the accent ring.
6. At 390 px wide, a field is 34 px tall.
7. Stop the server with Ctrl+C and delete `/tmp/diskette-board`.

## User Testing Guide

*Rehearsed 2026-11-10: driven once in the browser by the controller, 1 step corrected and re-driven (DEV-0063 has every field set, so the Add chip moved to its own step on DEV-0064). Measured: every field and the status button ghost, transparent border and fill, 28 px tall (34 px at 390 px), 5 px before a glyph and 8 px otherwise, 8 px corners, `--hover` on hover and while open, the 2 px accent focus ring, Add outline and dashed, the 390 px header on one line ending at 380 px.*
*Needs you: Walkthrough steps 2 to 6 (the look in both themes).*

### Setup
1. Build the board and the CLI from this branch: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`.
2. Copy the repository to a scratch folder and give DEV-0063 every field: `rsync -a --exclude node_modules --exclude .git --exclude web ./ /tmp/diskette-board/ && cd /tmp/diskette-board && /tmp/diskette edit DEV-0063 --assignee lioneil --due 2026-11-01 --parent DEV-0017 --label ui --label drawer`.
3. Serve it in the foreground: `/tmp/diskette serve --port 7791`, then open http://127.0.0.1:7791/board.

### Walkthrough *(covers VP-2)*
1. Click the DEV-0063 card in To do to open its drawer. The fields row shows Type Feature, Priority Medium, Assignee lioneil, 3 points, the sprint, "Due Nov 1" in red, DEV-0017 and the ui and drawer labels. Every field is set, so there is no Add chip.
2. The fields and the status button in the header have no border and no fill. Values, glyphs, the avatar and the label pills are the same size and color as on `main`. The Labels chip and the status button are a little wider than on `main` (8 px side padding, 5 px before the status dot).
3. Hover each field and the status button: a soft gray background with rounded corners appears, with no colored tint and no border.
4. Open the Priority menu: the Priority field keeps the gray background while the menu is open, with no accent border. Press Escape.
5. Press Tab from the drawer's title until a field is focused: the accent focus ring shows around it.
6. Switch to the dark theme in Settings and repeat steps 2 to 5.
7. Open http://127.0.0.1:7791/board/DEV-0064, a ticket in In progress with a spec and empty fields: the dashed Add chip at the end of the fields row keeps its gray dashed border.
8. Narrow the window to about 390 px: the fields are taller (34 px), wrap the same way, the drawer header (code, "In progress" status button, spec button, more actions, close) stays on one line, and the page does not scroll sideways.

### Cleanup
1. Stop the server with Ctrl+C and delete `/tmp/diskette-board`.
