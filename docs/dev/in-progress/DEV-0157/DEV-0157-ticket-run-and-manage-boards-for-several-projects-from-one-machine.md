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

**As someone working across several projects**, _I want each project's board to start on a free port, run in the background, and be listed and stopped from the CLI or any board's app bar_, **so that** _running boards side by side needs no terminal per board and no guessing at ports_. Requested by the user on 2026-11-14.

### Need / Pain / Gain

`diskette serve` runs in the foreground on port 7700, fails when the port is taken, and nothing lists the boards running on a machine. Each project's board ties up a terminal and a remembered port.

### Business Value

Diskette becomes comfortable for people and agents working in several repositories at once.

### Work order

1. DEV-0126: Roll serve to the next free port when its port is taken (2)
2. DEV-0158: Run diskette serve in the background and list or stop the boards it serves (5)
3. DEV-0159: List every board this machine serves in an app bar menu (5)

12 points across 3 tickets. Each one needs the one before it: a background board must roll to a free port, and the app bar menu reads the registry of running boards that DEV-0158 adds.

### Related

- DEV-0020: Explore HTTPS for diskette serve, a separate concern left out of this epic.
- DEV-0030: Serve to the network with `--http` and open the browser with `--open` (done).
