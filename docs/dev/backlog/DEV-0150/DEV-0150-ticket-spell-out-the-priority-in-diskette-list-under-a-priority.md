---
title: Spell out the priority in diskette list under a PRIORITY header
type: bug
priority: Medium
reporter: lioneil
points: 1
created: 2026-11-09T22:33:27+08:00
updated: 2026-11-09T22:33:27+08:00
rank: 144384
---

`diskette list` prints the priority as a bare number under a one-letter `P` header, and a reader took it for story points. The user reported it from an agent's note: "I took the 2 from the P column of diskette list, assuming it was points. That column is actually the priority, and 2 means High."

### Steps to Reproduce

1. In a clone with tickets, run `diskette list`.
2. Find a ticket whose priority is High and read its second column, headed `P`: it prints `2`.
3. Read that number as the ticket's story points, as the agent did.

### Expected Result

The column names what it holds and the value reads without a key: a `PRIORITY` header over the priority's name, such as `High`, the same word `diskette new --priority`, `diskette show` and the board use. `diskette sprint show SPRINT`, which prints its tickets through the same table, follows.

### Actual Result

The header is `P` and the value is the priority's rank, `1` for Critical to `5` for Trivial, so a High ticket prints `2` and reads as two points. Neither the output nor `diskette list --help` says what `P` means.

### Environment

The `diskette` CLI built from `main` on 2026-11-09, in any terminal, for `diskette list` and `diskette sprint show SPRINT`.

### Severity / Impact

Everyone who reads the table, people and agents, on every read of the column. A misread number goes into estimates and sprint sums, as it did here. The table prints no points, so a reader looking for them takes the nearest number. Workarounds: `diskette show CODE` prints the priority by name and the points, and `diskette list --json` carries `priority` by name and `points` as their own fields.

### Additional Information

- Error: none; the output misleads without failing.
- Where: `internal/cli/table.go:26` (`writeTable`, the header row `{"ID", "P", "STATUS", "ASSIGNEE", "TITLE"}`) and `internal/cli/table.go:28` (`writeTable`, the row value `strconv.Itoa(domain.Rank(t.Priority))`). `domain.Rank` in `internal/domain/priority.go:9` maps Critical 1 to Trivial 5. The comment on `writeTable` (`internal/cli/table.go:22`) and `internal/cli/table_test.go` spell out today's columns and follow the fix.
- Logs / screenshots: the agent's note quoted above.
- Suspected cause: the one-letter header and the numeric rank, which keep the table narrow. Spelled out, the column grows from 1 character to 8, the width of `PRIORITY` and `Critical`.
