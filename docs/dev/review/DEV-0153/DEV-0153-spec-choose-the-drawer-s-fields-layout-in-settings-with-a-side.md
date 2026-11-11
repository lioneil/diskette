# Choose the drawer's fields layout in Settings, with a side pane

## Decisions

- **The setting.** A "Ticket drawer" section in the Settings modal, after Board, with the text "Where a ticket's fields are shown in a wide drawer. Remembered in this browser." Its `RadioGroup` is labelled "Fields" and has two options: "Wrapped in the description" (`wrap`, the default) and "In a side pane" (`pane`), the second with the hint "Below 680 px the fields run across under the title." The choice applies at once and is kept in this browser under `diskette.drawer.fields` (`PREFERENCES.drawerFields`). Approved with the user on 2026-11-11.
- **One shared choice.** `useFieldsLayout()` returns `{ setting }`, one module-level ref read from storage when the module loads and saved on change by a watcher in a detached effect scope, as `useDoneWindow.js` does. Storage that throws, or holds a value other than `wrap` or `pane`, gives `wrap`.
- **The layout rule.** `useTicketBodyLayout` takes the setting. `wide = !phone && width >= 680`; `placement = !wide ? 'top' : setting === 'pane' ? 'pane' : editing ? 'top' : 'wrap'`; `columns = placement === 'top' ? (phone || width < 460 ? 1 : width < 680 ? 2 : 3) : 1`. With the pane, editing the description keeps the pane.
- **PageBody arranges the whole body.** The pane runs beside the title and the sections as well as the description, so `PageBody` takes `header` and `footer` slots next to `aside` and the default. The DOM order is header, aside, main, footer in every placement, so Tab goes title, fields, description, sections, as today. In `wrap` and `top` the header and footer are full width; the footer clears the float, so the sections start below the card and the description.
- **The pane.** In `pane`, `PageBody` is a grid of `minmax(0, 1fr)` and the aside width (248 px from `ItemDetail.vue`). The header, main and footer are in column 1; the aside is in column 2 across all three rows. The aside is the pane: a `--surface-2` fill with a 1 px `--border` on its inline start, reaching out to the drawer body's top, inline end and bottom edges, and at least as tall as the drawer body, so the fill runs to the bottom of a short ticket. Its content has the drawer body's top padding inside it and sticks at the top while the body scrolls, so the fields stay in view at the same distance from the header.
- **The drawer body's padding as variables.** `DrawerBody` adds `--drawer-body-padding-inline` and `--drawer-body-padding-bottom` next to its `--drawer-body-padding-top`, in both its default and reading styles. The pane reads all three, with a `0px` fallback. `BodyEditor.vue`'s sticky toolbar already reads `--drawer-body-padding-top`.
- **The fields without the card.** `TicketMeta` takes the project's shared `variant` set (`makeVariantProps`, default `solid`, today's card), since `web/tests/colorAndVariantSet.test.js` requires every `variant` prop to use it. `plain` draws the rows with no border, fill or padding, for the pane.
- **The pane is a Sheet.** `local/no-own-surface` keeps fills and borders in the surface atom, so the aside is a `Sheet` (`surface-2`, an inline-start border in `pane`, `plain` otherwise), with an inner block that holds the sticky offset and the padding.
- **Fills that show on the pane.** On the `--surface-2` pane, the chips' `--hover` fill (#e8e8e8 light, #272727 dark) barely shows, and the empty assignee's `surface-2` disc not at all. With `TicketMeta`'s `plain` variant, the chips' hover and open fill is one step deeper (`--field-chip-hover: color-mix(in srgb, var(--hover), var(--border-strong))`, the mix the default type's tint uses), Found by the review on 2026-11-11. The empty assignee's disc stays the pane's color, so the pane shows its glyph alone: `Avatar.vue` draws no ring on a small avatar (`avatar-ringless`), and the glyph and "Unassigned" read clearly without it.
- **Read-only board.** The same layouts, from the viewer's own setting.

## User Stories

| | Story | What the product does today | Where it belongs |
|---|---|---|---|
| US-1 | As someone who keeps the drawer wide, I want to choose in Settings whether the fields wrap in the description or sit in a side pane, so that the drawer suits how I work. | The fields wrap in the description; no choice. | this ticket |
| US-2 | As someone working through a long ticket, I want the fields in a pane that stays in view, so that I can change a field from anywhere in the ticket. | The wrapped card scrolls away with the text. | this ticket |
| US-3 | As someone editing the description with the pane, I want the pane to stay beside the editor, so that the fields do not move. | n/a | this ticket |
| US-4 | As someone with a narrow drawer, I want the fields across under the title whatever the setting, so that the description keeps the width. | Across below 680 px. | exists: `useTicketBodyLayout.js` |

## Design

### Files

- Create `web/src/composables/useFieldsLayout.js`.
- Modify `web/src/preferences.js` (`drawerFields`), `web/src/composables/useTicketBodyLayout.js` (`setting`, `pane`), `web/src/components/containers/PageBody.vue` (slots `header` and `footer`, `placement` `pane`), `web/src/components/shells/DrawerBody.vue` (two padding variables), `web/src/components/ticket/TicketMeta.vue` (`variant`), `web/src/components/ticket/ItemDetail.vue` (the slots, the setting, the aside width), `web/src/components/settings/SettingsModal.vue` (the section).
- Tests: `web/tests/useFieldsLayout.test.js` (new), `useTicketBodyLayout.test.js`, `PageBody.test.js`, `TicketMeta.test.js`, and the Settings modal's test if one exists.

### Shapes

```
useFieldsLayout() -> { setting: Ref<'wrap' | 'pane'> }

useTicketBodyLayout({ width, phone, editing, setting }) -> { placement: 'wrap' | 'top' | 'pane', columns: 1 | 2 | 3 }

PageBody  props: placement: 'wrap' | 'top' | 'pane' = 'top', asideWidth = '232px', bleedBlock, bleedInline
          slots: header, aside, default, footer
  Block.page-body
    Block.page-body-header  <slot name="header" />
    Block.page-body-aside   <slot name="aside" />
    Block                   <slot />
    Block.page-body-footer  <slot name="footer" />        wrap and top: clear both
  pane: grid minmax(0, 1fr) asideWidth; header, main and footer in column 1, rows 1 to 3; the aside in column 2,
        rows 1 to 3, with the fill, the border, the reach to the drawer body's edges and the sticky content

ItemDetail
  PageBody :placement :aside-width="placement === 'pane' ? '248px' : '232px'" bleed-block="7px" bleed-inline="11px"
    #header  TicketTitle
    #aside   TicketMeta :columns :variant="placement === 'pane' ? 'plain' : 'outlined'"
    default  BodyEditor
    #footer  the Links, Documents and Comments sections
```

### Visible changes

- The Settings modal has a "Ticket drawer" section with the Fields choice.
- With "In a side pane" and a drawer 680 px or wider: the fields are in a full-height pane on the right with a gray fill and a border on its left, and stay in view while the body scrolls; the title, description and sections are in the column to its left.
- Nothing else changes with "Wrapped in the description", the default.

## Acceptance Criteria

1. The Settings modal has a "Ticket drawer" section after Board with the Fields choice "Wrapped in the description" (default) and "In a side pane"; the choice applies at once and is remembered in this browser under `diskette.drawer.fields`.
2. With "In a side pane" and the drawer 680 px or wider, the title, description, Links, Documents and Comments are in the left column, and a 248 px pane the full height of the body, with the `--surface-2` fill and a 1 px `--border` on its left, holds the fields and dates with no card border; the fields stay in view while the body scrolls.
3. With "In a side pane" and the drawer narrower than 680 px, or on a phone, the card runs across under the title.
4. While the description is being edited with the pane, the pane stays and the editor takes the left column's width.
5. Menus and popovers open from the pane's chips, and an open popover follows its chip as the body scrolls.
6. The Tab order is the title, the fields, the description, then the sections, in every layout.

## Verification Plan

### VP-1: The setting, the rule and the containers (covers AC 1, 3, 6)
- **Preconditions:** the web test suite runs.
- **Expectations:** `useFieldsLayout` restores `wrap` or `pane`, falls back to `wrap` on an unknown value or a throwing storage, and saves a change; `useTicketBodyLayout` gives `pane` from 680 px whether editing or not, `top` below 680 px and on a phone whatever the setting, and the DEV-0152 results with `wrap`; `PageBody` keeps the header, aside, main, footer order in every placement and marks `pane` apart; `TicketMeta` `plain` drops the card look.
- **Verified when:** `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` in `web/` pass, with tests for each expectation.

### VP-2: The pane on the running board (covers AC 1 to 6)
- **Preconditions:** a scratch board served from this branch's build, with a ticket that has every field set and a long description, and a ticket with a short one.
- **Expectations:** the Settings choice switches the layout at once and survives a reload; at 760 px the pane is full height with its fill and border and the fields stay in view while scrolling; a short ticket's pane fill reaches the bottom of the drawer; editing keeps the pane; `L` opens its popover from the pane and the popover follows the chip on scroll; at 480 px and 390 px the card is across; "Wrapped in the description" brings back the DEV-0152 layout; no sideways page scroll.
- **Verified when:** each expectation is observed on the running board, and the user sees the look in both themes.
