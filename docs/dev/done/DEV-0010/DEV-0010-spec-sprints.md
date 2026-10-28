# Sprints

**Code:** DEV-0010
**Date:** 2026-10-28

## Problem

The [DEV-0001 spec](../../in-progress/DEV-0001/DEV-0001-spec-diskette.md) promises sprints: a sprint is planned, started with a committed snapshot, changes scope while it runs, and completes by moving its unresolved tickets on. Diskette has none of it yet. Tickets have no `sprint:` field, there are no sprint files, and no command plans, starts or completes a sprint. The web board's burndown and velocity (DEV-0004) need the snapshot and the scope log this ticket records.

## Goal

Sprints can be created, started, filled, emptied and completed from the CLI. Each sprint is a markdown file under `<root>/sprints/` that holds its committed snapshot, a log of every scope change made while it was active (hand edits of a ticket's `sprint:` field included), and on completion the completed and moved tickets.

## Design

### The ticket's sprint field

A ticket joins a sprint through `sprint: SPRINT-0003` in its frontmatter.

- `new --sprint SPRINT`, `edit --sprint SPRINT` and `sprint add` set it; `edit --sprint ""` and `sprint remove` clear it. Setting or clearing it stamps `updated`.
- The value must name an existing sprint that is not closed, else exit 2 with the nearest sprint code as the hint. A ticket whose sprint is closed keeps it: changing or clearing that field exits 2 with `<SPRINT> is closed`.
- Wherever a command takes a sprint, `current` names the active sprint. With no active sprint it exits 2 with `no active sprint` and the hint `run diskette sprint start SPRINT`.
- The index stores the field in a `sprint` column of `tickets`, so the schema version goes to 4 and existing indexes are rebuilt. `list` accepts `sprint=SPRINT` and `sprint=current` like its other keys. `show` prints a `sprint` row, and the ticket JSON gains `sprint` (left out when empty).

### Sprint files

A sprint is the file `<root>/sprints/SPRINT-<NNNN>-<slug>.md`, the slug made from its name like a ticket's. Its number is one more than the highest sprint number in the folder, read under the lock; the folder name `sprints` is already reserved, so it never collides with a column. Sprint files are read from disk on each call and are not indexed.

```yaml
name: Checkout polish
state: active              # planned, active or closed
start: 2026-11-02
end: 2026-11-15
committed:
  - { code: DEV-0001, points: 3 }
added:
  - { code: DEV-0007, points: 2, at: '2026-11-04T10:12:00+08:00' }
removed:
  - { code: DEV-0001, points: 3, at: '2026-11-05T09:00:00+08:00' }
closed: 2026-11-15T17:30:00+08:00
completed:
  - { code: DEV-0007, points: 2 }
moved:
  - { code: DEV-0002, points: 5, to: SPRINT-0004 }
```

`start` and `end` are `YYYY-MM-DD` dates, and `end` may not be before `start`. `points` is left out of an entry when the ticket has none and counts as 0 in every sum. The body is `## Goal`, the goal text, then `## Retro`. Fields are edited through the same node API as tickets, so hand-written comments and unknown keys survive.

### Commands

| Command | Does | Prints |
|---|---|---|
| `sprint new NAME [--goal TEXT] [--start DATE] [--end DATE]` | Writes a planned sprint. | `<code>\t<path>` |
| `sprint start SPRINT` | Refuses unless the sprint is planned and no other sprint is active. Sets `state: active`, sets `start` to today when unset and `end` to `start` plus 13 days (two weeks, both ends counted) when unset, and writes `committed` from the tickets in the sprint, sorted by code. | `started <code>, <N> points committed` |
| `sprint add SPRINT CODE...` | Sets each ticket's `sprint:`. A ticket already in that sprint is left alone. | `added <codes> to <sprint>` |
| `sprint remove CODE...` | Clears each ticket's `sprint:`. A ticket with no sprint is left alone. | `removed <codes> from their sprint` |
| `sprint complete SPRINT` | See below. | `completed <code>: <N> points done, <M> tickets moved to <next or the backlog>`, or `completed <code>: <N> points done, no tickets moved` |
| `sprint list` | Every sprint, by code. | Table `CODE  STATE  START  END  POINTS  NAME` |
| `sprint show SPRINT` | One sprint. | Field rows, then the goal, then a ticket table like `list` |

Counts in this output read `1 ticket` and `1 point` in the singular. `POINTS` in `sprint list` is `<done>/<scope>`: for a closed sprint the completed points over completed plus moved points, otherwise the points of the resolved tickets in the sprint over the points of every ticket in it. `sprint show` prints rows for `code`, `name`, `state`, `start`, `end`, `closed`, `points` (`<done>/<scope>`), `committed`, `added`, `removed`, `completed` and `moved` (each `<N> tickets, <P> points`, a row with no entries left out) and `path`, then the sprint file's body, then the tickets in the sprint. Every command takes `--json`: `sprint remove` prints the changed tickets, the other write commands print the sprint, `list` prints an array of sprints, and `show` prints the sprint with its `body` and a `tickets` array.

Each code given to `sprint add` or `sprint remove` must exist, and the command checks every code before writing any ticket. Adding to or removing from a closed sprint exits 2 with `<SPRINT> is closed`.

### Scope log

While a sprint is active, its log records every change to its membership, however the change was made. Diskette keeps the log in step with the tickets by reconciling the two:

1. A code is a logged member when the number of times it appears in `committed` and `added` is greater than the number of times it appears in `removed`.
2. The actual members are the indexed tickets whose `sprint:` names the sprint, in any column.
3. Each actual member missing from the log gets an `added` entry, and each logged member no longer actual gets a `removed` entry. `points` is the ticket's points now (for a deleted ticket, its points in its last `committed` or `added` entry), and `at` is the ticket file's modification time, or now when the file is gone. New entries are appended in code order.

Reconciling writes the sprint file only when an entry is added. It runs under the lock at the end of every write (`mutate`) and of every `sprint` command, and `sprint complete` also runs it before closing the sprint. Because it compares the log with the files, a fresh clone, a rebuilt index or a `git pull` of a teammate's already logged change adds nothing, and a hand edit of `sprint:` is logged once, by the next command that reconciles. Planned and closed sprints are never reconciled. A `sprint:` naming a sprint that does not exist is left for DEV-0011's `doctor`.

### Completing a sprint

`sprint complete SPRINT` requires the sprint to be active. Under one lock it reconciles the log, then:

- records every resolved ticket in the sprint (column in `workflow.resolved`) in `completed`, and leaves their `sprint:` as is;
- picks the next sprint: the planned sprint with the lowest number. Each unresolved ticket's `sprint:` is set to it, or cleared when there is none, and the ticket stays in its column. Each is recorded in `moved` with `to` set to the next sprint's code, or left out when it went back to the backlog;
- sets `state: closed` and `closed:` to now.

The sprint file is written last, after the tickets. Completing does not start the next sprint.

### Packages

- `store`: a `Sprint` type that loads and writes a sprint file, with typed access to its entries.
- `index`: the `sprint` column and the `sprint` query key, which also lists a sprint's tickets.
- `domain`: `NewSprint`, `StartSprint`, `AddToSprint`, `RemoveFromSprint`, `CompleteSprint`, `Sprints`, `Sprint`, the `current` lookup, the `sprint` field on create and update, and `reconcile` called from `mutate`.
- `api`: `Sprint` (`code`, `name`, `state`, `start`, `end`, `closed`, `goal`, `committed`, `added`, `removed`, `completed`, `moved`, `done_points`, `scope_points`, `path`, and `body` and `tickets` on `show`), `SprintEntry` (`code`, `points`, `at`, `to`), and `sprint` on `Ticket`.
- `cli`: the `sprint` command group, `--sprint` on `new` and `edit`, the `sprint` query key, and the `sprint` row in `show`.

## Testing

TDD, happy paths plus a test where one guards an invariant. Real temp directories and SQLite, no mocks.

- `store`: a sprint file round-trips its fields and entries and keeps a hand-written comment.
- `index`: the `sprint` column and the `sprint` query key.
- `domain`: numbering; one active sprint; the committed snapshot; reconcile logging a hand edit once, logging a removal of a deleted ticket, and adding nothing to a log that already matches; completion moving unresolved tickets to the next planned sprint, or clearing them when none is planned; a closed sprint refusing changes.
- `cli`: a `sprints.txtar` testscript drives the sprint cycle against the built binary.

## Out of scope

Burndown and velocity charts, sprint planning in the browser (DEV-0004); renaming, re-dating or deleting a sprint; reopening a closed sprint; logging points changes as scope changes; two branches minting the same sprint number (DEV-0011's `renumber`); the `sprint_current`, `sprint_add` and `sprint_remove` MCP tools (DEV-0003).

## Acceptance Criteria

1. `sprint new`, `start`, `add`, `remove`, `complete`, `list` and `show` manage sprint files under `<root>/sprints/`, and only one sprint can be active.
2. Starting a sprint records the committed snapshot; every later change to its membership, through `sprint add`, `sprint remove`, `--sprint` or a hand edit of `sprint:`, appears exactly once in its `added` or `removed` log.
3. Completing a sprint records the completed tickets and points, moves every unresolved ticket to the next planned sprint or clears its sprint when none is planned, and closes the sprint.
4. `list sprint=current` lists the active sprint's tickets.
5. The suite passes on Linux.

## Verification Plan

**VP-1: Sprint cycle (AC 1, AC 3, AC 4)**
- Preconditions: a built binary and an initialised temp git repo with four pointed tickets, two of them in a planned sprint S1, and a second planned sprint S2.
- Expectations: starting S1 snapshots its two tickets; resolving one and completing S1 moves the other to S2.
- Verified when: `sprint start S2` exits 2 while S1 is active; `list sprint=current` lists S1's tickets; after `sprint complete S1` the S1 file has `state: closed`, `completed` with the resolved ticket and its points, and `moved` with the other ticket and `to: SPRINT-0002`; that ticket carries `sprint: SPRINT-0002`; `sprint list` shows S1's points as done over scope.

**VP-2: Scope log (AC 2)**
- Preconditions: the same repo with S1 active and everything committed.
- Expectations: `sprint add`, `sprint remove`, `edit --sprint` and a hand edit of a ticket's `sprint:` field each change S1's log once.
- Verified when: after each change and a following `diskette sprint show S1`, the S1 file gains exactly one `added` or `removed` entry for that ticket, and running `sprint show S1` again, or reindexing by deleting `.diskette/state.sqlite`, adds none.

**VP-3: No next sprint (AC 3)**
- Preconditions: a repo with one active sprint, one unresolved ticket in it, and no planned sprint.
- Expectations: completing it returns the ticket to the backlog.
- Verified when: the ticket has no `sprint:` field and is still in its column, and the closed sprint's `moved` entry for it has no `to`.

**VP-4: Suite (AC 5)**
- Preconditions: the branch checked out.
- Expectations: the local checks the `ci` workflow runs.
- Verified when: `gofmt -l .` prints nothing, and `go vet ./...` and `go test -count=1 ./...` exit 0.
