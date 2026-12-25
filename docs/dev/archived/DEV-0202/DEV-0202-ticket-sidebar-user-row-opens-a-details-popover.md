---
title: Sidebar user row opens a details popover
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-26T19:33:55+08:00
updated: 2026-12-26T02:32:00+08:00
links: {relates: [DEV-0024]}
rank: 186368
resolved: 2026-12-26T02:32:00+08:00
---

### Goal

**As someone using the board**, _I want the user row in the sidebar's footer to show who the board thinks I am_, **so that** _I can check my handle, name, email and how this clone picked them without leaving the board or running `diskette whoami`_.

### Need / Pain / Gain

The user row at the bottom of the sidebar (`Sidebar.vue`, the `sidebar-user` `Button` in `sidebar-footer`) opens the Settings modal (`openSettings` from `useSettingsModal`), with the name "You are lioneil. Open settings". The row shows a person, so pressing it and getting Settings is a surprise, and nothing on the board shows the rest of the identity the server already sends: `GET /api/v1/meta` returns `me` with `handle`, `name`, `email`, `kind` and `source` (`api.Me` in `internal/api/api.go`), and `can_write`. Settings stays reachable from the header's gear (`SettingsTrigger.vue`), Ctrl+, and the command palette's "Open settings".

### Business Value

A person, or a team sharing a machine, sees at a glance which member the board writes as and whether this board can write at all, which explains a wrong reporter or a refused edit before it happens. DEV-0024 adds two more ways an identity is chosen (the git user's name and the machine user), and this popover is where the board names them.

### Acceptance Criteria

1. [ ] **When** the user presses the sidebar's user row, **then** a popover opens from the row with their details, and Settings no longer opens from the row.
2. [ ] The popover shows the avatar, name and handle (`AvatarLabel` at `large`), then a details list: Email (when the member has one), Kind ("Agent" when `kind` is `agent`, else "Person"), Identity (how this clone acts as them, from `source`) and Access ("Can edit" when `can_write` is true, else "Read-only board").
3. [ ] The Identity line reads, for each `source`: `set` "Set for this clone with diskette whoami", `git` "Matched from your git email or name", `as` "Given to this process with --as". A `source` the board does not know is shown as written, so DEV-0024's new sources read sensibly before their copy is added.
4. [ ] **Given** no identity (`me` is null), **then** the row still reads "No identity set", and the popover shows "No identity set" with the command to pick one, through `CliHint`:

   ```
   diskette whoami HANDLE
   ```

5. [ ] The popover ends with a Settings button, its hint `Ctrl+,` (`⌘,` on a Mac), which closes the popover and opens the Settings modal.
6. [ ] **Given** a phone width (the sidebar's `isPhone`), **when** the user presses the row, **then** the details open in a bottom sheet with a grabber over a scrim, as the sprint chip's details do (`SprintChip.vue`), focus stays inside the sheet until it closes, and a tap on the scrim or Escape closes it.
7. [ ] On a wider window the popover stays inside the window: it opens above the row, aligned to the sidebar's start edge, and slides or flips when the window is short.
8. [ ] Escape or a click outside closes the popover and returns focus to the row; on a wider window, Tab or focus leaving the popover closes it too.

### Feature checklist

#### Settings entry

N/A: the popover shows facts the server sends. The Settings modal is unchanged, and stays reachable from the header's gear, Ctrl+, the command palette and the popover's Settings button.

#### Keyboard shortcut

None: the row is one Tab stop at the end of the sidebar, and the details need no key of their own. Settings keeps Ctrl+, in the Keyboard shortcuts modal, unchanged.

#### Context menu entry

N/A: the row has no context menu, and the popover holds one action.

#### Keyboard navigation

Tab reaches the row after the sidebar's navigation. Enter or Space opens the popover and moves focus into it, onto the Settings button. On a wider window, Tab closes the popover and the browser moves on, and focus leaving it closes it, as the sprint chip's popover does (`keydown` and `leave` in `useSprintChip.js`). On a phone the sheet keeps focus inside it (`useFocusTrap`, as the sprint chip's sheet does) until it closes. Escape closes either wherever focus is and returns focus to the row. Settings closes the popover and moves focus into the Settings modal, whose Escape returns focus to the row.

#### Accessibility

The row is a button with `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`, named "You are lioneil. Show your details", or "No identity set. Show how to set one". The popover and the sheet have `role="dialog"` and the name "Your details". The details list is a description list, so a screen reader reads each term with its value. Focus rings follow the board's focus style, both themes keep the text at the contrast the sidebar uses, and the sheet's slide joins the `prefers-reduced-motion` rule in `web/src/styles/app.css`, which already stops the sidebar's.

#### Components and styling

Reuses `Popover`, `Sheet`, `SheetGrabber`, `Scrim`, `AvatarLabel`, `DescriptionList` with `DescriptionItem`, `DescriptionTerm` and `DescriptionDetails`, `Button`, `CliHint` and `useMeta`, and follows `SprintChip.vue` with `useSprintChip.js` for opening, placement, the phone sheet and closing. New: the panel's content as a component in `components/shells/`, beside `SprintDetails.vue`, and the opening logic as a composable named after it. The user approves a static mockup of the popover and the phone sheet, in both themes, before the UI is built.

#### Responsive layout

At 1440 px the popover opens above the row, as wide as its content up to the sidebar's width plus a margin, and slides or flips to stay inside the window. At 390 px the sidebar is itself a bottom sheet; the details open in a second bottom sheet over it, full width, with no sideways scroll.

#### Read-only board

A viewer without write access (`can_write` false) sees the same popover, with Access reading "Read-only board". The popover writes nothing, so the server has nothing to refuse.

#### Empty, loading and error states

No identity: "No identity set" with the `diskette whoami HANDLE` command. Before the board's description loads, the row and the popover show that no-identity state, as the row does today. No email: the Email line is left out. No toasts: opening and closing change nothing.

#### Live updates

Unchanged: the identity comes from `GET /api/v1/meta`, which the board loads with `loadMeta` in `useMeta.js`. A `diskette whoami` run in a terminal shows after a reload, as the row's name does today.

#### CLI, MCP and API parity

- CLI: `diskette whoami` prints the handle and name (`whoamiCmd` in `internal/cli/whoami.go`); DEV-0024 adds the source line there.
- API: `GET /api/v1/meta` already returns `me` and `can_write`; no route changes.
- MCP: the server's instructions already name the handle the agent acts as (`New` in `internal/mcpserver/server.go`).

#### Bulk operations

N/A: the popover describes one person, the one this clone acts as.

#### Documentation

N/A: no help text or wiki page names the user row.

### Out of Scope

- Picking or changing the identity from the board: `diskette whoami` stays the way to set it.
- Editing the member's name or email, which are kept in `.diskette/team.yml`.
- Signing out, avatar images and any account features.
- The copy for DEV-0024's new sources, which that ticket adds.

### Additional information

- Source: the user's request on 2026-11-26: "Sidebar footer > User Menu it should open a popover of the user information instead (bottom drawer on mobile)".
- Design: a static mockup of the popover at 1440 px and the bottom sheet at 390 px, in both themes, for the user's approval before the build.
- Related: DEV-0024 (adds the git-name and machine-user identity sources the Identity line names), `SprintChip.vue` (the popover and phone-sheet pattern).
- Archived on 2026-12-26: DEV-0233 replaced the sidebar's user row with the user menu in the app bar, which shows the name and handle. The email, how the clone picked its identity and the write access are not shown there.
- Open questions: none.
