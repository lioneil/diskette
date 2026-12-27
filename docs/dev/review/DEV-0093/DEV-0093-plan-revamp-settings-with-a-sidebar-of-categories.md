# Revamp Settings with a sidebar of categories

**Goal:** Settings shows one category at a time beside a sidebar, with About as the last one.

**Architecture:** `useSettingsCategories` holds the categories and the chosen one. `useSettingsModal.open(category)` names the first to show. `SettingsModal.vue` draws the dialog, `SettingsSidebar.vue` the tabs, `SettingsHeader.vue` and `SettingsList.vue` the phone's header and list, and one section component each category. `useSettingsModalLoad` loads the dialog when it is first opened. `AboutDetails.vue` is shared by the About dialog and the About category.

**Tech stack:** Vue 3. No new dependency.

## Global constraints

- The approved look is the mockup at `docs/dev/in-progress/DEV-0093/progress/mockup/index.html`, with "Title inside a gray sidebar" and "With icons".
- The dialog is 780 px wide and 480 px high, less when the window is smaller, and the sidebar is 200 px wide.
- The strings are exactly: "Settings", "Appearance", "Board", "Project", "This board", "About", "Back to Settings". Every other string in Settings stays as it is.
- No ticket codes or process words in source, tests or source commits. Commit subjects are imperative Conventional Commits with no body, no trailer and no attribution.
- No em or en dashes, in code comments too.
- `tdd: off`.
- The initial JavaScript stays under its 150 KB budget. When it goes over, `App.vue` loads `SettingsModal.vue` with `defineAsyncComponent` when it is first opened. A failed load closes the overlay and shows a warning toast, so the board's shortcuts never stay off.

## Code grounding

- Create: `web/src/composables/useSettingsCategories.js`
  - Reuse: the step by an arrow key mirrors `onKeydown` in `useMarkdownEditorTabs.js`; the width comes from `useMediaQuery`.
  - Composable state: the list, the chosen key and the phone's list flag are at module level, and `wire` creates the watchers once in a detached `effectScope`.
  - Docs: `@returns` on the composable, and a one-sentence block on `wire`, `choose`, `showList` and `onKeydown`.
- Modify: `web/src/composables/useSettingsModal.js`
  - Reuse: `useOverlay`. `open(category)` records what was asked for, and the This board values move out.
  - Shared defaults: `open` gains an optional argument. `useCommands.js`, `useUserMenuDropdown.js` (`modals[key]?.()`) and `useShortcuts.js` pass nothing.
- Create: `web/src/composables/useSettingsDetailsSection.js`
  - Reuse: `useMeta` and `useFormat().listed`, with the code `useSettingsModal.js` had. It loads with the dialog, out of the first load.
  - Docs: `@returns` on the composable.
- Create: `web/src/composables/useSettingsModalLoad.js`
  - Reuse: `useSettingsModal` and `useToast`. Vue's `defineAsyncComponent` with `loadingComponent` and `delay: 0`.
  - Composable state: per call, and `App.vue` is the one caller. `isWanted` follows `isOpen` until the dialog has loaded, so a dialog canceled while loading takes its Escape listener with it.
- Modify: `web/src/App.vue`
  - Reuse: `useSettingsModalLoad`. The static import of `SettingsModal.vue` goes.
- Modify: `web/src/composables/useFocusTrap.js`
  - Reuse: the existing trap. A control with `tabindex="-1"` is no Tab stop.
  - Shared defaults: every caller gets it: `Modal.vue`, `ItemDetail.vue`, `useEpicsSheet.js`, `useWikiPagesSheet.js` and `useSprintChip.js`.
- Modify: `web/src/components/containers/Modal.vue`
  - Shared defaults: a press on the scrim is prevented, so every dialog leaves the focus with its opener.
- Modify: `web/src/components/containers/ModalHeader.vue`
  - Reuse: `Flex`. A new `prepend` slot draws before the title, in a `Flex` with `gap="small"`.
  - Tier and composition: molecule, as before. No new class.
