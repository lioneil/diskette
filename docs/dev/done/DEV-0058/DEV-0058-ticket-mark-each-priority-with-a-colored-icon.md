---
title: Mark each priority with a colored icon and rename Highest and Lowest
type: feature
priority: Medium
reporter: lioneil
points: 5
sprint: SPRINT-0002
created: 2026-11-01T23:49:06+08:00
updated: 2026-11-02T01:40:05+08:00
resolved: 2026-11-02T01:40:05+08:00
rank: 91136
---

Replace the priority square with a Lucide icon in the priority's contextual color, so each level reads at a glance by its shape and its color. The highest level gets a new combined icon, `IconCriticalAlert.vue`: Lucide's `diamond` with the exclamation mark from `circle-alert` inside it. The top and bottom levels are renamed from Highest and Lowest to Critical and Trivial everywhere: the files, the CLI, MCP, the API and the board.

### Need / Pain / Gain

Today every priority is the same 8 px square from Gesso's `.prio` class, told apart only by color, and only Highest and Lowest have a color of their own (`KanbanCard.vue` and `DropMenu.vue` paint those two). A square says nothing about direction, and a reader who cannot tell the colors apart cannot tell the levels apart. Issue trackers mark priority with arrows or chevrons for this reason. A distinct icon per level, in a color that matches its urgency, makes the card, the drawer and the menus readable by shape alone.

### Business Value

Triage gets faster: the urgent tickets on a crowded board stand out by shape and color, and the board stays readable for color-blind users.

### User Story

As someone scanning the board, I want each priority to show its own icon in its own color, so that I can pick out the urgent tickets without reading each label.

### Acceptance Criteria

1. [ ] Each priority draws its icon in its contextual Gesso color token:

   | Priority | Was | Color token | Icon |
   | --- | --- | --- | --- |
   | Critical | Highest | `--error` (danger) | `IconCriticalAlert.vue`: Lucide `diamond` with the `circle-alert` exclamation mark inside |
   | High | High | `--warning` | Lucide `chevron-up` |
   | Medium | Medium | `--success` | Lucide `equal` |
   | Low | Low | `--info` | Lucide `chevron-down` |
   | Trivial | Lowest | `--secondary` (muted gray) | Lucide `circle-small` |

2. [ ] `IconCriticalAlert.vue` is a 24 by 24 stroke icon in `web/src/components/icons/`, in the same form as the other Lucide icons there (`class="i"`, `stroke="currentColor"`, `aria-hidden="true"`), with a header comment naming the two Lucide sources it combines. Its paths are the `diamond` outline and the `circle-alert` exclamation mark unchanged (`M12 8v4` and `M12 16h.01`).
3. [ ] The icon replaces the square everywhere a priority is marked: the board card (`KanbanCard.vue`), the drawer's priority field (`TicketMeta.vue`), the priority menu (`DropMenu.vue` through `PriorityMark.vue`), the New ticket modal's priority field and the board's priority filter.
4. [ ] The per-level overrides in `KanbanCard.vue` and `DropMenu.vue` (`.prio.highest`, `.prio.lowest`) are removed, since every level has its color from one place.
5. [ ] Every icon, and the card's priority label where it is drawn in the same color, passes WCAG contrast in both themes: at least 3:1 for the icon (non-text graphic) and 4.5:1 for the label text, measured against `--surface`, `--bg`, `--surface-2` and `--hover`. A Vitest test reads the token values from `imago-tokens.css` and asserts these ratios for both themes, so a token change that breaks contrast fails the suite.
6. [ ] The light theme's contextual tokens in `web/src/styles/imago-tokens.css` are darkened so label text passes 4.5:1 on `--hover` (#e8e8e8) as well: `--error` #c12e2e, `--success` #0a764f, `--info` #386a9e, `--secondary` #5d6974 (from #cd3131, #0a7a51, #3a6ea5 and #5f6b76). `--warning` and the dark theme already pass and stay as they are.
7. [ ] The priorities are Critical, High, Medium, Low and Trivial in every interface: validation in `internal/domain` (`validate.go`, `priority.go`), the `--priority` help and checks of `diskette new` and `diskette edit`, the `list` query (`priority=Critical`), the MCP tool schemas, `/api/v1`, and the board's menus, filters and sort (`useFieldMenus.js`, `useBoardView.js`). The table's `P` column ranks Critical 1 to Trivial 5.
8. [ ] A ticket file that still says Highest or Lowest reads as Critical or Trivial (rank, filters, the board), `diskette check` reports it, and `diskette doctor --fix` rewrites it to the new name. A write that names Highest or Lowest is refused with a hint naming the new value.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Unchanged

#### Accessibility

Each icon is `aria-hidden`; the level is named by the visible label or by the control's accessible name, as today. Shape and color both carry the level, so color is never the only cue. Contrast as in criterion 5, in both themes. Nothing animates.

#### Components and styling

New: `IconCriticalAlert.vue`, plus the Lucide `IconChevronUp.vue`, `IconEqual.vue` and `IconCircleSmall.vue` in `web/src/components/icons/` (`IconChevronDown.vue` exists). `PriorityMark.vue` maps a level to its icon and color token and stays the one component that draws a priority; `KanbanCard.vue` uses it in place of the `.prio` square. Reuses Gesso's contextual tokens (`--error`, `--warning`, `--success`, `--info`, `--secondary`). Mockup under this ticket's `progress/mockup/`, approved by the user before the Vue work starts: the five icons at card, drawer and menu size, in both themes, with each contrast ratio printed beside it.

#### Responsive layout

At 1440 px and at 390 px the icon takes the square's place at the same size in the card, the drawer and the menus, with no sideways page scroll.

#### Read-only board

The same icons for a viewer without write access; the priority field is read-only as today.

#### Empty, loading and error states

A ticket with no priority (a hand-written file) shows no icon, as it shows no square today. No toasts change.

#### Live updates

A priority changed from the CLI, an agent or another browser redraws the card and the drawer with the new icon on the next live update, as the square does today.

#### CLI, MCP and API parity

The rename applies to the CLI, MCP and `/api/v1` alike, as criteria 7 and 8 say. The icons are browser only.

#### Documentation

The `--priority` help of `diskette new` and `diskette edit`, and the MCP tool schema descriptions, list Critical, High, Medium, Low or Trivial.

### Out of Scope

- Changing Gesso's `.prio` class itself.

### Additional Information

- Requested on 2026-11-01. Mockup approved on 2026-11-02, with the plain critical icon, the darker light tokens, and Critical and Trivial as the names everywhere.
- Lucide sources: https://lucide.dev/icons/diamond, https://lucide.dev/icons/circle-alert, https://lucide.dev/icons/chevron-up, https://lucide.dev/icons/equal, https://lucide.dev/icons/chevron-down, https://lucide.dev/icons/circle-small.
- Related: DEV-0059 (the menu tick moves to the right, so the priority icon stays visible on the chosen row).
