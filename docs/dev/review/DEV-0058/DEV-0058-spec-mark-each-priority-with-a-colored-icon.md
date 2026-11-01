# Mark each priority with a colored icon and rename Highest and Lowest

**Code:** DEV-0058 · **Date:** 2026-11-02 · **Ticket:** [DEV-0058-ticket-mark-each-priority-with-a-colored-icon.md](DEV-0058-ticket-mark-each-priority-with-a-colored-icon.md) · **Mockup:** [progress/mockup/index.html](progress/mockup/index.html)

## Summary

Each priority is drawn as a Lucide icon in its own contextual color in place of the 8 px square: the board card, the drawer's priority field, the priority menu, the New ticket modal's priority field and the board's priority filter. The top and bottom levels are renamed from Highest and Lowest to Critical and Trivial in every interface. Files that still say Highest or Lowest keep working: they read as the new names, `diskette check` reports them, `diskette doctor --fix` rewrites them, and a write that names the old names is refused with a hint. DEV-0059 follows and moves the menu tick to the right end of the row; this ticket leaves the menu's row layout alone.

## Decisions

The user approved the design against the mockup on 2026-11-02. These are the decisions recorded in the ticket and the mockup review, followed by the choices this spec makes where the code leaves room.

From the ticket and the mockup review:

- The levels, colors and icons are Critical (`--error`, `IconCriticalAlert`), High (`--warning`, `chevron-up`), Medium (`--success`, `equal`), Low (`--info`, `chevron-down`) and Trivial (`--secondary`, `circle-small`).
- The critical icon is the "Plain" variant: Lucide's `diamond` outline (`M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41l-7.59-7.59a2.41 2.41 0 0 0-3.41 0Z`) with the exclamation mark of `circle-alert` (`M12 8v4` and `M12 16h.01`) unchanged inside it.
- Icon sizes follow the mockup: 14 px on the card, 16 px in the drawer's field and the New ticket field, 15 px in the menu. The card's label takes the icon's color; the drawer's value stays in the text color; the menu's label stays in the text color.
- The light theme's contextual tokens are darkened so label text passes 4.5:1 on `--hover`: `--error` #c12e2e, `--success` #0a764f, `--info` #386a9e, `--secondary` #5d6974. `--warning` and the dark theme already pass.
- Critical and Trivial are the stored names, written in the files, accepted by the CLI, MCP and `/api/v1`, and listed in every menu.
- No settings entry, shortcut, context menu entry or keyboard navigation change. Icons are browser only.

Choices made here, grounded in the code:

- A file that says Highest or Lowest is read as Critical or Trivial at one place, `store.Ticket.API` (`internal/store/ticket.go:44`), through a new `store.CanonicalPriority`. Every reader (the index, `show`, `list`, the board, MCP and `/api/v1`) gets the ticket from that function, so none of them needs its own mapping. `domain.Rank` also maps the old names, for a caller that holds a raw value.
- The index stores the priority it read, so its schema version goes from 4 to 5 (`internal/index/index.go:23`). A clone upgrading rebuilds its index on the first run (`isRebuildable`, `index.go:114`) and the stored Highest rows are read again as Critical.
- A `priority=Highest` or `priority=Lowest` term in the `list` query (`internal/index/query.go:27`) selects Critical or Trivial, so a saved habit or script keeps matching.
- `check` and `doctor` get one new kind, `priority`, in `health.Kinds` (`internal/health/health.go:24`), found by a new scan step and repaired by a new `--fix` step that rewrites the one frontmatter field in place. It is a repair with one right answer, as the split, sequence, duplicate and link repairs are, so it joins the `Fix` list at `internal/health/fix.go:25`. The file's `updated` stamp is left as it was, since the repair is not an edit by anyone.
- The refusal reuses the `fail.Validation` error that `invalid` builds (`internal/domain/validate.go:15-17`): the message is the usual `priority "Highest" is not valid` and the hint is `use Critical`. `fail.Suggest` cannot supply this hint, because Highest is nearer to High than to Critical.
- `PriorityMark.vue` becomes the one place that maps a level to its icon and color. The mapping is data in a new `usePriorityMark` composable (`local/composable-shape` allows one `useX` export per file and `local/no-littering` keeps functions out of component scripts). The component takes an optional `label`, so the card draws the icon and the colored label from one component.
- The icon's size is the CSS custom property `--priority-size` (16 px by default), set by the card (14 px) and the menu (15 px). This keeps one component with three sizes and no size prop.
- `.prio` from Gesso is no longer used for priorities. Its rules in `imago-components.css` stay, as the ticket's Out of Scope says.
- The New ticket modal's priority trigger and the filter menu's Priority rows gain the mark, since the ticket lists them. The filter's rows get it through a `prio` field on the option, the field the menu items already use.
- The light tokens file is described as "copied verbatim from Gesso v13"; its first comment gains a line saying four light tokens differ and which test guards them.

