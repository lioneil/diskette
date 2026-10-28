# Health and import

**Code:** DEV-0011
**Date:** 2026-10-28

## Problem

The [DEV-0001 spec](../../in-progress/DEV-0001/DEV-0001-spec-diskette.md) lists `check`, `doctor [--fix]`, `reindex`, `renumber` and `import` as core commands, and none of them exist yet. The index already notices a code in two folders and a file that fails to parse, but it only prints a warning and keeps one copy; nothing repairs the files. Two branches that mint the same code have no way out short of hand renaming. Moving a ticket breaks every relative Markdown link into or out of its folder. Diskette also cannot read agent-kit's `tracker` layout, so this repo is still tracked with `tracker`, and DEV-0002 closes only when Diskette tracks itself.

## Goal

`diskette import` turns a `tracker` layout into a Diskette project in place, with every link still working. `diskette doctor --fix` repairs every problem that has one right answer and reports the rest; `diskette check` fails CI while any problem is left. `move` keeps links working as it goes, `reindex` rebuilds the index on request, and `renumber` gives a ticket a fresh code. This repo is imported and tracked with Diskette.

## Design

### Link rewriting

One package, `mdlink`, rewrites relative Markdown links, and `import`, `move`, `renumber` and `doctor --fix` all use it.

- A link is an inline link or image, `[text](target)` or `![alt](target)`, including the `<target>` form and a trailing `#anchor` or title. Links inside fenced code blocks, inline code and HTML comments are left alone, and a percent-encoded target such as `my%20diagram.png` is read as the file it names.
- A target is relative when it has no URL scheme and does not start with `/` or `#`. Absolute targets and URLs are never touched.
- Rewriting takes the file's old and new folder and a function that maps an old absolute target path to its new one. Each relative target is resolved against the file's old folder, mapped, and written back relative to the file's new folder, keeping its anchor. A target the function does not map keeps pointing at the same file, so a file that moved still points at targets that stayed put.
- Every link Diskette writes or rewrites is a path relative to the file that holds it, with forward slashes, so it works on GitHub, in VS Code, in Obsidian and in the web board. Diskette never produces an absolute or root-relative target.
- A move map is a set of old to new paths for files and folders. A path inside a moved folder maps to the same place inside the new folder.
- The files scanned are every Markdown file under the tickets root (which holds the sprint files) and under `docs/wiki/`. `import` scans every Markdown file under the tracker folder instead.
- Links are not indexed. Every caller finds the files that link into a path through one `mdlink` lookup that scans the files on each call, so the files stay the only source of truth and only these few write commands pay for the scan. The wiki's backlinks (DEV-0005) can later back that lookup with an indexed link table without changing its callers.

### `move` keeps links working

When a ticket changes column, `move` rewrites, under the same lock and after the rename:

- links in other scanned files that point into the moved folder;
- links in the moved folder's own Markdown files that point outside it, such as `../DEV-0002/DEV-0002-ticket-x.md` to a ticket that stayed in the old column.

`archive` is a move and does the same. A link rewrite that fails after the rename leaves the move in place and prints a warning naming the file; `doctor --fix` repairs the link later. A move within one column renames nothing and rewrites nothing.

### `diskette import`

Run in a project folder that holds a `tracker` layout. The tracker folder is `.agent-kit.md`'s `tracker_dir:` when set, else `docs`; its tickets are under `<tracker>/dev/`.

1. **Preconditions.** It refuses with exit 2 when `<tracker>/dev/` has no ticket files, or when the project already holds a Diskette ticket. Without `.diskette/`, it initialises the project as `init` does, with the key taken from the codes' prefix (the text before the first `-`, which every code must share, else exit 2 naming the codes that differ), the name from the folder, and `root` set to `<tracker>/dev`. With `.diskette/` present its key must match the prefix.
2. **Plan.** It builds the whole move map before touching a file, and refuses with exit 2, writing nothing, when a ticket file fails to parse or a target path already exists.
   - `dev/<column>/<CODE>-<slug>.md` goes to `<column>/<CODE>/<CODE>-ticket-<slug>.md`. Codes are kept as they are, legacy `DEV-<date>-<time>` codes and their letter suffixes included. A file in a folder that is not one of the six tracker columns is left in place and listed.
   - `specs/<CODE>-<slug>.md` becomes `<CODE>-spec-<slug>.md` and `plan/<CODE>-<slug>.md` becomes `<CODE>-plan-<slug>.md`, in the ticket's folder. `reviews/` and `changes/` files keep their names (`<CODE>-review-<date>.md`, `<CODE>-changes-<date>.md`, which already follow `{CODE}-{kind}-{subject}`) and go to the ticket's folder.
   - `dev/artifacts/<CODE>/*` goes to `<CODE>/artifacts/`.
   - A spec, plan, review, changes file or artifact folder whose code has no ticket stays where it is and is listed.
