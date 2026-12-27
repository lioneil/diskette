# Revamp Settings with a sidebar of categories

**Goal:** Settings shows one category at a time beside a sidebar, with About as the last one.

**Architecture:** `useSettingsCategories` holds the categories and the chosen one. `useSettingsModal.open(category)` names the first to show. `SettingsModal.vue` draws the dialog, `SettingsSidebar.vue` the tabs, and one section component each category. `AboutDetails.vue` is shared by the About dialog and the About category.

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

- Create: `web/src/composables/useSettingsCategories.js`: the list (key, title, icon) and the chosen key at module level, the step by an arrow key. The step mirrors `useMarkdownEditorTabs.js`.
- Modify: `web/src/composables/useSettingsModal.js`: `open(category = 'appearance')`. Callers that pass an event or an argument by accident: `useCommands.js`, `useUserMenuDropdown.js` (`modals[key]?.()`), `useShortcuts.js`; each passes nothing.
- Modify: `web/src/components/sidebar/NavRow.vue`: `makeTagProps` with a `span` default, so a row can be a button. Existing callers keep a link or a span.
- Create: `web/src/components/settings/SettingsSidebar.vue`: molecule of `Flex` and `NavRow`, the `tablist`.
- Create: `web/src/components/settings/SettingsAppearanceSection.vue`, `SettingsBoardSection.vue`, `SettingsDetailsSection.vue` (This board) and `SettingsAboutSection.vue`, cut from `SettingsModal.vue` with no change of markup, as `SettingsProjectSection.vue` already is.
- Create: `web/src/components/about/AboutDetails.vue`: the body of `AboutModal.vue`, with its styles.
- Modify: `web/src/components/settings/SettingsModal.vue`, `web/src/components/about/AboutModal.vue`.
  - `Modal` draws its header from `title`, so Settings leaves `title` out, passes `aria-label="Settings"`, and draws its own heading and close button. On a phone it draws `ModalHeader` with the back button.
- Icons: `IconSun`, `IconColumns3` and `IconInfo` exist. New Lucide icons: `IconFolder.vue` and `IconServer.vue`.
- Tests: `web/tests/SettingsModal.test.js` opens each category it checks. No new test file.
- Classes: named after each component, and searched in `web/src` first.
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
useSettingsCategories() -> { categories, chosen: Ref<string>, choose(key: string): void, onKeydown(e: KeyboardEvent): void }
useSettingsModal().open(category?: string): void
```

- [ ] **Step 1:** Cut the sections and `AboutDetails` out of the two dialogs with no visible change.
- [ ] **Step 2:** Add the categories and the sidebar, and lay out the dialog as the mockup shows it.
- [ ] **Step 3:** Add the phone's list, back button and focus.
- [ ] **Step 4:** Choosing About loads the project's details again, as `useAboutModal.js` does.
- [ ] **Step 5:** Update `web/tests/SettingsModal.test.js`, check it in Chrome, and commit: `feat: list the settings by category in a sidebar`.

### Testing

- [ ] **Unit** · `web/tests/SettingsModal.test.js`: the settings in their categories and opening on a named one.
- [ ] **Feature** · N/A: the board's behavior is checked in Chrome, by the project's testing policy.
- [ ] **Verification** · Spec VP-1 to VP-3.

##### Manual *(covers VP-1 to VP-3)*

The User Testing Guide's steps, run in Chrome on a scratch board.

## User Testing Guide

*Rehearsed 2026-12-27: driven once, 3 steps corrected and re-driven.*

*Needs you: Setup step 2 (start the board).*

### Setup

1. Make the scratch project:

   ```
   /tmp/claude-1000/s/804230398688/scratchpad/settings/setup.sh
   ```

2. Start its board, and stop it with Ctrl+C when you finish:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/settings/project
   XDG_CONFIG_HOME=../config /storage/development/lioneil/diskette/diskette serve --port 7794 --open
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
