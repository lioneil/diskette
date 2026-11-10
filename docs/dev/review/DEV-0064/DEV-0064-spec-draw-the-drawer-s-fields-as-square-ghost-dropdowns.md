# Draw the drawer's fields as ghost dropdowns

## Decisions

- **Restyle, no new variant.** `FieldChip.vue` keeps `outline` as its default and keeps its five variants. Only the `ghost` style block changes, and the drawer passes `variant="ghost"` to each field. Making `ghost` the default was rejected: it breaks AC 1 and changes the look of every later caller.
- **The breadcrumbs are DEV-0061's.** They do not exist on `main`. DEV-0061 AC 8 already says the crumbs use this ghost look, so this ticket's AC 3 leaves them out. Decided with the user on 2026-11-10.
- **Add stays outline.** The dashed Add chip is an action, not a field, so it keeps the outline variant with its dashed border. DEV-0063 removes it.
- **The base rules give the size.** The chip's base `.field-chip` rule already sets 8 px side padding (5 px with `.field-chip-prepended`), a 1 px transparent border, `--radius-control` corners and 28 px height (34 px under 760 px). The ghost block only adds the hover background, and the focus ring comes from the global `:focus-visible` rule in `web/src/styles/imago-components.css`.

## User Stories

| | Story | What the product does today | Where it belongs |
|---|---|---|---|
| US-1 | As someone reading a ticket in the drawer, I want its fields drawn with no border, so that they read as a list of values and the title and description stand out. | Each field is an outline chip with a 1 px border. | this ticket |
| US-2 | As someone editing a ticket, I want a field to show the neutral hover background on hover and while its menu is open, and the focus ring on keyboard focus, so that I see which field I am about to change. | Outline chips show `--hover` and a stronger border; the Labels chip and the status button show the color tint with a gray border, and the accent border when open. | this ticket |
| US-3 | As a viewer without write access, I want the fields as plain text with no hover. | The read-only chip is a `span` with no hover rule (`FieldChip.vue`, the `readOnly && !to` branch). | exists: `web/src/components/ticket/FieldChip.vue` |

## Design

- `web/src/components/ticket/FieldChip.vue`: the `ghost` style block keeps one rule, `--hover` as the background on a hovered `button` or `a` and on `[aria-expanded='true']`. Its `padding: 2px 3px`, its `--color-tint` hover, its `--border-strong` border and its accent border when open are removed.
- `web/src/components/ticket/TicketMeta.vue`: the Type, Priority and Assignee chips and the chips of the `v-for` over `chips` take `variant="ghost"`; the `v-for` stops binding `c.variant`. The dashed Add chip is unchanged.
- `web/src/composables/useTicketFields.js`: the `labels` entry of `CHIP` drops `variant: 'ghost'`, and the `chips` type in the JSDoc drops its `variant` key.
- `web/src/components/ticket/TicketStatus.vue` already passes `variant="ghost"` and needs no change.

Visible changes, each approved on 2026-11-10 in the mockup under DEV-0060's `progress/mockup/`:

- Every field in `.ticket-meta-fields` loses its border; an overdue due date keeps its error text color and loses its error-tinted border.
- The status button and the Labels chip hover with `--hover` in place of the tint and the gray border, and show no accent border while open.
- The Labels chip's side padding grows from 3 px to 8 px, and the status button's from 3 px to 5 px before its dot and 8 px after its title, so it is 7 px wider. On `main` the ghost block's `padding: 2px 3px` came after `.field-chip-prepended` and overrode it.

Any other visible difference is a regression.

## Acceptance Criteria

1. `FieldChip.vue` keeps its `variant` prop with `outline` (the default), `solid`, `soft`, `ghost` and `plain`; no variant is added.
2. The `ghost` variant has no border, a transparent background, `--radius-control` corners, the `--hover` background on hover and while open, and the focus ring on keyboard focus. It is 28 px tall (34 px at 390 px) with 8 px side padding (5 px before a glyph).
3. Every field in `.ticket-meta-fields` (Type, Priority, Assignee, and Points, Sprint, Due date, Parent and Labels when set) and the header's status menu use `ghost`. The Add chip keeps `outline`.
4. Values, glyphs, avatars and placeholders keep their sizes and colors; only the frame changes.
5. A read-only field shows no hover background.

## Verification Plan

### VP-1: The variant set and the default are kept (covers AC 1)
- **Preconditions:** the web test suite runs.
- **Expectations:** a FieldChip mounted with no variant renders `field-chip-variant-outline`, and one mounted with `variant="ghost"` renders `field-chip-variant-ghost`.
- **Verified when:** the FieldChip tests pass, and `web/src/props/makeVariantProps.js` still lists the five variants.

### VP-2: The drawer's fields are ghost (covers AC 2, 3, 4, 5)
- **Preconditions:** the board is served from this branch's build with a ticket that has an assignee, a priority, points, a sprint, a past due date, a parent and labels.
- **Expectations:** in the open drawer each field and the status button carry `field-chip-variant-ghost` and render with a transparent border and background, 28 px tall, 8 px side padding (5 px before a glyph), `--radius-control` corners; hover and an open menu give `--hover`; Tab shows the focus ring; Add carries `field-chip-variant-outline`. A read-only field is a `span`, and every hover rule names `button` or `a`.
- **Verified when:** computed styles on the running board match those values at 1440 px and the height is 34 px at 390 px, every ghost hover selector in `FieldChip.vue` names `button.` or `a.` (or `[aria-expanded]`, which a read-only `span` never carries), and the user sees the look in both themes.
