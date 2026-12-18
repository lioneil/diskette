---
title: Restrict the user database on Windows
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 2
created: 2026-12-15T10:02:09+08:00
updated: 2026-12-16T10:07:46+08:00
links: {relates: [DEV-0189]}
sprint: SPRINT-0010
rank: 220160
---

### Summary

Keep the user database readable only by its user on Windows. `Open` in `internal/userdb/userdb.go` creates the database (the MCP tokens for every project) with mode 0600 in a 0700 folder and tightens a wider one, but Windows ignores Unix modes, so the file has whatever access the folder under `%AppData%` inherits. `TestOpenTightensAWiderDatabaseFile` skips on Windows, and `TestATokenActsAsOneHandleInOneProject` returns before its mode checks there.

### Impact

- A token in the database lets its holder act as a team member over MCP, so other accounts on the machine must not read it.
- The Windows run checks the database's access again, in place of a skip.

### Approach

- Read the access list a fresh `%AppData%\diskette` folder and its database get on Windows (`icacls`). When it grants only the user, SYSTEM and Administrators, record that in the code comment and replace the skip with a check of the access list.
- When it grants more, `Open` sets an explicit access list on the folder and the file that grants only the current user (through `golang.org/x/sys/windows`), and the tests check it on Windows as they check the modes on Unix.

### Done when

- [ ] On Windows, the user database and its folder grant access only to the user, SYSTEM and Administrators, shown by `icacls` on a CI run.
- [ ] `TestOpenTightensAWiderDatabaseFile` and the mode loop in `TestATokenActsAsOneHandleInOneProject` check the Windows access list in place of skipping.
