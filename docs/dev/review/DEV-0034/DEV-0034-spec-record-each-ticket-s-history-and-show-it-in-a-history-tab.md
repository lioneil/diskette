# Record each ticket's history

Every change to a ticket leaves a small file in the project's `.diskette` folder that says what changed, when, by whom and through what. The ticket's Feature checklist holds the details, and this spec states the bar.

## Decisions

- **One file per change, in `.diskette/history/<code>/`.** Two branches that both change a ticket then merge without a conflict in the history, also when one of them moves the ticket. The options rejected are one growing file, where both branches add a line at the end, and a `history/` folder in the ticket's folder, which moves with its column. The user approved it on 2026-12-28.
- **A description edit records which sections changed.** The old and the new text stay out, because git has them and they would make the files large. The user approved it on 2026-12-28.
- **Comments and images are not recorded.** A comment has its own author and time, and an image shows up as a change of the section that names it.
- **The history explains the ticket's current values.** The first entry holds the values the ticket had when its history began, and each later entry holds what changed. Replaying them gives the values the ticket should have now. A ticket that differs was changed outside Diskette.
- **A branch switch or a pull is not a hand edit.** Git brings the ticket and its history together, so the replay still matches. A ticket with no history yet is compared with git: when its file is the one git has, nothing is recorded.
- **An entry has a uniform shape.** Every change is under `changes`, by field, and a move is a change of `column`. The example the user saw had `from` and `to` at the top of a move.
- **Place in a list, `updated` and `resolved` are not recorded.** A drag that only reorders cards writes no entry. `updated` and `resolved` follow from the other changes.
- **History begins with a ticket's next change.** An existing ticket gets its first entry then, dated with its `created` time. Writing one for every ticket at once would change hundreds of files on each branch.
- **A link that only follows a moved file is no change.** A move rewrites the paths of links in other tickets, so the folder part of a link is left out of the comparison.

## The file

An entry is the file `.diskette/history/<code>/<code>-history-<date>-<time>-<milliseconds>-<handle>.yml`. The time in the name is in UTC, and the handle is `unknown` for a change with no known author.

A new ticket:

```yaml
at: 2026-12-28T09:10:00.120+08:00
by: lioneil
via: cli
action: create
state:
  column: backlog
  title: Record each ticket's history
  type: feature
  priority: Medium
  points: 8
  body: {Goal: 3f1c9a0b, Acceptance Criteria: 77d0e1f2}
```

A move:

```yaml
at: 2026-12-28T09:14:02.511+08:00
by: lioneil
via: web
action: move
changes:
  column: {from: backlog, to: in-progress}
```

An edit:

```yaml
at: 2026-12-28T09:20:45.032+08:00
by: claude
via: mcp
action: edit
changes:
  priority: {from: Medium, to: High}
  assignee: {from: "", to: ada}
  labels: {from: [web], to: [web, api]}
  body: {Acceptance Criteria: 90ab12cd}
```

A new document:

```yaml
at: 2026-12-28T09:31:10.700+08:00
by: lioneil
via: cli
action: document
document: spec
```

`action` is `create`, `edit`, `move`, `renumber` or `document`. It is `move` when only the column changed. The recorded fields are `column`, `title`, `type`, `priority`, `assignee`, `reporter`, `labels`, `points`, `due`, `parent`, `sprint`, `blocks`, `relates`, `duplicates` and `body`. `body` maps each changed section to a fingerprint of its text, and to an empty string when the section is gone.

## User Stories

**US-1. As someone reading a ticket**, _I want each change recorded with who made it, when and through what_, **so that** _I can follow the ticket's development_. Where: this ticket.

**US-2. As someone who edits ticket files by hand**, _I want those changes recorded too_, **so that** _the history has no gaps_. Where: this ticket.

**US-3. As a member of a team that works on branches**, _I want the history to merge without conflicts and to stay true when I switch branches or pull_, **so that** _I can rely on it_. Where: this ticket.

**US-4. As someone with tickets from before this release**, _I want their history to begin without a migration_, **so that** _I only have to upgrade_. Where: this ticket.

**US-5. As someone reading a ticket on the board or in the terminal**, _I want to see its history_, **so that** _I need not open the files_. Where: sibling: Show a ticket's history in a History tab (DEV-0287).

## Acceptance Criteria

### Changes through Diskette

- AC-1: When a ticket is created, the domain shall write a `create` entry with the ticket's values. (US-1)
- AC-2: When a recorded field changes, the domain shall write one entry for that ticket and that command, with the old and the new value of each changed field. (US-1)
- AC-3: Each entry shall name the acting handle, the time, and `cli`, `web` or `mcp`. (US-1)
- AC-4: When a command changes several tickets, each changed ticket shall get its own entry, an epic that follows its tickets included. (US-1)
- AC-5: When a document is added to a ticket, the domain shall write a `document` entry with its kind. (US-1)
- AC-6: When a change leaves every recorded field as it was, no entry shall be written. (US-1)
- AC-7: When a ticket is renumbered, its history shall move to the folder of the new code, file names included, and get a `renumber` entry with the old and the new code. A ticket that leaves a code it shares with another ticket takes only its own `create` entry. A new or renumbered ticket shall take a code that has no history. (US-1)
- AC-8: When an entry cannot be written, the command shall fail with the reason. The ticket's change stays in its file, and the next command records it with no author. A `document` or `renumber` entry is written only by the command that made the change. (US-1)

