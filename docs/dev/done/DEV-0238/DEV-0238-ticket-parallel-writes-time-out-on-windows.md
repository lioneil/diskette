---
title: Parallel writes time out on Windows
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 3
created: 2026-12-15T10:02:00+08:00
updated: 2026-12-22T02:37:05+08:00
links: {relates: [DEV-0189]}
sprint: SPRINT-0010
rank: 219136
resolved: 2026-12-22T02:37:05+08:00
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

### Root cause

`Service.Me` (`internal/domain/team.go`) runs `git config user.email` and `git config user.name` when `local.yml` names no handle, and `Create` (`internal/domain/create.go`) and `Comment` (`internal/domain/comments.go`) called it inside `Service.mutate`, so every create and comment started two git processes while holding `.diskette/lock`. Starting a process is slow on Windows, so that one step was about half of each hold, and the writers queued behind it outlasted the lock's 5 s wait on a slow runner. The lock's `Timeout` is unchanged.

Measured on `windows-latest` with a trace of each step under the lock, on the throwaway branch `debug/DEV-0238-lock-timing` (runs 50857310792, 50858064082 and 50858722152):

```
20 creates, before:  mean hold 110 ms, of which Me 57 to 61 ms; temp file create 15 ms x2; fsync 4.5 ms x2; index refresh 8 ms
                     all 3 runs passed, longest wait 2.0 s
45 creates, before:  3 of 3 runs failed, 8 to 9 creates refused with exit 4; mean hold 150 ms, of which Me 68 ms
45 creates, after:   3 of 3 runs passed; mean hold 72 to 94 ms; longest wait 3.1 to 3.8 s
                     Me took 300 to 820 ms under that contention, outside the lock
ubuntu-latest:       mean hold 4 to 5 ms; no rename retried on either system
```

The fix finds me before the lock is taken, in `Create` and `Comment`, and checks the result where it was checked before, so the errors and their order are unchanged. The test runs 20 processes on every system again.

- Reproduced: 45 parallel `diskette new` on `windows-latest`, run 50858064082: 3 of 3 runs refused 8 to 9 creates with `error: another diskette process is writing`.
- Re-tested: the same 45 creates with the fix, run 50858722152: 3 of 3 runs passed.
