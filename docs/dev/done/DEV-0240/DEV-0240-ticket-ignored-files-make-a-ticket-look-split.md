---
title: Ignored files make a ticket look split
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 2
created: 2026-12-15T11:49:12+08:00
updated: 2026-12-22T16:04:49+08:00
links: {relates: [DEV-0189, DEV-0190]}
sprint: SPRINT-0010
rank: 221184
resolved: 2026-12-22T16:04:49+08:00
---

### Steps to Reproduce

1. Start a ticket on a branch, so its folder moves to `in-progress`, and scaffold its progress ledger, which `.gitignore` keeps out of git (`/docs/dev/**/progress/*`):

   ```
   git switch -c chore/DEV-0001-example
   diskette move DEV-0001 in-progress
   diskette doc DEV-0001 progress
   ```

2. Switch back to `main`, where the ticket is still in `backlog`, and run the check:

   ```
   git switch main
   diskette check
   ```

### Expected Result

`diskette check` reports no problems. A folder that holds only files git ignores is not a copy of the ticket, and a docs-only push to `main` goes through while the ticket is in progress on a branch.

### Actual Result

Git leaves the ignored `progress/` folder in the working tree, so `in-progress/DEV-0001/` stays on disk beside `backlog/DEV-0001/`, and the check reports a split and exits 1:

```
split  DEV-0001  is in backlog and in-progress
```

The pre-push hook (`.githooks/pre-push`) runs the check, so it refuses every direct push to `main` until the ticket merges. It met this on 2026-12-15, when a note on DEV-0236 could not be pushed while DEV-0190 was in progress.

### Environment

Linux, Go 1.26, `main` at 905e5934, the hook enabled with `make hooks`.

### Severity / Impact

Docs and filing commits, the only changes `main` takes directly, wait until every ticket in progress on a branch merges. The hint the hook prints, `diskette doctor --fix`, moves the leftover folder into `backlog`, which brings the split back on the branch.

### Additional Information

- `scanner.read` in `internal/health/health.go` records every folder `store.TicketFolders` returns, and `scanner.copies` reports `split` when a code has more than one folder and at least one ticket file, whatever the second folder holds.
- A lead: a folder with no ticket file, beside a folder of the same code that has one, is skipped by `copies` (or reported once as a leftover with a note), so only folders that hold a ticket file count toward a split. The `orphan` case for a code with no ticket file anywhere stays as it is.
- Check what `doctor --fix` and the board's index do with such a folder, so they agree with the check.

### Findings

A folder that holds only files git ignores is no longer a copy of the ticket when another folder has the ticket file. `store.OnlyIgnored` asks `git check-ignore` about every file, and `skipIgnored` in `internal/health/health.go` leaves the folder out of the check and of `doctor --fix`.

- `diskette move` into the column that has the leftover folder takes its files along. It refuses, naming the file, when both folders have a file at the same path.
- An open board shows live changes to a ticket that has a leftover folder.
- Still a split: a second folder with a file git does not ignore, one reached through a symlink, and any second folder outside a git repository.
- Unchanged: a ticket that exists only on another branch is still reported as an orphan when its ignored files stay behind. `diskette delete --hard` and `diskette renumber` leave the leftover folder in place, so the check reports it as an orphan after them.

Evidence, 2026-12-22:

- Reproduced: the steps above in a scratch project, before the fix: `split  ST-0001  is in backlog and in-progress`, exit 1. `doctor --fix` moved the folder, and the split came back on the branch.
- Re-tested: the same steps with the fix: `no problems`, exit 0, on `main` and on the branch, and a push to `main` through a hook that runs the check goes through. `doctor --fix` changes nothing.
- The tests of the changed packages (`store`, `health`, `domain`, `httpserver`) and of `cli` and `mdlink` pass.
- The same case (check, `doctor --fix`, a real split, `move`) passes on `windows-latest` and `macos-latest`, run 51005380981, and the full test suite passes on Linux, macOS and Windows, run 51005200342.