- Create: `web/src/components/containers/NavRow.vue`, moved from `sidebar/NavRow.vue`
  - Folder: two features draw it and no prop holds domain data.
  - Props: a new `link` boolean, as Vuetify's `VListItem` names a row that is clickable with no address. `disabled` comes from `makeDisabledProps`.
  - Reuse: `Button` with `unstyled` for a `link` row. An unstyled `Button` keeps the browser's button look, so the row resets it.
  - Tier and composition: molecule of `Button`, `Flex` and `Block`. An `append` slot draws after the count.
  - Shared defaults: a row with no `to` and no `link` is a `span`, so `Sidebar.vue`'s rows do not change.
- Modify: `web/src/components/sidebar/Sidebar.vue`
  - Reuse: the import follows `NavRow` to `containers/`.
- Modify: `web/src/components/settings/SettingsModal.vue`
  - Tier and composition: `Modal`, `ModalBody`, `Flex`, `Block` and `CloseButton`. `Modal` draws its header from `title`, so Settings leaves `title` out and passes `aria-label="Settings"`.
  - Classes: `settings-modal-*`. Layout: the new `Flex` passes `gap="none"`.
- Create: `web/src/components/settings/SettingsSidebar.vue`
  - Tier and composition: molecule of `Sheet`, `Flex` and `NavRow`, the `tablist`.
  - Classes: `settings-sidebar-*`. State: `useSettingsCategories`.
- Create: `web/src/components/settings/SettingsList.vue`
  - Tier and composition: molecule of `Flex` and `NavRow`, the phone's list.
  - Classes: `settings-list-*`, searched in `web/src`. State: `useSettingsCategories`.
  - Icons: `IconChevronRight` exists.
- Create: `web/src/components/settings/SettingsHeader.vue`
  - Tier and composition: molecule of `ModalHeader`, `Button` and `IconArrowLeft`. State: `useSettingsCategories`. No class.
- Create: `web/src/components/settings/SettingsModalLoading.vue`
  - Reuse: `useEscapeClose` and `useSettingsModal`. It draws nothing. No class.
- Create: `web/src/components/settings/SettingsAppearanceSection.vue`, `SettingsBoardSection.vue`, `SettingsDetailsSection.vue` (This board) and `SettingsAboutSection.vue`
  - Reuse: cut from `SettingsModal.vue` with no change of markup, as `SettingsProjectSection.vue` already is. `SettingsDetailsSection` reads `useSettingsDetailsSection`.
  - Folder: `SettingsAboutSection.vue` imports `about/AboutDetails.vue`.
- Modify: `web/src/components/settings/SettingsSection.vue`
  - Classes: `settings-section-title`, hidden on a phone, where the header names the category.
- Create: `web/src/components/about/AboutDetails.vue`
  - Reuse: the body of `AboutModal.vue`, with its styles.
  - Folder: it stays in `about/`, though `settings/` imports it too. Its content is what About says (the logo, the description, the version, the license and the source), so it belongs to that feature and no shared folder's purpose covers it.
- Create: `web/src/composables/useAboutDetails.js`
  - Reuse: `useMeta`. It asks for the newest version each time About comes on screen.
- Modify: `web/src/composables/useAboutModal.js`, `web/src/components/about/AboutModal.vue`
  - Reuse: the fetch moves to `useAboutDetails`, and `open` returns nothing.
- Create: `web/src/components/icons/IconFolder.vue`, `IconServer.vue`
  - Icons: Lucide. `IconSun`, `IconColumns3` and `IconInfo` exist.
- Modify: `web/tests/SettingsModal.test.js`
  - Tests: opens each category it checks. No new test file.
- Modify: `README.md`
  - The configuration section names the Project category.
