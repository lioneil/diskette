---
title: Move the sidebar's user block into the app bar as a user menu
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-04T01:17:20+08:00
updated: 2026-12-15T21:26:41+08:00
rank: 70656
links: {duplicates: [DEV-0233]}
resolved: 2026-12-15T21:26:41+08:00
---

The user block at the foot of the sidebar is removed, and the app bar gains a UserMenu at its right end: the user's avatar as a button that opens a dropdown menu with a Settings item.

### Need / Pain / Gain

The sidebar ends with a user block (`.dk-side-foot` in `components/sidebar/Sidebar.vue`): the avatar, handle and name of the acting identity, or "No identity set" with the `diskette whoami` hint, as one button that opens the Settings modal. The identity sits in the navigation it has nothing to do with, it is gone whenever the sidebar is hidden (`[`) or closed on a phone, and a button that reads as "you" but opens Settings gives no room for anything else about the user. The app bar (`components/shells/AppBar.vue`) is where the board's global controls already are, and an avatar with a menu at its right end is the place users look for their account.

### Business Value

Who the board acts as is visible on every page, with the sidebar shown or hidden, and the user menu gives a home for later per-user actions without crowding the sidebar.

### User Story

As someone working on the board, I want my avatar in the app bar with a menu that opens Settings, so that I can see who I act as and reach my settings from any page.

### Acceptance Criteria

1. [ ] The sidebar no longer has the user block at its foot; the Later section is its last part, and the block's markup, styles and its `Avatar` and `useSettingsModal` imports are removed from `Sidebar.vue`.
2. [ ] The app bar's end group ends with a UserMenu: an icon-only button showing the acting identity's `Avatar` (`meta.me.handle`), or the `nobody` avatar when no identity is set.
3. [ ] Picking the button opens a dropdown menu under it. Its first part names the user: the handle and full name, or "No identity set" with the hint `diskette whoami`. A separator follows, then a Settings item with `IconSettings` and the `Ctrl+,` key (`⌘,` on a Mac) shown after its label.
4. [ ] Picking Settings closes the menu and opens the Settings modal, as `Mod+,` and the app bar's Settings button do.
5. [ ] The menu is the existing `DropMenu`, so it slides and flips to stay in the window, closes on Escape or an outside click, and rises as a bottom sheet at phone width.

### Feature checklist

#### Settings entry

N/A: the menu opens Settings and adds no setting.

#### Keyboard shortcut

Unchanged: `Mod+,` still opens Settings (`composables/useShortcutTable.js`), and no new key opens the user menu.

#### Context menu entry

N/A

#### Keyboard navigation

The UserMenu button is the last Tab stop in the app bar, after the Settings button. Enter, Space or Down opens the menu with focus on its first item; Up and Down move, Home and End go to the first and last item, and the identity rows are skipped. Enter on Settings opens the Settings modal, and closing the modal returns focus to the UserMenu button. Escape closes the menu and returns focus to the button.

#### Accessibility

The button's accessible name is "Account: lioneil" (the handle), or "Account: no identity set", with `aria-haspopup="menu"` and `aria-expanded` tracking the menu. The menu is a `role="menu"` with Settings as a `menuitem`; the identity rows are not focusable items. The avatar's colors are the `Avatar` control's, which pass contrast in both themes; the focus ring is the board's. The menu's motion is `FadeTransition`, which respects reduced motion.

#### Components and styling

Reuses `Button` (icon-only), `Avatar`, `DropMenu` with its `trigger` slot, `IconSettings` and `useSettingsModal`. New: `UserMenu.vue` in `components/shells/` beside `AppBar.vue`, built to the Coding Style Guide in `docs/wiki/coding/vue/`, with classes named after the component. If `DropMenu` cannot draw a non-interactive identity row, it gains that row kind as a prop styled inside `DropMenu`. The mockup of the app bar with the UserMenu, open and closed, in both themes, is approved before the UI is built.

#### Responsive layout

At 1440 px the avatar sits at the right end of the app bar after the Settings button, at the bar's icon button size. At 390 px it stays visible at the end of the bar, and the menu opens as a bottom sheet. No sideways page scroll at either width.

#### Read-only board

A viewer without write access (`can_write` false) sees the same UserMenu and can open Settings, as today. The menu sends nothing to the server.

#### Empty, loading and error states

- Loading: before `meta` loads, the button shows the `nobody` avatar.
- No identity: the `nobody` avatar, and the menu reads "No identity set" with the hint `diskette whoami`.
- Error: none of its own; the menu reads `meta`, whose load failure the board already reports.
- No toast: opening the menu or Settings changes nothing.

#### Live updates

Unchanged: the avatar reads `meta.me`, the same source the sidebar block reads today, so an identity set with `diskette whoami` appears as it does now.

#### CLI, MCP and API parity

Browser only: the menu is navigation to the Settings modal. The identity it shows is set with `diskette whoami` and read from `/api/v1/meta`.

#### Bulk operations

N/A: the menu acts on no tickets.

#### Documentation

No `--help`, README or wiki changes. The Keyboard shortcuts modal is unchanged.

### Out of Scope

- Further items in the user menu (switching identity, theme, About).
- Setting or changing the identity from the browser.
- Changes to the Settings modal itself.

### Additional Information

- Requested by the user on 2026-11-04.
- Open question: the app bar keeps its Settings gear (`components/settings/SettingsTrigger.vue`) beside the new menu, or the gear is removed so the menu is the one Settings button in the bar. Proposed: keep the gear, since this ticket only moves the user block.
