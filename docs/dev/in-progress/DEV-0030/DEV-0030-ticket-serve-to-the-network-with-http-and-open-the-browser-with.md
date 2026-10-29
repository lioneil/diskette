---
title: Serve to the network with --http and open the browser with --open
type: feature
priority: Low
reporter: lioneil
labels: [Quality of Life]
created: 2026-10-29T22:10:53+08:00
updated: 2026-10-29T22:11:19+08:00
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

### Out of Scope

- Choosing which browser opens.
- Any change to the web board.

### Additional Information

- Design: none.
- Related: none.
- Open questions: none.
