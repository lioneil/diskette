---
title: Report a hand-typed priority that is not one of the five
type: bug
priority: Low
reporter: lioneil
points: 2
created: 2026-11-02T01:58:30+08:00
updated: 2026-11-02T01:58:34+08:00
links: {relates: [DEV-0058]}
rank: 56320
---

A ticket whose `priority:` was typed by hand as a value outside Critical, High, Medium, Low and Trivial (for example `Urgent`) passes `diskette check` and `diskette doctor` with "no problems", and its card shows no priority mark. The CLI, MCP and API already refuse such a value on a write; only a hand edit of the file gets it in.

### Steps to Reproduce

1. In a scratch project, edit one ticket's frontmatter to `priority: Urgent`.
2. Run `diskette check`, then `diskette doctor`.
3. Run `diskette serve --port 7759` and open http://localhost:7759/board.

### Expected Result

`diskette check` reports the ticket's priority as invalid, names the five allowed values, and exits non-zero. `diskette doctor` reports it too and says how to fix it. The board marks the card so the bad value is visible.

### Actual Result

`diskette check` prints "no problems" and exits 0; so does `diskette doctor`. The card shows no priority mark at all, the same as a ticket with no priority.

### Environment

Diskette on `main` after the priority rename to Critical and Trivial, checked on 2026-11-02 with a scratch copy of a test project.

### Severity / Impact

Low. Only a hand edit causes it, but nothing reports it afterwards, so the ticket silently drops out of priority sorting and filtering until someone notices the missing mark.

### Additional Information

- Writes already validate the value in `internal/domain/validate.go` (`checkPriority`); the stored-file checks behind `diskette check` and `diskette doctor` do not.
- `diskette doctor --fix` already renames the old Highest and Lowest to Critical and Trivial (`internal/health/fix.go`); an unknown value has no safe automatic fix, so doctor should report it and leave it.
- Found by the code review of the priority rename. Related: DEV-0058.
