---
title: Move the user menu to the app bar
type: feature
priority: Medium
reporter: lioneil
labels: [web, v1]
points: 8
sprint: SPRINT-0009
created: 2026-12-15T06:51:57+08:00
updated: 2026-12-15T21:26:42+08:00
links: {relates: [DEV-0202, DEV-0190]}
rank: 212992
resolved: 2026-12-15T21:26:42+08:00
---

### Goal

**As someone using the board**, _I want my user menu in the app bar, with who I am, the keyboard shortcuts, settings, an About dialog and a link to GitHub_, **so that** _the board's personal and help entries are in one place where people expect them, and I can see which version I run and where the project lives_.

### Need / Pain / Gain

The user row at the foot of the sidebar (`Sidebar.vue`, the `sidebar-user` `Button` in `sidebar-footer`) shows a person but opens the Settings modal (`openSettings` from `useSettingsModal`), which surprises, and it is gone whenever the sidebar is hidden. The board has no About dialog, nothing on it says which version is running, and nothing links to the repository. The user asked on 2026-12-15 to move the user menu to the app bar as a proper dropdown.

### Business Value

The app bar's end, where most web apps keep the account menu, gains one entry for identity, help and settings that works with the sidebar hidden and at phone width. The About dialog gives a person reporting a problem the version to quote, and the GitHub link sends them to the repository once it is public.

### Acceptance Criteria

1. [ ] The app bar's end (the `append` slot of `AppBar` in `layouts/default.vue`) ends with a user menu button showing the viewer's avatar: `Avatar` at its default 24 px size, without its ring, in the bar's extra-small icon button, which makes the button 30 px with its border. The button is round: its hover fill and focus ring are circles. Its accessible name is "User menu, signed in as HANDLE", or "User menu" when there is no identity.
2. [ ] **When** the user presses the button, **then** `UserMenuDropdown` opens below it, aligned to the window's end edge, and stays inside the window.
3. [ ] The menu starts with the viewer's handle, with the name in dimmer text on the line under it, read-only and not focusable, then a separator. With no identity (`meta.me` is null) it reads "No identity set".
4. [ ] Then the items, in this order, each with an icon:
   - Keyboard shortcuts, with the hint `?`, which opens the Keyboard shortcuts modal (`useShortcutsModal`).
   - Settings, with the hint `Ctrl+,` (`⌘,` on a Mac), which opens the Settings modal (`useSettingsModal`).
   - About, which opens the new About modal.
   - GitHub, a link to https://github.com/lioneil/diskette that opens in a new tab, with Tabler's `brand-github` icon (Lucide has none) and the external link icon at the row's end.
5. [ ] Picking an item closes the menu before it acts. Escape closes the menu and returns focus to the button. A click outside closes the menu and leaves focus where the click lands, as every menu on the board does.
6. [ ] The About modal, in the shared modal shell and titled "About Diskette", shows the Diskette mark (`IllustrationDiskette`), the name in the serif face, the line "A local-first issue tracker that keeps its tickets as markdown files in your git repo.", the version, the license (GNU GPL v3.0 only, linking to `LICENSE` on GitHub) and the source (github.com/lioneil/diskette, linking to the repository), with a Close button at the right of its footer. Both links open in a new tab.
7. [ ] The version is the one `diskette --version` prints: `GET /api/v1/meta` gains a `version` field from the same stamped variable, which reads `dev` in a build without a stamp.
8. [ ] The sidebar's footer user row is removed, and the sidebar keeps its navigation. The app bar's Keyboard shortcuts button (`ShortcutsTrigger`) and Settings gear (`SettingsTrigger`) are removed, since the menu's rows replace them, and the user menu button follows the live status.
9. [ ] At 390 px the menu opens as a bottom sheet with a grabber over a scrim, as the sprint chip's details do (`SprintChip.vue`), and the app bar shows the button without a sideways scroll.

### Feature checklist

#### Settings entry

N/A: the menu is fixed. Settings itself is unchanged. The menu replaces the app bar's gear as its button, beside `Ctrl+,` and the command palette.

#### Keyboard shortcut

None for the menu: its items keep their own keys, `?` for Keyboard shortcuts and `Ctrl+,` for Settings, shown as key caps (`KeyCombo`) at the end of their rows. About and GitHub get none. The Keyboard shortcuts modal is unchanged.

#### Context menu entry

N/A: the menu belongs to the viewer, and no card, drawer or lane menu changes.

#### Keyboard navigation

The button is in the app bar's Tab order after the live status. Enter, Space or Down Arrow opens the menu and focuses the first item; Up Arrow opens it on the last. Up and Down Arrow move between items and wrap, Home and End go to the first and last, Enter or Space picks the focused item, and Escape closes the menu with focus back on the button. Tab closes the menu and moves on. The read-only identity rows and the separator are skipped. After Keyboard shortcuts, Settings or About, focus goes into the opened modal, and closing that modal returns focus to the menu button.