3. **Frontmatter.** Every key is kept as written, `size` and `order` included. A value the tracker read but YAML rejects, such as `title: [Branding] Add an icon`, is quoted. A ticket with no `type` gets `type: feature`. `created` is the date of the ticket file's first git commit (following renames) and `updated` the date of its last; a ticket in a resolved column also gets `resolved` set to that last date. Outside git, or for a file git does not know, the file's modification time is used for all three. Dates are RFC 3339.
4. **Move and rewrite.** Files are renamed in the order planned, then links in every Markdown file under the tracker folder are rewritten with the move map. The tracker never rewrote links when a ticket changed column, so a link to a ticket file under the wrong column is mapped by its file name to where the ticket now is. A link to a file the clean up deletes is replaced by its text (an image by its alt text), so `[../DEVELOPMENT.md](../../../DEVELOPMENT.md)` becomes `../DEVELOPMENT.md`.
5. **Sequence.** `.diskette/sequence` is set to the larger of `dev/_sequence` and the highest number among the `<KEY>-<digits>` codes. Legacy codes do not count.
6. **Clean up.** It deletes `<tracker>/DEVELOPMENT.md`, `dev/_sequence`, `dev/_index_header.md`, every `dev/_<column>_note.md`, the `README.md` and `.gitignore` of `dev/artifacts/`, and the `README.md` of `specs/`, `plan/`, `reviews/` and `changes/`, then each of those folders that is left empty. `<tracker>/sdd/` and `<tracker>/wiki/` are not touched apart from link rewriting.
7. **Finish.** It rebuilds the index, runs the `check` scan, and prints `imported <N> tickets into <root>`, then each listed leftover and each problem. It exits 1 when the scan finds a problem, else 0.

`import` holds the lock throughout. It does not stage or commit; git sees the renames on the next `git add`.

### `diskette doctor [--fix]` and `diskette check`

Both scan the files directly, never the index, under the lock, and find these problems:

| Kind | Found when | `--fix` |
|---|---|---|
| `parse` | A ticket, comment or sprint file fails to parse. | Reported. |
| `split` | A code's folder is in two columns, and the copies are the same ticket: their ticket files have the same subject, or one copy has no ticket file (a branch added a file under the old column after another moved it). | Merges into the copy that has a ticket file, or when both have one, the copy whose ticket file is newer by modification time. Files from the other copy move across; where both hold a file of the same name, the newer one is kept. The emptied folder is deleted. |
| `duplicate` | Two ticket files share a code but have different subjects, in one folder or in two columns. | Renumbers the ticket created later, by `created`, then its first git commit, then its modification time, as `renumber` does. |
| `orphan` | A folder in a column holds no ticket file and its code has no ticket anywhere. | Reported. |
| `sprint` | More than one sprint is active. | Reported. |
| `sequence` | `.diskette/sequence` is lower than the highest `<KEY>-<digits>` code. | Raised to that code. |
| `link` | A relative link in a scanned file points at a path that does not exist. | Rewritten when exactly one scanned file has the target's file name, or the same kind and subject under another code (a renumbered ticket's file). Otherwise reported. |
| `reference` | A ticket's `parent:` or `links:` names a code with no ticket. | Reported. |

`--fix` runs the fixes in the order split, sequence, duplicate, then link, so the sequence is raised before a duplicate is renumbered and a merge or renumber happens before the link scan, then scans again and reports what is left. Bare code mentions (`links:`, `parent:`, sprint logs and text such as "DEV-0012") that pointed at a renumbered duplicate are reported as `reference` problems only when the code is gone; Diskette never guesses which of two tickets they meant.