- Storage: none. Layers: only the web board.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-4, AC-8, AC-13, AC-14 | VP-1, VP-2, VP-3 | Task 1, `web/tests/SettingsModal.test.js` |
| US-2 | AC-5 to AC-8 | VP-2 | Task 1 |
| US-3 | AC-9, AC-10, AC-14 | VP-3 | Task 1 |
| US-4 | AC-11 | VP-1 | Task 1 |
| US-5 | AC-12 | VP-2 | Task 1, `web/tests/SettingsModal.test.js` |

## Phase 1: Settings by category

### Task 1: the sidebar and the categories

**Kind:** peripheral
**Breaking cases:** Settings closed on Board and opened again starts on Appearance (targets a chosen category that is kept); the window is resized across 760 px with a category open (targets a phone view that keeps its own state)

**Interfaces:**

```
useSettingsCategories() -> {
    categories: { key, title, icon }[]
    chosen: Ref<string>
    isPhone: Ref<boolean>
    isListShown: Ref<boolean>
    heading: ComputedRef<string | undefined>
    choose(key: string): void
    showList(): void
    onKeydown(e: KeyboardEvent): void
}
useSettingsModal() -> {
    isOpen: ComputedRef<boolean>
    asked: ShallowRef<{ category?: string }>
    open(category?: string): void
    close(): void
    toggle(): void
}
useSettingsDetailsSection() -> { meta, me, address, keysLine, identityLine }
useSettingsModalLoad() -> { SettingsModal: Component, isWanted: Ref<boolean> }
NavRow: props { to, link: boolean, active, count, disabled }, slots { icon, default, append }
ModalHeader: slots { prepend, default }
```

- [x] **Step 1:** Cut the sections and `AboutDetails` out of the two dialogs with no visible change.
- [x] **Step 2:** Add the categories and the sidebar, and lay out the dialog as the mockup shows it.
- [x] **Step 3:** Add the phone's list, back button and focus.
- [x] **Step 4:** Choosing About loads the project's details again, as `useAboutModal.js` does.
- [x] **Step 5:** Update `web/tests/SettingsModal.test.js`, check it in Chrome, and commit: `feat: list the settings by category in a sidebar`.

### Testing

- [x] **Unit** · `web/tests/SettingsModal.test.js`: the settings in their categories each opened by name.
- [x] **Feature** · N/A: the board's behavior is checked in Chrome, by the project's testing policy.
- [x] **Verification** · Spec VP-1 to VP-3.

##### Manual *(covers VP-1 to VP-3)*

The User Testing Guide's steps, run in Chrome on a scratch board.

## User Testing Guide

*Rehearsed 2026-12-27: driven once, 1 step corrected and re-driven.*

*Needs you: Setup step 2 (start the board).*

### Setup

1. The scratch project is already made. To start over, run this again:

   ```
   /tmp/claude-1000/s/804230398688/scratchpad/settings/setup.sh
   ```

2. Start its board, and stop it with Ctrl+C when you finish:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/settings/project
   XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/settings/config /storage/development/lioneil/diskette/diskette serve --port 7794 --open
   ```

### Walkthrough *(covers VP-1 to VP-3)*

1. Press Ctrl+, and expect Settings on Appearance, with five categories in a gray sidebar.
2. Pick Retro Dark as the theme, and expect the board to change at once.
3. Press Board, and turn on "Show epics on the board". Expect the epic `INK-0002` in the Backlog lane behind the dialog.
4. Press Board in the sidebar again to move the focus there, then press Down three times, and expect Project, This board and About, with the dialog the same size.
5. Expect the logo, the version, the license and the source in About.
6. Press Escape, then Ctrl+, again. Expect Appearance.
7. Narrow the window to a phone's width, open Settings from the user menu, and expect a list. Open Project, press the back button, and expect the list with Project focused.

### Cleanup

1. Stop the board with Ctrl+C.
2. Remove the scratch project and its configuration:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/settings
   rm -r project config
   ```