## Design

### Names, reads and refusals (Go)

`store.RenamedPriorities` is `{"Highest": "Critical", "Lowest": "Trivial"}` and `store.CanonicalPriority(value)` returns the new name for an old one and the value itself otherwise. `domain` keeps its own list of the five current names (`validate.go:13`) and its `ranks` map (`priority.go:3`), Critical 1 to Trivial 5, and `checkPriority` accepts only the current five. A value in `store.RenamedPriorities` is refused with the hint `use <new name>`; any other bad value keeps the nearest-match hint.

The `--priority` help of `new` and `edit` (`internal/cli/new.go:41`, `internal/cli/edit.go:90`) and the two MCP schema descriptions (`internal/mcpserver/tools.go:60,76`) read "Critical, High, Medium, Low or Trivial". `/api/v1` has no schema text; its create and update routes go through `checkPriority`, so they refuse the old names the same way.

### check and doctor

The scan step `priorities` walks the parsed ticket files in path order, as `references` does (`internal/health/health.go:267`), and for each whose `priority` is a key of `store.RenamedPriorities` adds a `priority` problem: the ticket's code, the file as its one path, and the message `Highest is now Critical`. `check` prints `priority  ABC-0005  Highest is now Critical` and exits 1; `doctor` prints the same. `doctor --fix` runs `renamePriority` on the file, which reads it, sets the field, writes it back through `store.Write` with the hash it read, and reports `Highest rewritten to Critical`, printed as `fixed priority  ABC-0005  Highest rewritten to Critical`. A trailing comment on the field and every other field are kept, because `Doc.Set` edits the scalar in place (`internal/store/doc.go:188`).

### The mark (web)

`usePriorityMark(level)` takes a priority in any letter case (a value, ref or getter) and returns `{ icon, tone }`: the icon component for the level (`IconCriticalAlert`, `IconChevronUp`, `IconEqual`, `IconChevronDown`, `IconCircleSmall`) and its lowercase name as the tone, or `null` and `''` for a missing or unknown level. `PriorityMark.vue` renders nothing without an icon, otherwise a `dk-priority-mark` span holding the icon (`dk-priority-icon`, `--priority-size` wide and high) and, when `label` is given, the label (`dk-priority-label`, `--fs-xs`, weight 600) in the same color. Its scoped rules map each tone to its token: `error`, `warning`, `success`, `info`, `secondary`. The icons stay `aria-hidden`; the visible label or the control's accessible name names the level, as today.

Where the mark is drawn: `KanbanCard.vue` (icon and label), `TicketMeta.vue` (the icon in the field's slot, the value in the text color), `DropMenu.vue` (a menu item with `prio`, now including the filter menu's Priority rows), and `NewTicketModal.vue` (the trigger of the priority field). A ticket with no priority draws nothing.

### Contrast

A Vitest test reads `imago-tokens.css`, takes the declarations of the light block, the `:root[data-theme="dark"]` block and the `:root:not([data-theme="light"])` block inside the media query, and asserts for each of the five tokens against `--surface`, `--bg`, `--surface-2` and `--hover`: at least 3:1 as an icon and 4.5:1 as label text, by the WCAG relative-luminance formula. The measured ratios (computed from the approved hex values) are 4.58 to 5.68 in the light theme and 4.57 to 7.77 in the dark theme, all at or above 4.5.

## Acceptance Criteria

