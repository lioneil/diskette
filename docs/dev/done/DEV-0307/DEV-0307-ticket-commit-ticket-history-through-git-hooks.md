---
title: Commit ticket history through git hooks
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 1
created: 2026-12-30T10:31:29+08:00
updated: 2026-12-31T00:43:46+08:00
sprint: SPRINT-0013
resolved: 2026-12-31T00:43:46+08:00
---

### Summary

Two git hooks keep the ticket history of this repository committed. A new `.githooks/pre-commit` adds new files in `.diskette/history/` to each commit, and `.githooks/pre-push` refuses a push while one of them is uncommitted.

### Impact

Each change of a ticket writes a new file to `.diskette/history/`. `git commit -a` leaves new files out, so an entry is easily left behind, and other clones never get it. On 2026-12-30 an entry of DEV-0303 was left out of the commits of DEV-0306 until the user asked about it.

### Approach

- `.githooks/pre-commit` stages `.diskette/history/` before each commit:

  ```
  git add -- .diskette/history
  ```

- `.githooks/pre-push` lists what is uncommitted there, and when the list is not empty, prints it with the commands that commit it and exits 1:

  ```
  git status --porcelain -- .diskette/history
  ```

- `make hooks` already sets `core.hooksPath` to `.githooks`, so a clone that ran it needs no new step.
- The pre-commit hook runs only when a commit is made, so an entry written after the last commit is caught by the pre-push hook.
- The ticket file itself is not staged: it can hold an edit that is still being written.

### Done when

- [x] A commit of any file also includes the new files in `.diskette/history/`.
- [x] A commit in a clone with no new history file includes only what was staged.
- [x] `git push` with an uncommitted history file exits 1, names the file and prints the commands that commit it.
- [x] `git push` with no uncommitted history file passes that check.
- [x] The comment at the top of each hook says what it does.

### Amendments

- 2026-12-30, build: a third hook, `.githooks/post-commit`, resets `.diskette/history/` in the index to the new commit. `git commit FILE` commits through a temporary index, so the entry that pre-commit adds was committed but stayed out of the real index. Git then showed it as deleted and untracked, and the pre-push check would have refused the next push.
- 2026-12-30, build: the pre-push check passes `--untracked-files=all` to `git status`, which otherwise names only the folder of a ticket's first entry.

### Out of scope

- A diskette setting that stages the ticket and its history after each change, for every project. It needs its own design, since it changes what the user has staged.
- Commits made by diskette itself.

### Additional information

- Source: the user's request in the session of 2026-12-30.
- Related: DEV-0034 (Record each ticket's history), DEV-0306.