#### Accessibility

The button has `aria-haspopup="menu"` and `aria-expanded`; the list is a `menu` with `menuitem` rows and a `separator`, and the identity rows are presentational text the menu's accessible name includes ("Signed in as HANDLE, NAME"). GitHub is a `menuitem` link whose name ends "(opens in a new tab)". Focus rings show on the button and the focused row in all four themes, the hint text meets contrast in each, and the sheet and menu open without motion under reduced motion. The About modal has a heading the dialog is labelled by, and focus starts on its Close button.

#### Components and styling

New: `UserMenuDropdown.vue` (the button and its menu) and `AboutModal.vue` with its open composable, in a feature folder, both built from existing parts: `DropMenu` with `DropMenuList` and `DropMenuRow` (as `EpicsMenu.vue` uses them), `Avatar`, `KeyCombo`, `Modal` with `ModalHeader`, `ModalBody` and `ModalFooter`, `Sheet` and `SheetGrabber` for the phone, and Lucide icons in the `icons/` format. The GitHub icon is checked against `docs/wiki/coding/vue/icons.md` (Lucide first, Tabler's brand icon as the fallback). A static mockup of the app bar with the open menu and the About modal, in all four themes and at 390 px, is approved before the build.

#### Responsive layout

At 1440 px the button is at the end of the app bar and the menu opens below it. At 390 px the button keeps its place, the menu opens as a bottom sheet, and the About modal fills the width the shared modal shell gives a phone. No sideways page scroll at either width.

#### Read-only board

The menu and the About modal read the same for a viewer without write access (`can_write` false): every item only opens a dialog or a link. The Settings modal keeps its own read-only behavior.

#### Empty, loading and error states

With no identity, the identity row reads "No identity set". Before `/api/v1/meta` answers, the button shows an empty avatar and the menu shows "No identity set". When the version is missing from an older server's meta, the About modal leaves the Version line out. No toast: nothing changes data.

#### Live updates

Unchanged: the identity and the version come from `/api/v1/meta` when the board loads, and a `diskette whoami` change shows after `serve` restarts, as today.

#### CLI, MCP and API parity

The identity is `diskette whoami`, and the version is `diskette --version`. `GET /api/v1/meta` gains `version`; no MCP tool or other route changes. The menu itself is browser only, since it opens browser dialogs.

#### Bulk operations

N/A: the menu acts on the viewer, never on tickets.

#### Documentation

The README's Screenshots section shows the sidebar's footer row in four screenshots and the three theme shots. DEV-0241 takes them again. The README has no other mention of the row.

### Out of Scope

- The identity details of DEV-0202's popover: email, member kind, how this clone picked the identity, and write access.
- Signing in, signing out or switching identity from the board.

### Additional information

- Source: the user's request in the session of 2026-12-15.
- Design: a static mockup before the build, as Components and styling says.
- Related: DEV-0202 (the sidebar user row popover this replaces), DEV-0190 (stamps the version the About modal shows; whichever of the two is built first adds the `Version` variable in `internal/cli/root.go`, and `serve` passes it to the server for `/api/v1/meta`), DEV-0024 (the identity the menu names).
- Open questions: none.

### Amendments

- 2026-12-15, design: criterion 1 names the avatar size. The mockup first used the 16 px avatar, whose 7 px initials were hard to read, and the user chose the larger one on approving the mockup. Criterion 3 places the name under the handle, criterion 4 names the GitHub row's icons, and criterion 6 names the title, the mark and the Source line, as the approved mockup shows them.
- 2026-12-15, implementation: criterion 1 changed from "which makes the button 28 px" to "30 px with its border". The 28 px left out the button's 1 px border; the approved mockup's button also measures 30 px.
- 2026-12-15, review: criterion 1 adds a round button, which the user asked for after the build: the square hover fill and focus ring around the round avatar are now circles. Criterion 5 changed from "Escape or a click outside closes the menu and returns focus to the button" to Escape returning focus and a click outside leaving it where the click lands; the user chose this over changing every menu on the board, and it matches the menu button pattern. The Keyboard shortcut and Components items name `KeyCombo` and `Avatar`, the parts the rows and the button draw, in place of `KeyHint` and `AvatarLabel`.
- 2026-12-15, review: criterion 8 adds the removal of the app bar's Keyboard shortcuts button and Settings gear, which the user asked for after the build, since the menu's Keyboard shortcuts and Settings rows replace them; the Out of Scope line that deferred it is removed. The approved mockup still shows the two buttons, and the user's request supersedes it there. Both keep their keys (`?` and `Ctrl+,`) and their command palette entries.
- 2026-12-15, sign-off: the Documentation item's screenshots moved to DEV-0241, which the user chose at sign-off over retaking them in this ticket, since the Inkwell demo project they show must be rebuilt first.
