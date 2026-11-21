---
title: File tickets as stories, beside features, tasks, bugs and epics
type: feature
priority: Medium
reporter: lioneil
labels: [web, cli]
points: 3
created: 2026-11-07T01:08:17+08:00
updated: 2026-11-07T01:08:17+08:00
rank: 141312
---

Add `story` as a ticket type beside `feature`, `task`, `bug` and `epic`, so a team that works in Scrum or Kanban can file user stories under epics the way Jira and similar trackers do. Requested by the user on 2026-11-07: the tracker goes to full parity with Agile and Kanban workflows, whether or not this repository uses every part.

### Need / Pain / Gain

The types are `feature`, `task`, `bug` and `epic` (`internal/config/config.go`, `Default`'s `Types`). A team that plans in user stories has no type for them and files them as features, which mixes product stories with other feature work and hides them from a type filter. The list is also written out in five places: the config default, the `--type` help in `internal/cli/new.go` and `internal/cli/edit.go`, the MCP tool schemas in `internal/mcpserver/tools.go` (`Type` on the create and edit inputs), and the web board's `TYPES` in `web/src/composables/useFieldMenus.js`. The board's list ignores `.diskette/config.yml`, so a type a project adds to its config cannot be picked on the board.

### Business Value

Teams coming from Jira, Linear or Azure Boards find the type they plan with, and the story points, sprints and epics already in Diskette read as one Agile workflow.

### User Story

As a team member who plans work as user stories, I want to file a ticket as a story under an epic, from the CLI, an agent or the board, so that stories are counted, filtered and drawn apart from features, tasks and bugs.

### Acceptance Criteria

- `diskette new "Title" --type story` creates a story, and `diskette edit CODE --type story` turns a ticket into one; `--help` for both lists `feature, story, task, bug or epic`.
- A story takes an epic as its parent, as a feature, task or bug does; a story cannot be a parent.
- A new project's `.diskette/config.yml` lists `story` among its types.
- An existing project whose config predates `story` can file stories after one documented step (see Open questions).
- The MCP create and edit tools accept `story`, and their schema text names it.
- `POST /api/v1/tickets` and the ticket edit route accept `type: story`.
- The board draws a story with its own type glyph and color on the kanban card, the Planning row, the ticket drawer, ticket links and the command palette.
- The board's type menus (the drawer's Type field and the New ticket modal) offer the types the project's config lists, in the config's order, so `story` appears where the config has it and a type the config drops is not offered.
- `diskette list type=story` and the board's filters find stories.

### Feature checklist

#### Settings entry

N/A. The type list is `types:` in `.diskette/config.yml`, which this ticket extends; the Settings modal has no type list.

#### Keyboard shortcut

N/A. Choosing a type is a menu pick in the existing Type menus.

#### Context menu entry

Unchanged. A card context menu does not exist yet (DEV-0037); when it adds a type submenu, it reads the same config list.

#### Keyboard navigation

Unchanged. `story` is one more row in the existing Type menus, reached with the arrow keys like the others.

#### Accessibility

The story glyph is decorative beside the type's name wherever the name is shown; where the glyph stands alone (the card), its accessible name reads "Story" as the other types' names do. The glyph color meets 3:1 against the card and drawer surfaces in both themes.

#### Components and styling

`TypeGlyph.vue` gains a story icon and color. Proposed: a bookmark icon (a new `IconBookmark.vue` from the Lucide set the other icons come from) in a color from the existing `--viz-*` palette that is distinct from feature green, task blue, bug red and epic purple. The mockup of the glyph on a card, a Planning row and the drawer header, in both themes, is approved by the user before the UI is built.

#### Responsive layout

Unchanged. The glyph has the size of the other type glyphs at 1440 px and 390 px.

#### Read-only board

A viewer with `can_write` false sees story glyphs and cannot change a type, as for every type today; the server refuses a type change from that viewer.

#### Empty, loading and error states

A type outside the project's config is refused by the existing `checkType` in `internal/domain/validate.go`, whose message lists the config's types, so it names `story` with no change; the CLI, MCP and the API share it. A type change on the board shows the existing type-change toast with "story".

#### Live updates

Unchanged. A type change from the CLI or an agent redraws the glyph through the existing ticket events.

#### CLI, MCP and API parity

`diskette new --type story`, `diskette edit --type story` and `diskette list type=story`; the MCP create and edit tools' `type`; `POST /api/v1/tickets` and the edit route. The board reads the type list from the project config it already loads, so all four read one list.

#### Bulk operations

N/A. Changing the type of several selected tickets is a bulk action for the Planning page's selection tickets (DEV-0088 to DEV-0090); whichever adds it reads the config's type list and so offers `story`.

#### Documentation

The `--type` help of `new` and `edit`; the MCP tool descriptions; the README's ticket types; a wiki page on the types and their parent rules if the README has no room for it.

### Out of Scope

- A sub-task type, or tickets other than epics acting as parents (a story parenting its tasks).
- Workflow differences per type, such as a column set only stories use.
- Renaming or removing the existing types.

### Open questions

- How an existing project's config gains `story`. Proposed: `diskette doctor --fix` adds a missing built-in type to the end of `types:`, because the built-in list has one right answer; a project that removed a type on purpose keeps it removed by listing it under a new `retired_types:` key. Alternative: the README tells users to add `story` by hand.
- The story glyph's icon and color, settled with the mockup.

### Additional Information

The parent rule is `checkParent` in `internal/domain/validate.go`, which already lets any non-epic type take an epic parent, so a story needs no change there. The type check is `Config.HasType` in `internal/config/config.go`.
