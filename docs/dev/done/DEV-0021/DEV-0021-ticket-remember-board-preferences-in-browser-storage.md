---
title: Remember board preferences in browser storage
type: feature
priority: Medium
reporter: lioneil
labels: [Quality of Life]
created: 2026-10-29T09:38:39+08:00
updated: 2026-10-31T09:34:43+08:00
points: 2
sprint: SPRINT-0001
resolved: 2026-10-31T09:34:43+08:00
rank: 110592
---

Keep the web board's view preferences in `localStorage` so a reload or a new tab opens the board the way the user left it.

### Need / Pain / Gain

The board already remembers filters, sort, the theme, recent tickets and the drawer width, but collapsed lanes reset on every reload (`useBoardView` keeps them "until the page closes"), and so does the desktop sidebar's shown or hidden state. Someone who works with three lanes collapsed has to collapse them again every time the page loads.

### Business Value

Fewer repeated clicks per session and a board that feels like a settled workspace, which matters most for the people who keep it open all day.

### User Story

As someone who keeps the board open while working, I want the lanes I collapsed and the sidebar I hid to stay that way after a reload, so that I don't rebuild my view every time.

### Acceptance Criteria

1. [ ] **Given** two lanes are collapsed, **when** the page reloads, **then** the same two lanes are still collapsed.
2. [ ] **Given** the sidebar is hidden on desktop, **when** the page reloads, **then** it stays hidden. On a phone the sidebar still starts closed, whatever was saved.
3. [ ] A saved lane that no longer exists in the project's columns is ignored, and a newly added column starts expanded.
4. [ ] **Given** storage is blocked or holds unreadable data, **when** the board loads, **then** it falls back to the defaults without an error, the way filters and sort already do.
5. [ ] Every preference key uses the existing `diskette.` prefix, and one place in the code lists what is saved.

### Feature checklist

#### Settings entry

N/A: the preferences are saved as the user changes the board; there is nothing to configure in the Settings modal.

#### Keyboard shortcut

N/A: no new action. Collapsing a lane and toggling the sidebar keep their current keys.

#### Context menu entry

N/A: no new action.

#### Keyboard navigation

N/A: no new control. A lane collapsed from the keyboard is saved the same way as one collapsed with the mouse.

#### Accessibility

A restored collapsed lane renders with `aria-expanded="false"` and the `Expand <lane>` label, as a lane collapsed by hand does. No new announcements.

#### Components and styling

N/A: no visible change and no new component. One new module, `web/src/preferences.js`, lists the storage keys.

#### Responsive layout

At 1440 px the sidebar takes its saved state. At 390 px the sidebar sheet starts closed whatever was saved, and toggling it there saves nothing.

#### Read-only board

The same as a writable board: the preferences are local to the browser and change nothing on the server.

#### Empty, loading and error states

Blocked or unreadable storage leaves the defaults silently: every lane expanded, the sidebar shown on desktop, the system theme. No toast.

#### Live updates

A column added or removed by the CLI, an agent or another browser starts expanded or drops out of the saved list. Two tabs each write their own state, and the last write wins on the next reload.

#### CLI, MCP and API parity

Browser only: these are view preferences of one browser.

#### Documentation

N/A: no `--help`, README or wiki page describes the board view preferences.

### Out of Scope

- Syncing preferences across browsers or machines, or saving them on the server.
- The drawer and reading-margin widths, which DEV-0022 covers.
- A "reset view" control.

### Additional Information

- Design: none, no visible change.
- Related: DEV-0022 (drawer widths), DEV-0004 (web board).
- Open questions: should collapsed lanes be saved per project (keyed by the project's folder) or once per browser? Per project is the likely answer, since column names differ between projects.
