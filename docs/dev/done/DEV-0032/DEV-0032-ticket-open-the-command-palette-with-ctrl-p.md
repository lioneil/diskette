---
title: Open the command palette with Ctrl+P
type: feature
priority: Low
assignee: lioneil
reporter: lioneil
created: 2026-10-29T23:04:00+08:00
updated: 2026-10-29T23:04:14+08:00
resolved: 2026-10-29T23:04:14+08:00
rank: 139264
---

Open the web board's command palette with Ctrl+P (⌘P on macOS) in place of Ctrl+K.

### Need / Pain / Gain

The palette opens on Ctrl+K while its command mode opens on Ctrl+Shift+P. Editors pair Ctrl+P for quick open with Ctrl+Shift+P for commands, so Ctrl+K is the key people reach for last.

### Business Value

The board's keys match the editor habits of the people who use it.

### User Story

As someone moving between my editor and the board, I want Ctrl+P to open the palette, so that the same keys work in both.

### Acceptance Criteria

1. [x] **Given** the board with no dialog open, **when** I press Ctrl+P (⌘P on macOS), **then** the palette opens on ticket search and the browser's print dialog does not.
2. [x] Ctrl+Shift+P still opens the palette in command mode.
3. [x] The app bar hint, its `aria-keyshortcuts` and the shortcuts dialog show P.

### Out of Scope

- Keeping Ctrl+K as a second key.
- Rewriting the closed DEV-0004 docs that name Ctrl+K.

### Additional Information

- Related: DEV-0004
- Open questions: none