Output is one line per problem: `<kind>  <code or path>  <message>`, each fixed one prefixed with `fixed`, and `no problems` when the scan is clean. `--json` prints an array of `{kind, code, paths, message, fixed}`. `doctor` exits 0 whatever it finds. `check` takes no `--fix`, prints the same lines, and exits 1 when any problem is found, else 0.

### `diskette reindex [--force]`

Empties the index tables and rebuilds them from the files, then prints `indexed <N> tickets`. In a terminal it first asks `Rebuild the index from the files? [y/N]` and stops on anything but `y` or `yes`. `--force` skips the question. When stdin is not a terminal and `--force` is not given, it exits 2 with the hint `run diskette reindex --force`.

### `diskette renumber CODE|PATH`

Gives one ticket the next code from the sequence, under the lock.

- The argument is a code, or the path of a ticket file. A code shared by two ticket files exits 2 listing both paths, with the hint `run diskette renumber <path>`.
- When the ticket has its folder to itself, the folder and every file in it named after the old code are renamed to the new code, and the old code is replaced by the new one inside the folder's Markdown files (frontmatter and text). When it shares a folder with another ticket, its ticket file and the docs whose subject matches its own move to a new folder; comments, artifacts and other docs stay and are listed.
- Relative links anywhere in the scanned files that pointed into the old folder are rewritten to the new one.
- Every other file that still mentions the old code is listed; they are left as they are, since a reference to a duplicated code cannot say which ticket it meant.
- It prints `renumbered <OLD> to <NEW>` then the list. `--json` prints the ticket.

### Packages

- `mdlink` (new): find and rewrite relative Markdown links; move maps.
- `health` (new): the file scan behind `doctor` and `check`, and the fixes.
- `importer` (new): the tracker plan, moves, frontmatter defaults, sequence and clean up.
- `domain`: `Renumber`, link rewriting in `Move`, and `Reindex`.
- `index`: `Reset`, which empties the index tables.
- `api`: `Problem` (`kind`, `code`, `paths`, `message`, `fixed`).
- `cli`: `import`, `doctor`, `check`, `reindex` and `renumber`.

### Local documents

A kind listed in `local_kinds` (`progress` by default) is a working document that stays out of git, and it gets a folder of its own in the ticket's folder, so other working files can sit beside it.

- `diskette doc CODE progress` writes `<column>/<CODE>/progress/<CODE>-progress-<subject>.md`, creating the `progress/` folder. Anything else in that folder, such as `notes.md`, is the user's.
- The project's `.gitignore` gets one line per local kind, `/<root>/**/<kind>/*`, for example `/docs/dev/**/progress/*`, in place of one pattern per code length.
- `show` and `doc` list a local kind's document from its folder like any other document. `move`, `renumber` and `doctor --fix` already carry a ticket's subfolders with it.
- This repo's `.gitignore` swaps its three `progress` patterns for the one line.

### This repo

The last commit of the branch runs `diskette import` on this repo and adds `board: diskette` to `.agent-kit.md`, so the tracker steps stop running here.

## Testing

TDD, happy paths plus a test where one guards an invariant. Real temp directories, git and SQLite, no mocks.

- `mdlink`: rewriting a link into a moved folder, out of a moved file, with an anchor, and leaving code blocks, URLs and absolute paths alone.
- `health`: each problem kind found, and the split, duplicate, sequence and link fixes.
- `importer`: a fixture tracker tree imported into the expected paths, frontmatter and links.
- `domain`: `move` rewriting links both ways; `renumber` on a folder of its own and on a shared folder.
- `cli`: `import.txtar` imports a fixture tracker tree with tickets in every column, legacy codes, a spec, a plan, a review, an artifact and cross links, and asserts `list --json` and `check`; `doctor.txtar` drives a split, a duplicate and a broken link to a clean `check`; `reindex` and `renumber` are covered in the same scripts.

## Out of scope

