---
title: Ignored files make a ticket look split
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 2
created: 2026-12-15T11:49:12+08:00
updated: 2026-12-16T10:07:46+08:00
links: {relates: [DEV-0189, DEV-0190]}
sprint: SPRINT-0010
rank: 221184
---

### Steps to Reproduce

1. Start a ticket on a branch, so its folder moves to `in-progress`, and scaffold its progress ledger, which `.gitignore` keeps out of git (`/docs/dev/**/progress/*`):

   ```
   git switch -c chore/DEV-0001-example
   diskette move DEV-0001 in-progress
   diskette doc progress DEV-0001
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
