---
title: Windows upgrade fails while the tray runs
type: bug
priority: Medium
reporter: lioneil
labels: [windows]
points: 2
created: 2026-12-16T14:23:08+08:00
updated: 2026-12-24T13:06:32+08:00
sprint: SPRINT-0011
rank: 18766
assignee: lioneil
---

### Description

On Windows, `install.ps1` cannot upgrade diskette while `diskette.exe` runs, and since DEV-0230 every `diskette up` leaves a `diskette tray` process running until Quit. So an upgrade fails for most users, who have the tray running. The install script replaces the binary with `[IO.File]::Replace` in `install.ps1` (the `try` block after `$staged = "$exe.new"`), and Windows refuses to replace an executable a process has open. Running boards already caused the same failure; the tray makes it the usual case. The whole-ticket review of DEV-0230 raised it (`docs/sdd/DEV-0230-final-review.md`, Recommendations).

### Steps to reproduce

1. On Windows, install diskette with `install.ps1`, and run `diskette up` in a project, which starts the tray.
2. Run `install.ps1` again to upgrade, with the tray still in the taskbar.

### Current result

The script stops with `Cannot replace C:\Users\<you>\AppData\Local\Programs\diskette\diskette.exe: close every running diskette and run again`, and the old version stays installed.

### Expected result

The upgrade succeeds while the tray and boards run: the script moves the running `diskette.exe` aside (Windows allows renaming an executable that is running), puts the new one in its place, and removes the old file on a later run or when it is no longer in use. The running tray and boards keep the old binary until they restart; the script says so in one line.

### Additional information

- Feature: DEV-0230 (the tray that `up` starts, and the Start menu shortcut it added to `install.ps1`).
- Environment: `install.ps1` on Windows 10 and 11, from the release that ships the tray.
- Severity: every Windows user with a tray running, on every upgrade. Workaround: pick Quit in the tray and run `diskette down --all`, then run `install.ps1` again.
- Logs / screenshots: N/A
