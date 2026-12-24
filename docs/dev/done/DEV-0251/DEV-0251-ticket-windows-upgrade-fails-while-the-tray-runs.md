---
title: Windows upgrade leaves old copies behind
type: bug
priority: Medium
reporter: lioneil
labels: [windows]
points: 2
created: 2026-12-16T14:23:08+08:00
updated: 2026-12-24T13:19:04+08:00
sprint: SPRINT-0011
rank: 18766
assignee: lioneil
resolved: 2026-12-24T13:19:04+08:00
---

### Description

On Windows, an upgrade with `install.ps1` while a board or the tray runs leaves a copy of the old `diskette.exe`, about 20 MB, in the install folder for good, and says nothing about the boards that still run the old version. The script replaced the binary with `[IO.File]::Replace`, which renames a running program to `diskette.exe~RF<hex>.TMP` and cannot delete it afterwards. Since DEV-0230 every `diskette up` leaves a tray running, so most upgrades leave such a copy.

The ticket was filed from a code review of DEV-0230, which expected Windows to refuse the replacement. Runs on Windows Server 2022, Windows Server 2025 and Windows 11 on ARM on 2026-12-24 showed that the replacement succeeds.

### Steps to reproduce

1. On Windows, install diskette with `install.ps1`, and run `diskette up` in a project, which starts the tray.
2. Run `install.ps1` again to upgrade, with the tray still in the taskbar.

### Current result

The upgrade succeeds, and the old copy stays after every diskette process has stopped. Each later upgrade over a running copy can add another:

```
diskette.exe               21594112
diskette.exe~RF14a4d9.TMP  21594112
diskette.exe~RF14bb30.TMP  21594112
```

### Expected result

The upgrade succeeds while the tray and boards run, and leaves nothing behind once they have restarted: the script moves the running `diskette.exe` aside to a name diskette removes on a later run, puts the new one in its place, and removes the `~RF<hex>.TMP` copies that earlier upgrades left. While an old copy still runs, the script says in one line that boards and agents keep the old version until they restart, and that the tray restarts itself (DEV-0255).

### Additional information

- Feature: DEV-0230 (the tray that `up` starts, and the Start menu shortcut it added to `install.ps1`).
- Environment: `install.ps1` in Windows PowerShell 5.1 on Windows Server 2022, Windows Server 2025 and Windows 11 on ARM, with release 0.2.0 running.
- Split out: DEV-0272, the tray on Windows on ARM does not restart itself after an upgrade.
- Severity: low; disk space, and a board that keeps the old version with no notice. Workaround: delete the `diskette.exe~RF*.TMP` files by hand.
- Logs / screenshots: N/A