A dry run for `import`; importing into a project that already has Diskette tickets; importing `tracker`'s progress ledgers from `sdd/` into ticket folders; fixing unparsable files; picking an active sprint when several are; rewriting links in Markdown outside the tickets root and `docs/wiki/` (a root `README.md`, for instance); the agent-kit side of the cutover (DEV-0006); keeping `[[wiki links]]` working when files are renamed (DEV-0005).

## Acceptance Criteria

1. Importing a repo with a `tracker` layout places every ticket in the same column under the new layout with its code unchanged, moves its spec, plan, reviews and artifacts into its folder, keeps every relative link working, and `diskette check` exits 0.
2. `doctor --fix` merges a split ticket, renumbers a duplicate code, raises a low sequence and repairs a broken link, after which `check` exits 0; problems it cannot fix are reported and make `check` exit 1.
3. Moving a ticket to another column keeps every relative link into and out of its folder working.
4. `reindex` asks before rebuilding in a terminal, refuses without `--force` outside one, and rebuilds the index with `--force`.
5. `renumber` gives a ticket the next code, renames its files and rewrites links to it, and lists the files that still mention the old code.
6. This repo is imported and tracked with Diskette, and `diskette check` exits 0 on it.
7. The suite passes on Linux.
8. `diskette doc CODE progress` writes the document into the ticket's `progress/` folder, git ignores everything in that folder through one `.gitignore` line, and `show` lists the document.

## Verification Plan

**VP-1: Import (AC 1)**
- Preconditions: a built binary and a temp git repo holding a copy of agent-kit's `docs/` tree, committed, with tickets in every column, legacy codes, specs, plans, a review and an artifact. The tracker keeps artifacts out of git, so an artifact a ticket links to is put back by hand first.
- Expectations: `diskette import` creates one folder per ticket in the matching column with its ticket file, spec, plan, review and artifacts in it.
- Verified when: every code from the source tree appears in `diskette list --json` in its original column, no relative link in a Markdown file under `docs/` points at a missing path, and `diskette check` exits 0.

**VP-2: Doctor (AC 2)**
- Preconditions: an imported repo where a ticket folder was copied into a second column with an extra file, a second ticket was hand-made with an existing code, `.diskette/sequence` was lowered, and a ticket file's link was pointed at an old path.
- Expectations: `doctor` lists the four problems and `check` exits 1; `doctor --fix` fixes them.
- Verified when: after `doctor --fix`, the split ticket is one folder holding the extra file, the later duplicate has a new code, the sequence is the highest code, the link resolves, and `check` exits 0. A hand-broken ticket file then makes `check` exit 1 with a `parse` line.

**VP-3: Move and renumber keep links (AC 3, AC 5)**
- Preconditions: a project with two tickets whose files link to each other.
- Expectations: moving one to another column, then renumbering it, keeps both links working.
- Verified when: both links resolve after each step, the renumbered ticket's folder and files carry the new code, and `renumber` lists the file that still mentions the old code in `links:`.

**VP-4: Reindex (AC 4)**
- Preconditions: a project with a few tickets.
- Expectations: `reindex` without `--force` and without a terminal refuses; with `--force` it rebuilds.
- Verified when: `reindex </dev/null` exits 2 with the `--force` hint, and `reindex --force` prints the ticket count and `list` shows every ticket.

**VP-5: This repo (AC 6)**
- Preconditions: the branch checked out, with the binary built from it.
- Expectations: the repo was imported by the branch's last commit.
- Verified when: `docs/dev/` holds one folder per ticket with its spec and plan, `docs/DEVELOPMENT.md` is gone, and `diskette check` exits 0.

**VP-6: Suite (AC 7)**
- Preconditions: the branch checked out.
- Expectations: the local checks the `ci` workflow runs.
- Verified when: `gofmt -l .` prints nothing, and `go vet ./...` and `go test -count=1 ./...` exit 0.

**VP-7: Local documents (AC 8)**
- Preconditions: a built binary and an initialised temp git repo with one ticket.
- Expectations: `doc CODE progress` writes into the ticket's `progress/` folder, and a `notes.md` beside it is ignored too.
- Verified when: `.gitignore` holds `/docs/dev/**/progress/*` and no per-length pattern, `git check-ignore` matches both files in `progress/`, the ticket file is not ignored, and `show` lists the progress document.
