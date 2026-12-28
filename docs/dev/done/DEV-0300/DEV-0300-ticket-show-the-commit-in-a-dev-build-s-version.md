---
title: Show the commit in a dev build's version
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [cli]
points: 1
sprint: SPRINT-0013
created: 2026-12-28T22:09:53+08:00
updated: 2026-12-29T02:21:44+08:00
rank: 177888
resolved: 2026-12-29T02:21:44+08:00
---

### Summary

`diskette -v` and `diskette --version` print the commit and its date after the version when the build is a dev build. A build made with uncommitted changes says so.

```
diskette dev (e23a77f4, 2026-12-28 22:04, uncommitted changes)
```

### Impact

A build from source prints only `diskette dev`, so nothing tells whether the installed diskette has the latest work. With the commit and date, a look at `git log -1` answers it.

### Approach

- Go already records `vcs.revision`, `vcs.time` and `vcs.modified` in a binary built inside a git repository. Read them with `debug.ReadBuildInfo` where `internal/cli/root.go` sets the version template.
- Print the first eight characters of the commit, and the commit's date in local time.
- Keep `Version` itself as `dev`. `internal/cli/selfupdate.go` compares it, and the API sends it to the board.
- A build with no git data, such as one from a source archive, prints `diskette dev` as today.
- The date is the commit's date. The time of the build is not recorded.

### Done when

- [x] A build from the repository prints its commit and date with `-v` and `--version`, and names uncommitted changes when there were any.
- [x] A release build prints the same as before, such as `diskette 0.4.1`, because the install jobs of `release.yml` and `self-update` depend on that line.
- [x] A build without git data prints `diskette dev`.
- [x] "Build one locally" in `docs/wiki/work/releases.md` shows the new line.

### Out of Scope

- Comparing the build with `main` and saying whether it is behind. A commit that changes only documents would make every build look old.
- The version in the board's About category.

### Additional information

- Source: the user's request on 2026-12-28.
