---
title: Parallel commands time out on Windows
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
points: 3
created: 2026-12-24T00:04:27+08:00
updated: 2026-12-24T05:06:13+08:00
links: {relates: [DEV-0238]}
sprint: SPRINT-0011
rank: 18755
resolved: 2026-12-24T05:06:13+08:00
---

### Description

On Windows, one of 20 `diskette new` commands started at once gave up while it waited to open the index. The test `TestParallelCreatesMintDistinctCodes` in `cmd/diskette/main_test.go` failed for this reason in the [Windows job of run 51372090009](https://github.com/lioneil/diskette/actions/runs/51372090009) on 2026-12-23. The same test passed on `windows-latest` in the `v0.2.0` release run 51361688240 on the same day, so the failure is intermittent.

### Steps to reproduce

1. On Windows (the failure was on the `windows-latest` GitHub runner), run the test several times. It starts 20 `diskette new` processes on one new project at once:

   ```
   go test ./cmd/diskette -run TestParallelCreatesMintDistinctCodes -count=10
   ```

2. Look for a create that exits with status 4. It failed in one of the two runs seen so far, so it may take more than one try.

### Current result

One create is refused, after a test of 14 seconds:

```
--- FAIL: TestParallelCreatesMintDistinctCodes (14.00s)
    main_test.go:67: new 7: exit status 4: error: another diskette process is opening the index
        hint: try again in a moment
```

### Expected result

Every create waits its turn and succeeds with a distinct code, as in the other runs.

### Additional information

- Feature: none. DEV-0238 fixed the same test for another lock, `.diskette/lock`, whose message is "another diskette process is writing".
- Environment: GitHub Actions `windows-latest` (image `windows-2025-vs2026` 20261213.340.1), Go 1.26, a branch from commit `da1fd4fc` that changes only the tray library and the release build.
- Severity: several agents or a script that run commands on one project at once on Windows can get a refused command. Running it again is the workaround. The Windows checks run before every release, so a failure there also stops a release until the job is run again.
- Logs / screenshots: the job log of the run above.

The message comes from `lockFiles` in `internal/index/index.go`. Every command that opens the index takes the lock `state.sqlite.lock` there, and `Open` waits up to 5 seconds for it. Commit `f19c7d7f` (#172) added this lock, so that two processes never delete and rebuild the same index.

Three leads to measure first (the result is under Root cause):

- `lockFiles` tries the lock again every 5 ms and keeps no queue, so an unlucky process can lose to later ones until its 5 seconds run out.
- The lock is held while `open` connects to SQLite, switches it to write-ahead logging in `enableWAL` and checks the schema. In a new project the first processes also create the tables. DEV-0238 measured file and process work as much slower on the Windows runner than on Linux.
- Every failure seen so far was in a job that started with no build cache ("Cache is not found" in the setup-go step), so Go compiled the packages while the tests ran. Runs 51417879013 and 51418039130 failed the same test on 2026-12-24 with "another diskette process is writing", the message of `.diskette/lock`, and run 51417886755 failed `TestServeHostBeyondLoopbackWarns` in `internal/cli/serve_test.go`, which allows 3 seconds and took 5. Two runs with no cache passed (51296153498 and the second attempt of 51417886755), so a cold cache makes the failure likelier and does not always cause it. setup-go saves a cache only when the job passes, so a failed job leaves the next one cold as well. A change to `go.sum` starts a new cache.

### Root cause

Each command gives up after waiting 5 seconds for a lock, however many commands are ahead of it. On a Windows runner that compiles Go code at the same time, one hold of `.diskette/lock` averages up to 750 ms and one hold of `state.sqlite.lock` up to 700 ms, so twenty commands in a row need more than 5 seconds. Either lock can refuse a command, which is why both messages were seen. The second and third leads were right. The first was not: trying the write lock every 5 ms in place of every 50 ms left it unused for less time, and commands were still refused (run 51428447084).

### Resolution

Commands wait up to 30 seconds for either lock (`lock.Timeout` in `internal/lock/lock.go`, which `index.Open` now uses too), in [PR 186](https://github.com/lioneil/diskette/pull/186).

- Same code with only the wait changed, on six loaded Windows runners (run 51429526128): 74 of 720 creates refused with 5 seconds, 0 of 720 with 30. The longest wait for one lock was 15.9 seconds.
- Reproduced: `TestParallelCreatesMintDistinctCodes` on `main` with a compile running failed 14 of 36 times on `windows-latest` (run 51431510028).
- Re-tested: the same test on the fix passed 36 of 36 times in the same run. The full checks passed on Linux and Windows (run 51431287468).

The trade-off is a longer wait when a process hangs with a lock: a command reports it after 30 seconds, and a board that is saving can stop answering for as long. `diskette up` still gives up after 10 seconds, so with an index locked for longer it says that the board did not answer. `TestServeHostBeyondLoopbackWarns` has its own 3 second limit and is unchanged.
