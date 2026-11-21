---
title: Add Card container with header, body and footer
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-21T08:11:07+08:00
updated: 2026-11-21T08:11:07+08:00
---

### Goal

**As a developer building the web board**, _I want a `Card` container with `CardHeader`, `CardBody` and `CardFooter` parts_, **so that** _card-shaped surfaces share one shell, one padding and one header and footer row, as dialogs share `Modal`'s_.

### Need / Pain / Gain

`SettingsCard.vue`, `EpicsCard.vue` and `KanbanCard.vue` each wrap `Sheet` and set their own padding, title and rows. Dialogs already have one shell in `Modal` with `ModalHeader`, `ModalBody` and `ModalFooter` (`web/src/components/containers/`); cards have no equivalent, so each new card styles its surface again.

### Business Value

A card looks the same wherever it appears, and a new card-shaped surface is composed from the four parts with no per-component padding or row CSS.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

`Card` and its parts add no focus stop. Focus moves through the controls placed in them in document order.

#### Accessibility

`Card` renders the tag its caller names: `div` by default, `section` or `article` for a group with a heading. When it has a title, the card is labelled by it (`aria-labelledby`), as `Modal` is labelled by its title. The title renders as a heading whose level the caller sets. Colors come from `Sheet`'s tokens, so the border and text meet contrast in both themes.

#### Components and styling

Four new components in `web/src/components/containers/`, beside the `Modal` family they mirror:

```
Card (tag, title, Sheet's color, variant, border, rounded and elevation).card
  CardHeader (title).card-header
  CardBody.card-body
  CardFooter.card-footer
```

- `Card` is cut from `Sheet`: a bordered surface on the `default` radius, as `SettingsCard` draws it today. Its `title` draws a `CardHeader`, as `Modal`'s `title` draws a `ModalHeader`; a card with its own header row puts a `CardHeader` in the default slot.
- `CardHeader` holds the title and, in its slot, anything beside it such as a count or a button.
- `CardBody` holds the content with the card's padding.
- `CardFooter` holds actions, right-aligned with the main action right-most.
- Layout comes from `Flex` and the layout props; shared props come from the factories in `web/src/props/`. The classes `card`, `card-header`, `card-body` and `card-footer` are not used anywhere in `web/src` today.
- A static mockup of the four parts, in both themes and at 390 px, is reviewed by the user before the build.

#### Responsive layout

At 1440 px and at 390 px a card fills the width its parent gives it, a long title wraps, and the footer's buttons wrap to a second row before anything scrolls sideways.

#### Read-only board

N/A

#### Empty, loading and error states

N/A

#### Live updates

N/A

#### CLI, MCP and API parity

Browser only: these are layout components with no data of their own.

#### Bulk operations

N/A

#### Documentation

A JSDoc comment on each component and on every `defineProps` key. No README or wiki page lists the containers.

### Out of Scope

- Moving `SettingsCard`, `EpicsCard`, `KanbanCard` or `DrawerPanel` onto `Card`: each is its own follow-up once the parts exist.

### Additional information

- Source: the user's request in chat on 2026-11-21.
- Design: a static mockup under this ticket's `progress/mockup/`, reviewed before the build.
- Related: `Sheet.vue` and the `Modal` family in `web/src/components/containers/`.
- Open questions: none.
