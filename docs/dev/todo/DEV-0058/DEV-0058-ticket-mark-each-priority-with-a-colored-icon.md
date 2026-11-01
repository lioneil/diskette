---
title: Mark each priority with a colored icon
type: feature
priority: Medium
reporter: lioneil
points: 3
sprint: SPRINT-0002
created: 2026-11-01T23:49:06+08:00
updated: 2026-11-01T23:49:57+08:00
---

Replace the priority square with a Lucide icon in the priority's contextual color, so each level reads at a glance by its shape and its color. The highest level gets a new combined icon, `IconCriticalAlert.vue`: Lucide's `diamond` with the exclamation mark from `circle-alert` inside it.

### Need / Pain / Gain

Today every priority is the same 8 px square from Gesso's `.prio` class, told apart only by color, and only Highest and Lowest have a color of their own (`KanbanCard.vue` and `DropMenu.vue` paint those two). A square says nothing about direction, and a reader who cannot tell the colors apart cannot tell the levels apart. Issue trackers mark priority with arrows or chevrons for this reason. A distinct icon per level, in a color that matches its urgency, makes the card, the drawer and the menus readable by shape alone.

### Business Value

Triage gets faster: the urgent tickets on a crowded board stand out by shape and color, and the board stays readable for color-blind users.

### User Story

As someone scanning the board, I want each priority to show its own icon in its own color, so that I can pick out the urgent tickets without reading each label.

### Acceptance Criteria

1. [ ] Each priority draws its icon in its contextual Gesso color token:

   | Priority (in the files) | Shown as | Color token | Icon |
   | --- | --- | --- | --- |
   | Highest | critical | `--error` (danger) | `IconCriticalAlert.vue`: Lucide `diamond` with the `circle-alert` exclamation mark inside |
   | High | high | `--warning` | Lucide `chevron-up` |
   | Medium | medium | `--success` | Lucide `equal` |
   | Low | low | `--info` | Lucide `chevron-down` |
   | Lowest | trivial | `--secondary` (muted gray) | Lucide `circle-small` |

2. [ ] `IconCriticalAlert.vue` is a 24 by 24 stroke icon in `web/src/components/icons/`, in the same form as the other Lucide icons there (`class="i"`, `stroke="currentColor"`, `aria-hidden="true"`), with a header comment naming the two Lucide sources it combines. The exclamation mark is centered in the diamond and reads at the board's icon size.
3. [ ] The icon replaces the square everywhere a priority is marked: the board card (`KanbanCard.vue`), the drawer's priority field (`TicketMeta.vue`), the priority menu (`DropMenu.vue` through `PriorityMark.vue`), the New ticket modal's priority field and the board's priority filter.
4. [ ] The per-level overrides in `KanbanCard.vue` and `DropMenu.vue` (`.prio.highest`, `.prio.lowest`) are removed, since every level has its color from one place.
5. [ ] Every icon, and the card's priority label where it is drawn in the same color, passes WCAG contrast in both themes: at least 3:1 for the icon (non-text graphic) and 4.5:1 for the label text, measured against `--surface`, `--bg`, `--surface-2` and `--hover`. A Vitest test reads the token values from `imago-tokens.css` and asserts these ratios for both themes, so a token change that breaks contrast fails the suite. Measured on 2026-11-01 against `--surface`: light 5.15 to 5.65, dark 5.16 to 7.11; the test also covers the darker surfaces, where any token that misses is adjusted in this ticket.
6. [ ] The priority names in the files, the CLI, MCP and the API stay Highest, High, Medium, Low and Lowest; only the board's mark changes.

### Feature checklist

#### Settings entry

N/A: the icons are the board's look for priority, with nothing to configure.

#### Keyboard shortcut

N/A: no new action. The priority field keeps its existing shortcut in the drawer.

#### Context menu entry

N/A: no new action. The card context menu (DEV-0037), when it lists priorities, uses the same icons through `PriorityMark.vue`.

#### Keyboard navigation

Unchanged: the priority menu, the drawer field and the filter keep their Tab order and arrow keys. The icon is decoration inside controls that already work from the keyboard.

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

Browser only: the change is how the board draws a priority. The CLI, MCP and `/api/v1` keep the priority names.

#### Documentation

N/A: no `--help`, README or wiki text describes the priority square.

### Out of Scope

- Renaming the priority levels in the files, the CLI or the API to Critical and Trivial.
- Changing Gesso's `.prio` class itself.

### Additional Information

- Requested on 2026-11-01. The request names the levels critical, high, medium, low and trivial; this ticket maps them onto the stored Highest to Lowest.
- Lucide sources: https://lucide.dev/icons/diamond, https://lucide.dev/icons/circle-alert, https://lucide.dev/icons/chevron-up, https://lucide.dev/icons/equal, https://lucide.dev/icons/chevron-down, https://lucide.dev/icons/circle-small.
- Related: DEV-0059 (the menu tick moves to the right, so the priority icon stays visible on the chosen row).
