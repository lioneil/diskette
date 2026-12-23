---
title: Parallel commands time out on Windows
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
points: 3
created: 2026-12-24T00:04:27+08:00
updated: 2026-12-24T01:13:38+08:00
links: {relates: [DEV-0238]}
sprint: SPRINT-0011
rank: 18755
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

The cause is not confirmed. Three leads to measure first:

- `lockFiles` tries the lock again every 5 ms and keeps no queue, so an unlucky process can lose to later ones until its 5 seconds run out.
- The lock is held while `open` connects to SQLite, switches it to write-ahead logging in `enableWAL` and checks the schema. In a new project the first processes also create the tables. DEV-0238 measured file and process work as much slower on the Windows runner than on Linux.
- Every failure seen so far was in a job that started with no build cache ("Cache is not found" in the setup-go step), so Go compiled the packages while the tests ran. Runs 51417879013 and 51418039130 failed the same test on 2026-12-24 with "another diskette process is writing", the message of `.diskette/lock`, and run 51417886755 failed `TestServeHostBeyondLoopbackWarns` in `internal/cli/serve_test.go`, which allows 3 seconds and took 5. Two runs with no cache passed (51296153498 and the second attempt of 51417886755), so a cold cache makes the failure likelier and does not always cause it. setup-go saves a cache only when the job passes, so a failed job leaves the next one cold as well. A change to `go.sum` starts a new cache.
