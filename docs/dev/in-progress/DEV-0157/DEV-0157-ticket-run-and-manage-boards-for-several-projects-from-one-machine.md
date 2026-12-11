---
title: Run and manage boards for several projects from one machine
type: epic
priority: Medium
reporter: lioneil
labels: [cli, web]
created: 2026-11-14T23:23:20+08:00
updated: 2026-11-18T12:00:02+08:00
rank: 151552
---

### Goal

**As someone working across several projects**, _I want each project's board to start on a free port, run in the background, and be listed and stopped from the CLI, the system tray or any board's app bar_, **so that** _running boards side by side needs no terminal per board and no guessing at ports_. Requested by the user on 2026-11-14.

### Need / Pain / Gain

`diskette serve` runs in the foreground on port 7700, fails when the port is taken, and nothing lists the boards running on a machine. Each project's board ties up a terminal and a remembered port.

### Business Value

Diskette becomes comfortable for people and agents working in several repositories at once.

### Work order

1. DEV-0126: Roll serve to the next free port when its port is taken (2)
2. DEV-0220: Set the serve port in config.yml (2)
3. DEV-0158: Start boards in the background with diskette up (5)
4. DEV-0159: List every board this machine serves in an app bar menu (5)
5. DEV-0230: Show running boards in a system tray (5)
6. DEV-0231: Start the tray at login (2)

21 points across 6 tickets. DEV-0126, DEV-0158 and DEV-0159 each need the one before them: a background board must roll to a free port, and the app bar menu reads the registry of running boards that DEV-0158 adds. DEV-0220 builds on DEV-0126's roll and gives each project its own starting port. DEV-0230 reads the same registry and needs DEV-0204's tray icons, and DEV-0231 needs the tray.

### Related

- DEV-0020: Explore HTTPS for diskette serve, a separate concern left out of this epic.
- DEV-0030: Serve to the network with `--http` and open the browser with `--open` (done).