### Changes by hand

- AC-9: When a ticket file or its folder was changed outside Diskette, the next command, or the running board, shall write one entry with the changed fields and with no `by` and no `via`. (US-2)
- AC-10: Seeing the same file again shall write nothing. (US-2)
- AC-11: When a hand edit and a command change the same ticket, the hand edit shall have its own entry, before the command's. (US-2)

### Git

- AC-12: When two clones change the same ticket and are merged, both clones' entries shall be kept with no conflict in the history files, also when one clone moved the ticket, and changes of different fields shall add no further entry. (US-3)
- AC-13: Switching branches, pulling and rebuilding the index shall write no entry when the history explains the ticket, or when a ticket with no history is the one git has. (US-3)
- AC-14: A new entry shall sort after the ticket's latest one, also when another clone's clock is ahead. (US-3)

### Existing tickets and reading

- AC-15: When a ticket with no history changes, it shall first get a `create` entry with its `created` time, its reporter, no `via`, and the values it had before the change. (US-4)
- AC-16: A history file that cannot be read shall be reported as a warning and skipped, and shall stop no command. (US-3)
- AC-17: Reading tickets shall never fail because an entry could not be written: the reason is a warning, and the change is recorded later. (US-2)
- AC-19: When a ticket is deleted with `--hard`, its history shall be removed with it, unless another ticket has the same code. (US-1)

## Design

The parts are in the plan. The board, the API, the CLI's output and MCP's tools do not change: showing the history is DEV-0287.

## Verification Plan

### VP-1: Changes through Diskette (covers AC-1 to AC-8, AC-19)
- **Preconditions:** a scratch project with a team, an epic with a ticket, and a served board.
- **Expectations:** each change through the CLI, the board's API and MCP leaves one entry for each ticket it changed.
- **Verified when:** the files match the spec's shapes for a create, an edit, a move, a link, a sprint change, an archive, a document and a renumber, a reorder writes nothing, and a history folder that cannot be written fails the command.

### VP-2: Changes by hand (covers AC-9, AC-10, AC-11, AC-17)
- **Preconditions:** the same project in git.
- **Expectations:** an edit in an editor is recorded once, without an author.
- **Verified when:** one entry appears after the next command and after the running board sees it, a second command adds none, and an edit by hand followed by a command on the same ticket gives two entries.

### VP-3: Git (covers AC-12, AC-13, AC-14, AC-16)
- **Preconditions:** two clones of a scratch project.
- **Expectations:** merging, switching and pulling keep a clean working tree.
- **Verified when:** both clones' entries are there after a merge, and `git status` is empty after a command that follows each switch, pull and reindex.

### VP-4: Existing tickets (covers AC-15)
- **Preconditions:** a project whose tickets have no history.
- **Expectations:** only a changed ticket gets one.
- **Verified when:** a list writes nothing, and an edit writes a `create` entry with the old values and an `edit` entry.

## Amendments

- 2026-12-27, implementation: AC-8, the entry of a new document or of a new code that cannot be written is not tried again, because no ticket file says that it is missing.
- 2026-12-27, implementation: AC-7, two tickets that share a code also share its history folder, and an edit entry does not say which of them it belongs to. The ticket that leaves takes the `create` entry with its title, or starts a new history when the titles are the same. The rest stays.
- 2026-12-27, implementation: AC-9, nothing is recorded for a ticket file in a merge conflict, one whose front matter cannot be read in full, or while two ticket files share a code. It is recorded once the file is fixed. A command that leaves a ticket unrecorded for a merge conflict or unreadable front matter warns once, naming the ticket and the reason.
- 2026-12-27, implementation: AC-13, what a command that only reads, the running board or `reindex` finds waits while git holds `index.lock`, because a checkout can have written a ticket and not yet its history. A command that changes tickets, `doctor --fix` included, records at once. "The one git has" means the file as it is in git's index, so a staged file counts, and a hand edit that is staged or committed before the next command is not recorded for a ticket with no history.
- 2026-12-27, implementation: AC-12 and AC-14, two clones must not give two different entries one file name. The milliseconds of a first entry come from its values, and an entry dated after the latest one follows it by less than a second, by an amount that comes from the change.
- 2026-12-27, review: AC-15, for a change made by hand, the values the ticket had before are those of git's copy in its index, because the index can hold another branch's. What Diskette last read is used when git has no copy of the file.
- 2026-12-27, review: AC-16, only a regular file of at most 1 MiB is read as an entry, and an entry is not written when `.diskette/history` or the code's folder in it is a symbolic link: the command fails with the reason, as in AC-8.
- 2026-12-28, review: the history files are in `.diskette/history/<code>/`, no longer in a `history/` folder of the ticket. The ticket's folder is renamed by a move, so a move on one branch and an edit on another gave a merge conflict, or left the new entry behind where nothing read it. Files under a code stay where they are when a ticket moves. Three things follow. A ticket folder copied to another project leaves its history behind. Two tickets that share a code share a history, in one column or two. A code whose history outlived its ticket, as after its folder is deleted by hand, is not given to a new ticket (AC-7). `history` is no longer reserved as a document kind, so AC-18 is removed.
- 2026-12-28, review: AC-19 added. A hard delete removes the ticket completely, and git still has what was committed.
