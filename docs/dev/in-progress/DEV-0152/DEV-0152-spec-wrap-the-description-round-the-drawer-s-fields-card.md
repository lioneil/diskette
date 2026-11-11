# Wrap the description round the drawer's fields card

## Decisions

- **Wrapped in the description, from 680 px.** Option A of DEV-0063's placement mockup (`docs/dev/review/DEV-0063/progress/mockup-card-placement/`), approved with the user on 2026-11-11. With the drawer 680 px or wider, the card floats at the top right of the description, 232 px wide. The description's text runs beside it and then under it at full width. This replaces the side column, whose 232 px column stayed empty under the card to the end of a long description.
- **Across while editing.** The open editor's frame and its sticky toolbar cannot wrap round a float, so while the description is being edited the card runs across under the title and the editor gets the full width. Decided with the user on 2026-11-11. The description moves down by the card's height when editing starts and back when it ends.
- **Across when narrow.** Option B of the mockup. Below 680 px, or on a phone, the card runs across under the title, as the card does today below 680 px. Its rows hold three label and value pairs from 680 px (reached only while editing), two from 460 px, and one below 460 px or on a phone.
- **One placement prop.** `PageBody`'s `beside: Boolean` becomes `placement: 'wrap' | 'top'` (default `'top'`). DEV-0153 adds `'pane'` to the same prop.
- **Wrap is a float in the main content's flow.** `PageBody`'s root is `display: flow-root`, so the sections that follow start below the card and the description. In `wrap`, the aside floats to the inline end and the main content keeps the same block formatting context, so its lines run round the card. Blocks in the description that start a formatting context of their own (code blocks with `overflow`, tables, the task list's flex rows) are laid out beside the card at the narrower width.
- **The card's gap hides the hover fill.** In `wrap`, the gap round the card is the aside's padding (24 px on the inline start, 14 px below) on a `--surface` fill, in place of a margin. A float is painted above the backgrounds of the blocks it sits in and below their text, so the description's gray hover fill stops at the gap and the text is untouched.
- **No sticky.** The card scrolls with the description.
- **Editing state.** `BodyEditor` exposes `isEditing` next to `edit`, and `ItemDetail.vue` passes it to `useTicketBodyLayout`.
- **Read-only board.** A viewer without write access cannot open the editor, so from 680 px the card is always wrapped.

## User Stories

| | Story | What the product does today | Where it belongs |
|---|---|---|---|
| US-1 | As someone reading a ticket in a wide drawer, I want the description to run beside and under the fields card, so that no column stays empty and I read more of the description at once. | The card is a side column, empty under the card. | this ticket |
| US-2 | As someone editing a description in a wide drawer, I want the editor at the full width with the card above it, so that the editor and its toolbar are whole. | The card stays beside the editor. | this ticket |
| US-3 | As someone with a narrow drawer or a phone, I want the card across under the title, so that the description keeps the drawer's width. | The card is under the title, one or two pairs per row. | exists: `useTicketBodyLayout.js` |
| US-4 | As someone reading the rest of a ticket, I want Links, Documents and Comments at full width below the card and the description, so that they read the same in every layout. | They are full width below. | exists: `ItemDetail.vue` |

## Design

### Files

- Modify `web/src/composables/useTicketBodyLayout.js`: `editing` in, `placement` and `columns` (1, 2 or 3) out.
- Modify `web/src/components/containers/PageBody.vue`: `placement` replaces `beside`; the float, the flow root and the gap.
- Modify `web/src/components/ticket/TicketMetaList.vue`, `TicketMeta.vue`, `TicketStamps.vue`: `columns` takes 3.
- Modify `web/src/components/ticket/BodyEditor.vue`: `defineExpose({ edit, isEditing })`.
- Modify `web/src/components/ticket/ItemDetail.vue`: the layout reads the editing state; `PageBody :placement`.
- Tests: `web/tests/useTicketBodyLayout.test.js`, `web/tests/PageBody.test.js`, `web/tests/TicketMetaList.test.js`.

### Shapes

```
useTicketBodyLayout({ width, phone, editing }) -> { placement: 'wrap' | 'top', columns: 1 | 2 | 3 }
  placement = !phone && width >= 680 && !editing ? 'wrap' : 'top'
  columns   = placement === 'wrap' || phone || width < 460 ? 1 : width < 680 ? 2 : 3

PageBody (props: placement: 'wrap' | 'top' = 'top', asideWidth = '232px'; slots: aside, default)
  Block.page-body                 display: flow-root
    Block.page-body-aside         <slot name="aside" />
      wrap: float: inline-end; width: asideWidth plus its padding; padding: 0 0 14px 24px; background: var(--surface)
      top:  margin-bottom 16px
    Block.page-body-main          <slot />   no formatting context of its own

TicketMetaList columns 3 -> '64px minmax(0, 1fr) 64px minmax(0, 1fr) 64px minmax(0, 1fr)'
TicketMeta, TicketStamps   columns: 1 | 2 | 3
BodyEditor                 defineExpose({ edit, isEditing })
ItemDetail                 layout = useTicketBodyLayout({ width: stack.ticket.width, phone: isPhone,
                                                         editing: () => !!description.value?.isEditing })
                           PageBody :placement="layout.placement.value"
                             #aside TicketMeta :columns="layout.columns.value"
                             BodyEditor
```

### Visible changes

- From 680 px, while reading: the card is at the top right of the description, and the text runs beside it and then under it at full width. The card is no longer sticky.
- From 680 px, while editing: the card runs across under the title with three pairs per row, and the editor is full width below it.
- Below 680 px and on a phone: unchanged.
- Hovering the description shows its gray fill up to the card's gap and no further.

### Unchanged

- The card's rows, chips, popovers, keys, placeholders and dates.
- Links, Documents and Comments, full width below.
- The Tab order: the card's fields, then the description.

## Acceptance Criteria

1. With the drawer 680 px or wider and the description not being edited, the card floats at the top right of the description, 232 px wide, with a 24 px gap on its left and 14 px below it. The text runs beside it, then under it at full width; code blocks and tables narrow beside it.
2. The card scrolls with the description; it is not sticky.
3. Narrower than 680 px, on a phone, or while the description is being edited, the card runs across under the title: three pairs per row from 680 px, two from 460 px, one below 460 px or on a phone; the editor gets the full width.
4. Links, Documents and Comments start below both the card and the description, full width, in every layout.
5. The description's hover fill stops at the card's gap.
6. The side column layout and its sticky card are removed, with the code that only they used.

## Verification Plan

### VP-1: The layout rule and the containers (covers AC 1, 3, 6)
- **Preconditions:** the web test suite runs.
- **Expectations:** `useTicketBodyLayout` gives `wrap` with one pair from 680 px when not editing, `top` with three pairs at 680 px while editing, two pairs from 460 px to 679 px, one pair below 460 px, and `top` with one pair on a phone at any width; `PageBody` puts the aside first in the DOM and marks `wrap` and `top` apart; `TicketMetaList` builds the three pair template; no `beside` prop or side column style is left.
- **Verified when:** `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` in `web/` pass, with tests for each expectation.

### VP-2: The layouts on the running board (covers AC 1 to 5)
- **Preconditions:** a scratch board served from this branch's build, with a ticket that has every field set, a long description with a code block, and a link.
- **Expectations:** at 760 px the card is at the top right of the description and the text runs under it; scrolling moves the card with the text; the hover fill stops at the gap; opening the editor puts the card across with three pairs and the editor full width, and closing it puts the card back; at 480 px and 390 px the card is across with two and one pairs; Links, Documents and Comments are full width in every case; no sideways page scroll.
- **Verified when:** each expectation is observed on the running board, and the user sees the look in both themes.
