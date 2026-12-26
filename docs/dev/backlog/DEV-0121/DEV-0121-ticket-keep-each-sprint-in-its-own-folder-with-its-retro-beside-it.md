---
title: Keep each sprint in its own folder with its retro beside it
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
points: 5
created: 2026-11-05T02:18:33+08:00
updated: 2026-11-05T02:44:46+08:00
rank: 72704
---

Each sprint gets a folder of its own under `docs/dev/sprints/`, holding the sprint file and its retro as a separate dated file, the way each ticket has its folder. Requested by the user on 2026-11-05, while closing SPRINT-0002.

### Need / Pain / Gain

Sprints are flat files today, `docs/dev/sprints/<code>-<slug>.md` (`internal/store/sprint.go`, `SprintFileName`), and the retro is a `## Retro` heading at the end of the sprint body. The slug stays from the sprint's first name: `SPRINT-0003-a-tidier-ticket-drawer.md` holds "Style guide migration", and the Sprint 4 and Sprint 5 files are both named `planning-page-polish`. The retro has no command and is written by hand into the sprint file.

### Business Value

A sprint's documents stay together and findable by code, its file name always says what the sprint is, and the retro becomes a document of its own with a date.

### User Story

As a team member, I want each sprint in its own folder with its retro beside it, so I can find a sprint's plan and its retro in one place.

### Acceptance Criteria

1. [ ] A sprint is stored as `docs/dev/sprints/SPRINT-0003/SPRINT-0003-<short-subject>.md`, where the short subject is the slug of the sprint's name. `diskette sprint new` creates the folder and the file.
2. [ ] Renaming a sprint still renames its file to the new slug (DEV-0290) once the file is in its folder, and the folder and the retro files keep their names.
3. [ ] A retro is optional. When a sprint has one, it is a file in the sprint's folder, `SPRINT-0003-retro-YYYY-MM-DD.md`, dated the day it is held. A command writes it from a body file (for example `diskette sprint retro SPRINT-0003 --body-file retro.md`), and the sprint file has no `## Retro` heading.
4. [ ] `diskette doctor --fix` moves each flat sprint file into its folder, renames it to its current name's slug, and moves a non-empty `## Retro` section into a retro file dated the sprint's end or completion day; `diskette check` reports a flat sprint file.
5. [ ] Every reader of sprints (the CLI, the API, MCP, the board and `diskette import`) finds sprints in the new layout, and the sprint's API record names its retro files.

### Feature checklist

#### Settings entry

N/A: the layout is fixed.

#### Keyboard shortcut

N/A.

#### Context menu entry

N/A.

#### Keyboard navigation

Unchanged.

#### Accessibility

Unchanged.

#### Components and styling

N/A: no board UI change.

#### Responsive layout

Unchanged.

#### Read-only board

Unchanged: a viewer reads sprints as before.

#### Empty, loading and error states

A sprint with no retro has no retro file. `diskette sprint retro` on an unknown sprint, or with an empty body, fails with a message naming the problem.

#### Live updates

The watcher sees a sprint file, or a retro file, written in its folder and refreshes the Planning page as it does for a flat file today.

#### CLI, MCP and API parity

`diskette sprint retro`, a matching MCP tool and a `/api/v1` route write the retro; `sprint show` and the API list the retro files.

#### Bulk operations

N/A.

#### Documentation

The README's layout section, `diskette sprint --help`, and the wiki page on the file layout.

### Out of Scope

- Showing or editing the retro on the board.
- Several documents per sprint beyond the sprint file and its retros.

### Additional Information

- SPRINT-0002's retro, held on 2026-11-05, is in its `## Retro` section today and becomes `SPRINT-0002-retro-2026-11-05.md` in the migration.
