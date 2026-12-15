---
title: MCP token test fails on macOS
type: bug
priority: Medium
reporter: lioneil
labels: [cli]
points: 1
created: 2026-12-05T22:35:37+09:00
updated: 2026-12-09T01:32:55+08:00
sprint: SPRINT-0008
resolved: 2026-12-09T01:32:55+08:00
rank: 194560
---

### Steps to Reproduce

1. On macOS, run the CLI script tests from the repo root:

   ```
   go test ./cmd/diskette/ -run TestScripts/mcp
   ```

### Expected Result

The `mcp` script passes, as it does in CI.

### Actual Result

```
> exists $WORK/config/diskette/diskette.sqlite
FAIL: testdata/mcp.txtar:12: $WORK/config/diskette/diskette.sqlite does not exist
```

The token is made and kept (the second `diskette mcp token claude` prints the same token), so the per-user database is written somewhere other than the path the script checks.

### Environment

- `origin/main` at 43fd6d6, macOS (Darwin 25.6), the Go version in `go.mod`.

### Severity / Impact

Medium for contributors: `go test ./...` fails on a Mac for every change, so a real Go failure is easy to miss. Users are not affected.

### Additional Information

- Found on 2026-12-05 while verifying DEV-0174, which changes no Go file; the failure is the same on `origin/main`.
- Likely cause: the per-user database path comes from `os.UserConfigDir`, which is `$HOME/Library/Application Support` on macOS and ignores `XDG_CONFIG_HOME`, while `testdata/mcp.txtar` checks `$WORK/config`. The fix makes the script check the path the binary uses on each OS, or sets the config folder the binary reads.
