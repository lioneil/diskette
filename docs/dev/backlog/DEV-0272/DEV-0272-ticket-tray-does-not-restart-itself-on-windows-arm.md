---
title: Tray does not restart itself on Windows ARM
type: bug
priority: Medium
reporter: lioneil
labels: [windows]
points: 3
created: 2026-12-24T13:06:27+08:00
updated: 2026-12-24T13:06:32+08:00
---

### Description

On Windows 11 on ARM, a running tray does not restart itself after `diskette.exe` is replaced, so it keeps running the old version. On Windows Server 2022 and 2025 (x64), the same tray restarts within seconds. The restart shipped in 0.2.0 with DEV-0255. The cause is not known yet.

### Steps to reproduce

1. On Windows 11 on ARM, install diskette 0.2.0 with `install.ps1`.
2. Run `diskette up` in a project, which starts the tray, and note the process id of `diskette tray`.
3. Run `install.ps1` again to replace `diskette.exe`.
4. Wait 40 seconds and look at the process id of `diskette tray` again.

### Current result

The tray has the same process id and still runs the old copy. The script prints `The tray restarts itself.`, which is untrue on this system.

### Expected result

The tray restarts itself on Windows on ARM within seconds of the replacement, as it does on x64. If a cause outside diskette makes that impossible, `install.ps1`, the `tray` help text, the README and `docs/wiki/tray.md` say that the tray needs a manual restart there.

### Additional information

- Feature: DEV-0255 (the tray restarts itself after an upgrade). Found during DEV-0251.
- Environment: GitHub's `windows-11-arm` runner, Windows PowerShell 5.1, 2026-12-24. Not tried on a physical ARM machine.
- Severity: medium; the tray keeps the old version with no notice. Workaround: quit the tray and run `diskette tray`.
- Ruled out: the install script, since the version before DEV-0251 gives the same result; a missing taskbar, since the runner has Explorer and a taskbar window; and a slow trial of the new program, since `diskette tray --help` takes about 0.05 s there.
- Next check: whether the tray's `ready` function runs on ARM. The loop that calls `restart` in `internal/cli/tray.go` starts only from it, after the forked `github.com/lioneil/systray` library has created its window and menu.
