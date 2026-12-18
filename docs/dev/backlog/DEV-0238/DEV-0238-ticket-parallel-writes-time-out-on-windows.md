---
title: Parallel writes time out on Windows
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 3
created: 2026-12-15T10:02:00+08:00
updated: 2026-12-16T10:07:46+08:00
links: {relates: [DEV-0189]}
sprint: SPRINT-0010
rank: 219136
---

### Steps to Reproduce

1. On Windows (the `windows-latest` GitHub runner reproduces it), set `n` to 20 for every system in `TestParallelCreatesMintDistinctCodes` in `cmd/diskette/main_test.go`, which today drops to 6 on Windows.
2. Run the test, which starts that many `diskette new` processes on one project at once:

   ```
   go test ./cmd/diskette -run TestParallelCreatesMintDistinctCodes
   ```

### Expected Result

Every create succeeds with a distinct code, as on Linux and macOS, where the test passes with 20 processes.

### Actual Result

Some creates give up after the lock's five second wait (`Timeout` in `internal/lock/lock.go`, used by `Acquire`):

```
main_test.go:66: new 2: exit status 4: error: another diskette process is writing
```

Twenty creates queued behind a five second wait means each one held the lock for about a quarter of a second or more on the runner.

### Environment

GitHub Actions `windows-latest`, Go 1.26, the pull request run 49441191461 of lioneil/diskette.

### Severity / Impact

Several agents or a script writing to one project at once on Windows get refused writes that Linux and macOS queue and complete. The test runs 6 processes on Windows so CI passes, which checks less there.

### Additional Information

- Measure where the time inside the lock goes on Windows (the ticket write, the index update in `internal/index`, git calls, or Defender scanning the new files) before changing `Timeout`.
- The comment on the test's Windows branch states only what was observed: twenty creates at once outlast the lock's five second wait.
- A lead: inside `Service.mutate`, `Create` (`internal/domain/create.go`, `s.Me()`) runs `git config user.email` and `git config user.name` through `config.gitConfig` whenever `local.yml` names no handle, as in this test, so each create starts two git processes while it holds the lock.
- When fixed, the test runs 20 processes on every system again.
