---
title: Configured port test races on Windows
type: bug
priority: Medium
reporter: lioneil
labels: [windows]
points: 1
created: 2026-12-16T23:06:58+08:00
updated: 2026-12-24T13:40:27+08:00
sprint: SPRINT-0011
rank: 18843
resolved: 2026-12-24T13:40:27+08:00
---

### Description

`TestServeListensOnTheConfiguredPort` in `internal/cli/serve_test.go` failed once on `windows-latest` with a port already in use. The test calls `holdPorts(t, 1, 1, 2)`, which binds a port N, checks that N+1 and N+2 are free by binding and closing them, and keeps only N. It then sets the configured port to N+1 and runs `serve`, assuming N+1 is still free. Between `holdPorts` closing N+1 and `serve` binding it, any other process can take the port; `go test ./...` runs the packages in parallel, and many of them open ephemeral ports on 127.0.0.1. The DEV-0245 branch's hand-started `ci.yml` run 49815027902 showed it; the branch did not touch `serve_test.go`, and the next run on the same code (49818697905) passed.

### Steps to reproduce

1. On Windows, run the Go suite as CI does:

   ```bash
   go test ./...
   ```

2. Repeat until `internal/cli` fails; it fails on some runs only.

### Current result

```
--- FAIL: TestServeListensOnTheConfiguredPort (0.43s)
    serve_test.go:545: configured port: 2 "" "error: listen tcp 127.0.0.1:51836: bind: Only one usage of each socket address (protocol/network address/port) is normally permitted.\nhint: run diskette serve --port N with a free port\n", want first line "serving Shop at http://localhost:51836"
```

### Expected result

The test passes on every run: it proves that `serve` listens on the configured port without depending on a port staying free after the test released it. One way is to retry the whole setup and `serve` a few times when the bind fails because the port was taken, as `holdPorts` already retries its own attempts.

### Additional information

- Feature: none (an existing test of `serve`'s configured port).
- Environment: GitHub Actions `windows-latest`, branch `feature/DEV-0245-self-update` at 93eed231, Go from `go.mod`.
- Severity: a red CI run now and then on Windows for unrelated changes; the code under test is correct. Workaround: run the job again.
- Logs / screenshots: https://github.com/lioneil/diskette/actions/runs/49815027902 (job `test (windows-latest)`).
