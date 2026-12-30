# Notes

## Choices a user can see, beyond the eight given

- History ends where the file came into `docs/wiki/`: a rename from outside, a copy and a dotted path are not followed. A rename of the wiki folder itself also ends it.
- Refresh is always shown above the list.
- Arrow keys on the tabs choose at once, as in the drawer.
- A merge is listed only when the page differs from both parents. Its diff is against the first parent.
- The list is 320 px wide; the history view has the page's title as its own heading.
- The chosen commit is pushed to the browser history each time, so Back steps through chosen commits.
- Returning to the Page tab shows the page from its top.
- E does nothing on History. No tabs for the sidebar and footer, and none while editing (the tree menu reaches History then, and asks).
- Limits: 50 by default, 500 at most; 2,000 diff lines or 512 KiB; 10 seconds; 4 `git` processes.
- A hash prefix that matches two commits takes the newest.
- All strings are in the spec. New ones beyond the ticket: "Page and history", "No text changed", the binary, truncated and shallow sentences, "Its history is shown up to the last commit.", "Loading history", "Loading diff", "Hash copied", "Copy commit hash", "Diff lines", and the CLI lines.
- `Avatar` is used in place of `AvatarLabel`, which draws the name in bold.
- The avatar of an author whose Git name equals a team handle shows that member.
- CLI diff prints page text as is, as `wiki show` does; author and subject have control characters removed.

## Contradictions between the ticket, the decisions and the code

- Decision 6 says History is in the three-dots menu for a viewer without write access. The create, edit and delete spec (AC-37) hides More actions from that viewer, and `WikiPageActions.vue` does so. The draft keeps AC-37: that viewer has the tab and the tree row's menu. Confirm or show the three dots with three items.
- Ticket: "Left and Right move between them, Enter or Space selects", and also "as the drawer's tabs do". The drawer's tabs choose on arrow (`useTicketActivity.js` `onKeydown`). The draft follows the drawer.
- Ticket criterion 1 says "following renames". The draft follows them inside the wiki only.
- The ticket asks to show Refresh "for a commit made while it stays open". Nothing tells the board a commit happened.
- The ticket asks for a mockup approval; the user delegated the look.
- `useEditGuard` with `isUnderDrawer` asks only when the path changes, so decision 8 needs a change there.
- `ticket` says the panel of backlinks goes in `WikiRail.vue` "which holds the outline"; the outline is drawn by `OutlineRail` in `WikiPage.vue`. The draft says to hide whatever that work builds.

## Doubts

- A page renamed in the board and not yet committed shows "No history yet", though it has a past under the old name. Telling git's untracked new file from its deleted old one needs our own content matching. Worth a line in the empty state or a follow-up.
- History of a deleted page is readable by anyone who knows its name, and removed lines are readable in any diff. This is how Git works, but on a network-bound board it is new reach.
- The clean filters of the repository (Git LFS, custom ones) run when an uncommitted diff is read.
- `safe.directory` errors show git's message, which includes the repository's absolute path; `/api/v1/meta` already sends the project folder to every viewer.
- Windows: paths from `rev-parse --show-toplevel` against `EvalSymlinks` results (short names, drive letter case) are not proven. CI runs the tests there; compare with `os.SameFile` if the relative path fails.
- git older than 2.31 lacks `--diff-merges`, and the tab shows git's error.
- `GIT_NO_LAZY_FETCH` is from git 2.45. With 2.43.0 the empty `GIT_ALLOW_PROTOCOL` is what stopped the fetch (probe).
- Stripping `GIT_` variables also drops `GIT_DIR`, so a project whose repository is found only through it shows "History needs git".
- The demo and Manual texts are predicted; write them from the running build.

## Proven in probe/ (git 2.43.0)

`probe.py`, `merges.py`, `more.py`, `commands.py`; run `probe.py` first, the others read its repositories.

- `--follow -z --name-status` gives the path at each commit, with `R100 old new` at a rename; quoted and non-ASCII names come unescaped.
- `--follow` started from a commit before a rename, with the new name, prints nothing.
- `--follow` follows a copy (`C100 secret.txt`) into a file outside the wiki.
- Default log drops merges, a conflict resolution included; `--diff-merges=c` lists a merge with status `MM` and prints a bare header for a one-sided merge.
- A diff of a rename needs both paths; with the new path alone it shows the whole file as added.
- Staged-only changes show in `diff HEAD`; an untracked file shows nothing there and `??` in status; a touched unchanged file is quiet.
- With hostile configuration and the guard flags, no configured program ran and no index lock was left.
- `GIT_LITERAL_PATHSPECS=1` makes a `:(literal)` pathspec match nothing.
- A submodule's files have no log in the superproject; a repository above the project prints top-relative paths.
- A shallow clone shows the boundary commit as an add.
- A partial clone with transports refused fails instead of fetching.

## Points

5 looks low. The work is a git reader with a security boundary, two routes, two commands, one tool, a shared tab component, two panes with keyboard and phone behavior, and an edit-guard change. I would raise it to 8. A split, if wanted: the reader, API, CLI and MCP (3), then the board (5).
