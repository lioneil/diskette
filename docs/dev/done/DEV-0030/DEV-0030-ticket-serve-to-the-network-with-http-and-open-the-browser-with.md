---
title: Serve to the network with --http and open the browser with --open
type: feature
priority: Low
reporter: lioneil
labels: [Quality of Life]
created: 2026-10-29T22:10:53+08:00
updated: 2026-10-29T22:33:00+08:00
resolved: 2026-10-29T22:33:00+08:00
rank: 138240
---

Two shortcuts for `diskette serve`: `--http` listens on every interface, the same as `--host 0.0.0.0`, and `--open` opens the board in the default browser once it is serving.

### Need / Pain / Gain

Sharing the board with another device means typing `--host 0.0.0.0`, and every start ends with copying the printed address into a browser. Both are steps people repeat on every run.

### Business Value

Fewer keystrokes to the most common two ways of starting the board: open it here, or open it to the network.

### User Story

As someone running the board locally, I want `diskette serve --http --open`, so that the board is reachable from my network and already open in my browser.

### Acceptance Criteria

1. [ ] **Given** a project, **when** I run `diskette serve --http`, **then** the board listens on 0.0.0.0, prints the LAN address and prints the no-login warning, exactly as `--host 0.0.0.0` does.
2. [ ] **Given** a project, **when** I run `diskette serve --open`, **then** the default browser opens the printed address after the board starts serving.
3. [ ] **When** the browser cannot be launched, **then** serve prints a warning to stderr and keeps serving.
4. [ ] **When** I pass both `--http` and `--host`, **then** serve refuses with a validation error and a hint.
5. [ ] **Given** the board listens on a loopback address, **then** serve prints and opens `http://localhost:PORT`.
6. [ ] **When** any diskette command fails on a terminal, **then** the error prints with a red ERROR badge and the hint on its own dimmed line; piped output keeps the plain `error:` and `hint:` lines.

### Out of Scope

- Choosing which browser opens.
- Any change to the web board.

### Additional Information

- Design: none.
- Related: DEV-0031 moves the badged output into one shared helper.
- Open questions: none.

### User Testing Guide

*Rehearsed 2026-10-29: driven end to end, 1 step corrected.*
*Needs you: watching the browser open the board in steps 1 and 2.*
*Steps 2 and 3 were updated after the rehearsal for the localhost address and the badged error.*

Run from the repo root on `feature/DEV-0030-serve-http-and-open`. Port 7701 keeps clear of a board you may already have running on 7700.

**Setup:** `go build -o /tmp/diskette ./cmd/diskette`

1. Run `/tmp/diskette serve --http --open --port 7701`. Expect `serving diskette at http://<your LAN address>:7701` with the no-login warning, and your default browser opening the board at that address. Stop it with Ctrl+C.
2. Run `/tmp/diskette serve --open --port 7701`. Expect the board at `http://localhost:7701` in your browser, and no warning. Stop it with Ctrl+C.
3. Run `/tmp/diskette serve --http --host 127.0.0.1`. Expect a red ERROR badge with `--http and --host cannot be used together.`, then the dimmed hint `Run diskette serve --http or diskette serve --host H`, and exit code 2 (`echo $?`).