1. Each priority draws its icon in its contextual Gesso color token: Critical `IconCriticalAlert` on `--error`, High `chevron-up` on `--warning`, Medium `equal` on `--success`, Low `chevron-down` on `--info`, Trivial `circle-small` on `--secondary`.
2. `IconCriticalAlert.vue` is a 24 by 24 stroke icon in `web/src/components/icons/` in the form of the other Lucide icons there, with a header comment naming the two Lucide sources, and its paths are the `diamond` outline and the `circle-alert` exclamation mark unchanged.
3. The icon replaces the square on the board card, the drawer's priority field, the priority menu, the New ticket modal's priority field and the board's priority filter.
4. The `.prio.highest` and `.prio.lowest` overrides in `KanbanCard.vue` and `DropMenu.vue` are removed, so every level takes its color from `PriorityMark.vue`.
5. Every icon, and the card's priority label, passes WCAG contrast in both themes (3:1 for the icon, 4.5:1 for the label) against `--surface`, `--bg`, `--surface-2` and `--hover`, and a Vitest test reading the token file asserts it.
6. The light theme's `--error`, `--success`, `--info` and `--secondary` are #c12e2e, #0a764f, #386a9e and #5d6974.
7. The priorities are Critical, High, Medium, Low and Trivial in validation, the `--priority` help and checks of `new` and `edit`, the `list` query, the MCP tool schemas, `/api/v1`, and the board's menus, filters and sort. The table's `P` column ranks Critical 1 to Trivial 5.
8. A ticket file that says Highest or Lowest reads as Critical or Trivial, `diskette check` reports it, `diskette doctor --fix` rewrites it, and a write naming Highest or Lowest is refused with a hint naming the new value.

## Verification Plan

### VP-1: The five names in every interface (AC7)

- **Preconditions:** Go tests for the `store`, `domain`, `index`, `fail`, `cli`, `httpserver` and `mcpserver` packages; a scratch project made with `diskette init --key ABC`; the web Vitest suite.
- **Expectations:** `diskette new 'A' --priority Critical` and `--priority Trivial` write `priority: Critical` and `priority: Trivial`; `diskette list priority=Critical` finds the first; the `P` column reads 1 for Critical and 5 for Trivial; `diskette new --help` and `diskette edit --help` list "Critical, High, Medium, Low or Trivial"; the MCP tool schemas say the same; the priority menu, the filter and the sort on the board use the five names, with Critical first.
- **Verified when:** `go test ./...` and `npm test` pass and the Manual steps show the names in the CLI and on the board.

### VP-2: Files with the old names (AC8)

- **Preconditions:** Go tests for `store`, `health`, `domain`, `index`, `cli`, `httpserver`; a scratch project holding a hand-written ticket with `priority: Highest` and another with `priority: Lowest`.
- **Expectations:** `diskette show`, `diskette list priority=Critical` and the board treat them as Critical and Trivial; `diskette check` prints `priority  ABC-0005  Highest is now Critical` and exits 1; `diskette edit ABC-0005 --priority Highest` and a `POST` or `PATCH` naming Highest or Lowest fail with exit code 2 or status 422 and the hint `use Critical` or `use Trivial`; `diskette doctor --fix` prints `fixed priority  ABC-0005  Highest rewritten to Critical`, the file then says `priority: Critical` with its other fields and comments unchanged, and `diskette check` prints `no problems`.
- **Verified when:** the Go tests, the `doctor.txtar` and `edit.txtar` scripts and the Manual steps pass.

### VP-3: The icons on every surface (AC1 to AC4)

- **Preconditions:** the web Vitest suite; `diskette serve` on a scratch project with one ticket per level and one ticket with no priority; headless Chrome at 1440 px and at 390 px.
- **Expectations:** the card, the drawer's field, the priority menu, the New ticket modal's priority field and the Priority filter menu each show the level's icon in its token color and no 8 px square; Critical shows the diamond with the exclamation mark; the card's label has the icon's color; the drawer's value and the menu's label have the text color; the ticket with no priority shows no icon; no sideways scroll at 390 px; `KanbanCard.vue` and `DropMenu.vue` contain no `.prio.highest` or `.prio.lowest` rule; `IconCriticalAlert.vue` passes `npm run lint` (its icon-shape rule) and holds the three paths of the approved icon.
- **Verified when:** the unit tests, `npm run lint` and the Manual steps pass.

### VP-4: Contrast and tokens (AC5, AC6)

- **Preconditions:** the web Vitest suite and `web/src/styles/imago-tokens.css`.
- **Expectations:** the contrast test passes for all five tokens on the four surfaces in the light theme and in both dark blocks; the four light tokens hold the values of AC6; reverting one of them to its old value fails the test.
- **Verified when:** `npm test` passes and the test fails for a light token set back to #cd3131.
