# Move the user menu to the app bar

**Goal:** Add a user menu button at the end of the app bar that opens the viewer's identity, Keyboard shortcuts, Settings, a new About modal and a GitHub link; report the server's version in `/api/v1/meta` for the About modal; and remove the sidebar's footer user row.

**Architecture:** One phase. The server's `/api/v1/meta` gains `version`, set once by `serve` from the same variable `diskette --version` prints. `DropMenu` gains three parts the menu needs and no menu has today: a `prepend-item` slot drawn above the rows, row keys `kbd` (key caps at the row's end) and `href` (a row that opens a link in a new tab), and Up and Down on a closed action menu's trigger. A new `components/user-menu/` folder holds `UserMenuDropdown` (the button and its menu) and `UserMenuIdentity` (the handle and name above the rows); a new `components/about/` folder holds `AboutModal`, opened through `useAboutModal` as the Keyboard shortcuts modal is through `useShortcutsModal`. The README's seven screenshots are taken again.

**Tech stack:** Go (`internal/api`, `internal/httpserver`, `internal/cli`); Vue 3 with the board's containers, controls and Lucide or Tabler icons; Vitest with happy-dom for the one web test; headless Chrome for the Manual and the screenshots.

## Global constraints

- The approved mockup is `docs/dev/in-progress/DEV-0233/mockup/index.html`. Every visible change it shows is built as it shows it, with the three changes the user asked for after the build: the user menu button is round (its hover fill and focus ring are circles), the app bar's Keyboard shortcuts button and Settings gear are removed so the user menu button follows the live status, and the About modal matches the mockup as it renders (the description on two lines at the body's width). Any other visible difference is a regression. The visible changes the mockup shows: the 30 px user menu button with the 24 px avatar at the app bar's end, after the Settings gear; the open menu (identity, separator, four rows with icons, the two key hints and the external link icon); the no-identity menu; the 390 px bottom sheet with its grabber over a scrim; the About modal at 1440 px and 390 px; the sidebar without its footer row.
- The menu's copy, whole: the identity reads the handle, with the name under it, or `No identity set`; the rows read `Keyboard shortcuts`, `Settings`, `About`, `GitHub`. The button's accessible name is `User menu, signed in as HANDLE`, or `User menu` with no identity; its title is `User menu`. The menu's accessible name is `Signed in as HANDLE, NAME` (`Signed in as HANDLE` when the name is empty), or `No identity set`. The GitHub row's accessible name is `GitHub (opens in a new tab)`.
- The About modal's copy, whole: the title `About Diskette`; the name `Diskette`; the line `A local-first issue tracker that keeps its tickets as markdown files in your git repo.`; the terms `Version`, `License`, `Source`; the values the version, `GNU GPL v3.0 only` (a link to https://github.com/lioneil/diskette/blob/main/LICENSE) and `github.com/lioneil/diskette` (a link to https://github.com/lioneil/diskette); the footer button `Close`. Each link's accessible name ends `(opens in a new tab)`.
- No ticket code, plan or task label in source, tests or commit messages. Commit subjects are imperative Conventional Commits, with no trailer and no attribution of any kind.
- A prop that a factory in `web/src/props/` declares comes from that factory. A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`. Every class is named after its component in whole words and is searched in `web/src` before use. No class, lint suppression or rule exception is added only to make lint pass.
- `defineEmits` has a call-signature `@type`, every `defineProps` key has a JSDoc comment, and every composable and helper has `@param` and `@returns`.
- No em or en dashes in code, comments or copy.
- Servers run in the foreground and are stopped before an agent finishes; none is left running.

## Code grounding

- Modify: `internal/api/api.go`: `type Meta` gains a `Version` string field, JSON name `version`, after `Today`; its doc comment adds "Version is the release version `diskette --version` prints, `dev` in a build without one."
  - Layers: the API changes. The CLI's `--version` already prints `Version` (`internal/cli/root.go`, `root.Version = Version`). No MCP tool changes: the MCP server already names itself with the version (`internal/httpserver/mcp.go`, `mcpserver.New(acting, &s.mu, s.version)`).
  - Tests: none added under Testing effort (the field is a pass-through, not business logic). The existing meta tests in `internal/httpserver/api_test.go` keep passing.
- Modify: `internal/httpserver/server.go`: new method `func (s *Server) SetVersion(version string)`, "SetVersion sets the release version `/api/v1/meta` reports and the MCP server names itself with. Call it before serving." It sets `s.version`. The `version` field's comment moves out of the `tokens` comment.
  - Reuse: mirrors `AllowWrites` in the same file, a setter called once before serving.
  - Shared defaults: `EnableMCP` loses its `version` parameter, so its two callers change: `internal/cli/serve.go` (`srv.EnableMCP(Version, tokenLookup(...))`) and `internal/httpserver/mcp_test.go:31` (`h.EnableMCP("test", ...)`, which becomes `h.SetVersion("test")` then `h.EnableMCP(...)`).
- Modify: `internal/httpserver/mcp.go`: `EnableMCP(tokens func(token string) (handle string, ok bool, err error))`; its comment drops the version.
- Modify: `internal/httpserver/api.go`: `meta` sets `Version: s.version` in the `api.Meta` literal; its doc comment names the version.
- Modify: `internal/cli/serve.go`: after `srv := httpserver.New(s, assets)`, call `srv.SetVersion(Version)`, then `srv.EnableMCP(tokenLookup(s.Config().Dir, a.stderr))`.
- Modify: `web/src/api/meta.js`: the `Meta` typedef gains `@property {string} [version] - The release version diskette --version prints, "dev" in a build without one, and missing from an older server.`
- Modify: `web/src/composables/useDropMenu.js`: the `MenuItem` typedef gains `@property {string[]} [kbd] - The keys of the item's shortcut, drawn as key caps at the row's end, as KeyCombo takes them.` and `@property {string} [href] - The address the item opens in a new tab: the row is a link.`
  - `keydown`: on a focused row whose item has `href`, Space clicks the row (`list[i].click()`) and the event's default is prevented, so Space opens the link as Enter does natively. Enter needs no change: the row is an anchor, and its native activation clicks it, which runs `pick`.
  - `triggerKeydown`: for an action menu (`props.role === 'menuitem'`) that is closed, with no modifier held, Down opens the menu with its first row focused and Up opens it with its last row focused, and the event's default is prevented. Keep `const el = e.currentTarget` before awaiting, since the event's `currentTarget` is null after dispatch: `show(el).then(() => { if (e.key === 'ArrowUp') focusRow(rows().length - 1); })`. The radio menu's branch is unchanged.
  - Shared defaults: only a trigger that binds the `keys` slot prop gets the new keys. The four that bind it today are radio menus: `SelectField.vue`, `SortControl.vue`, `TicketTypeMenu.vue` (each `role="menuitemradio"`) and `FieldChip.vue` (its `role` prop defaults to `menuitemradio`; check no caller passes `menuitem`). The action menus (`TicketMenu.vue`, `SprintGroup.vue`, `PlanningRowMenu.vue`, `EpicsMenu.vue`) bind only `toggle`, so they keep their keys.
  - Composable state: unchanged; no new state.
- Modify: `web/src/components/containers/DropMenuRow.vue`: draws the two new row keys.
  - `row.kbd`: a `KeyCombo` (`web/src/components/display/KeyCombo.vue`, which draws `Mod` as Ctrl or the Command key) at the row's end, after the label, with `margin-left: auto` as `.drop-menu-row-note` has. Class `drop-menu-row-keys` (search `web/src` first).
  - `row.href`: the row's `Button` takes `:href="row.href"`, `target="_blank"` and `rel="noopener"`, so it renders an anchor (`Button.vue` renders `a` when `href` is set). After the label, a `VisuallyHidden` (`web/src/components/display/VisuallyHidden.vue`) reads ` (opens in a new tab)`, and the row ends with `IconExternalLink` at `size="default"` in `--text-dim`, class `drop-menu-row-external`. The anchor row looks like the other rows: no underline, the same color.
  - Reuse: `KeyCombo` is what `CommandPaletteDialog.vue` draws for a command's `kbd`, and the key name `kbd` matches its items (`useCommands.js`, `kbd: ['mod', ',']`). The new-tab anchor mirrors `DocumentDrawer.vue`'s Open file button (`:href`, `target="_blank"`, `rel="noopener"`).
  - Props: none added; the row's data comes through `row`.
  - Docs: the header comment names the two keys; the `row` prop's JSDoc lists `kbd` and `href`.
- Modify: `web/src/components/containers/DropMenu.vue`: a `prepend-item` slot, the name Vuetify's `VSelect` gives the slot drawn before a menu's items. It is drawn inside `DropMenuList`, before the rows, in a `Block` with `role="presentation"`, and receives `phone` (the menu is the phone's bottom sheet). The header comment documents the slot and the two new row keys.
  - Tier: container; unchanged parts.
- Create: `web/src/components/icons/IconBrandGithub.vue`: Tabler's `brand-github`, outline, from https://raw.githubusercontent.com/tabler/tabler-icons/main/icons/outline/brand-github.svg.
  - Icons: Lucide has no GitHub icon (its `github.svg` is gone from the repository), so `docs/wiki/coding/vue/icons.md` "Lucide first, Tabler as the fallback, copied verbatim" applies. The file follows that guide's format, as `IconInfo.vue` does, with the comment `<!-- Tabler "brand-github", https://tabler.io/icons/icon/brand-github -->` above the template. `local/icon-shape` passes.
- Create: `web/src/components/user-menu/UserMenuIdentity.vue`: the viewer's handle and name above the menu's rows.
  - Props: `handle` (String, `''`), `name` (String, `''`), `phone` (Boolean). No factory in `web/src/props/` declares any of them.
  - Tier and composition: molecule. A `Flex direction="column" gap="none"` with two `Block tag="span"`. With no handle, one span reads `No identity set`.
  - Classes: `user-menu-identity`, `user-menu-identity-handle`, `user-menu-identity-name`, `user-menu-identity-empty`, `user-menu-identity-phone`, each searched in `web/src`. Styles from the mockup's `styles/mockup.css` (the `.user-menu-identity` rules): padding `6px 10px 8px`, `font-size: 13px`, `line-height: 1.25`, `cursor: default`; the handle `font-weight: 700` in `--text`; the name `--fs-xs` in `--text-dim`, cut with an ellipsis on one line; the empty text `font-weight: 700` in `--text-dim`; on the phone sheet `--fs-base`, with the name at `--fs-sm`.
- Create: `web/src/components/user-menu/UserMenuDropdown.vue`: the app bar's user menu button and its menu.
  - Reuse: `DropMenu` with `role="menuitem"` and `:keep-open="false"`, as `TicketMenu.vue` uses it with a trigger slot. Items, in order:

    ```
    { separator: true }
    { key: 'shortcuts', label: 'Keyboard shortcuts', icon: IconKeyboard, kbd: ['?'] }
    { key: 'settings', label: 'Settings', icon: IconSettings, kbd: ['Mod', ','] }
    { key: 'about', label: 'About', icon: IconInfo }
    { key: 'github', label: 'GitHub', icon: IconBrandGithub, href: 'https://github.com/lioneil/diskette' }
    ```

  - The trigger, from the `trigger` slot's `open`, `toggle` and `keys`:

    ```
    Button (icon, size x-small, aria-label, aria-haspopup="menu", :aria-expanded="open", title "User menu", @click toggle, @keydown keys)
      Avatar (:handle="me?.handle ?? ''", :ring="false")
    ```

    `Button icon size="x-small"` pads 2px (`.button-icon.button-x-small` in `Button.vue`), so the 24 px avatar makes the 30 px button (with its 1 px border) the mockup shows, with no class of its own. `Avatar` with no handle draws the empty avatar with `IconUser`.
  - The `prepend-item` slot draws `UserMenuIdentity` with the handle, the name and the slot's `phone`.
  - `pick(key)`: `await nextTick()` first, so the menu has closed and given focus back to the button, then `shortcuts` calls `useShortcutsModal().open()`, `settings` calls `useSettingsModal().open()`, `about` calls `useAboutModal().open()`, and `github` does nothing (the anchor opened the link). This mirrors `run` in `useTicketActions.js` ("The menu closes and returns focus to its button after the pick, so the modal opens then and records that button."), and `useOverlay` then gives focus back to the button when the modal closes.
  - The identity comes from `useMeta()` (`meta.value?.me`), as `Sidebar.vue` reads it today.
  - Tier and composition: molecule of `DropMenu`, `Button`, `Avatar` and `UserMenuIdentity`. No native element.
  - Classes: none.
  - Events and docs: no props and no emits; a header comment says what it is.
- Create: `web/src/composables/useAboutModal.js`: the About modal's open state.
  - Reuse: a copy of `useShortcutsModal.js` with the overlay name `about`: `isOpen`, `open`, `close`, through `useOverlay`. Composable state: none of its own; `useOverlay` holds it at module level.
- Create: `web/src/components/about/AboutModal.vue`: the About modal.
  - Reuse: the shell of `ShortcutsModal.vue`: `Teleport to="body"`, `FadeTransition`, `Modal v-if="isOpen" title="About Diskette" autofocus-close @close="close"`, then `ModalBody` and `ModalFooter`.
  - Tier and composition: molecule. In `ModalBody`, a `Flex direction="column" align="center"` at the gap nearest the mockup's `--space-3`, text centered: `IllustrationDiskette` (72 px), the name as a `Block tag="h3"`, the line as a `Block tag="p"`, then a `DescriptionList columns="auto auto"` (with `DescriptionTerm` and `DescriptionDetails`) centered, holding Version (only when `meta.value?.version` is a non-empty string), License and Source. `ModalFooter` holds `Button variant="solid"` reading `Close`, which calls `close`.
  - The two links are native `a` elements with `target="_blank"` and `rel="noopener"`, each with a `VisuallyHidden` ` (opens in a new tab)`; the Source link ends with `IconExternalLink` at `size="default"`. No text-link control exists in `web/src/components/controls/`, and `Button` draws a box in every variant but `plain`, which dims its text to 62% (`.button-variant-plain` in `Button.vue`); `local/molecule-elements` allows `a`.
  - Classes: `about-modal-logo`, `about-modal-name`, `about-modal-description`, `about-modal-link`, each searched in `web/src`. Styles from the mockup's `.about-modal-*` rules: the logo 72 px square, with `--illustration-ink` and `--illustration-tint` set on `about-modal-logo` from the theme's tokens as `docs/wiki/coding/vue/icons.md` says an illustration's user does; the name in `--font-serif` at `--fs-title`, weight 600, `letter-spacing: -0.01em`, `line-height: 1.1`, in `--heading`; the line at `--fs-ui` in `--text-dim`, `max-width: 34ch`; the terms in `--text-dim`; the link `inline-flex` with the small gap.
  - Icons: `IconExternalLink` exists.
- Modify: `web/src/App.vue`: mount `<AboutModal />` after `<ShortcutsModal />`.
- Modify: `web/src/layouts/default.vue`: `<UserMenuDropdown />` after `<SettingsTrigger />` in the `AppBar`'s `#append` slot.
- Modify: `web/src/components/sidebar/Sidebar.vue`: remove the `Block class="sidebar-footer"` and its `sidebar-user` `Button`, the `.sidebar-footer`, `.sidebar-user` and `.sidebar-user:hover` rules, and every import and variable the removal leaves unused (`AvatarLabel`, `useSettingsModal` and `openSettings`, `me`, and `useMeta` and `meta` if nothing else reads them; `Block` and `Button` if nothing else uses them).
- Create: `web/tests/UserMenuDropdown.test.js`: the one web test, for the state a browser cannot reach.
  - Tests: since identity falls back to the git user, then the machine login, `meta.me` is null only when every fallback fails, which a Manual cannot arrange. Two cases: with `me` `{ handle: 'mara', name: 'Mara Quinn' }`, the button's name is `User menu, signed in as mara`, and after a click the menu's name is `Signed in as mara, Mara Quinn` and it shows `mara` and `Mara Quinn`; with `me` null, the button's name is `User menu`, and the open menu's name and text are `No identity set`. Mirror the meta setup of an existing test that renders from `useMeta` (`tests/Sidebar.test.js`).
- Modify: `web/tests/DefaultLayout.test.js`: mock `UserMenuDropdown.vue` with a stub, as the file mocks `SettingsTrigger.vue`, if the real component breaks the file's setup.
- Modify: `docs/assets/img/screenshots/board.png`, `ticket.png`, `planning.png`, `tickets.png`, `board-light.png`, `board-dark.png`, `board-retro-dark.png`: taken again with the new build, since each shows the footer row.
- Layers: the server and API change (`version`). The CLI is unchanged: `diskette --version` and `diskette whoami` already print both values. No MCP tool changes. The web board changes as listed.

## Traceability

The ticket has no numbered user stories; its Goal is one story, and its criteria are numbered 1 to 9.

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| Goal | 1 to 9 | Manual steps 1 to 19 | Tasks 1 to 7, `web/tests/UserMenuDropdown.test.js` |

## Phase 1: the user menu

The whole ticket: the server's version, the menu, the About modal, the sidebar row's removal and the screenshots. Each task builds on the one before, and the phase is tested as one in a real browser.

### Task 1: report the version in the meta

**Kind:** peripheral (a value passed through from the CLI to the board)
**Breaking cases:** a binary stamped `-X github.com/lioneil/diskette/internal/cli.Version=0.1.0-rc.9` answers `"version":"0.1.0-rc.9"` from `/api/v1/meta` (targets the wiring from the CLI variable); a `make build` binary answers `"version":"dev"`.

**Files:**

- Modify: `internal/api/api.go`, `internal/httpserver/server.go`, `internal/httpserver/mcp.go`, `internal/httpserver/api.go`, `internal/cli/serve.go`, `internal/httpserver/mcp_test.go`, `web/src/api/meta.js`

**Interfaces:**

- Consumes: `var Version = "dev"` in `internal/cli/root.go`; `func New(svc *domain.Service, assets fs.FS) *Server`.
- Produces: `func (s *Server) SetVersion(version string)`; `func (s *Server) EnableMCP(tokens func(token string) (handle string, ok bool, err error))`; `api.Meta.Version` as JSON `version`.

- [x] **Step 1: Implement** the changes the Code grounding lists for these files.
- [x] **Step 2: Run the Go checks:**

  ```
  gofmt -l internal
  go vet ./...
  go test ./internal/httpserver/ ./internal/cli/
  ```

  Expect no gofmt output and `ok` for both packages. `Covered by: Manual steps 17 and 18`.
- [x] **Step 3: Commit** with the subject `feat: report the server's version in the meta`.

### Task 2: give the drop menu the user menu's parts

**Kind:** peripheral (UI wiring in a shared container)
**Breaking cases:** Space on the focused GitHub row opens the link once and closes the menu (targets a double open from Space and a click); Up on the closed user menu button opens the menu on GitHub, and Down opens it on Keyboard shortcuts, while Down on a closed Status field chip still steps its radio choice as before (targets the radio menu's branch).

**Files:**

- Modify: `web/src/composables/useDropMenu.js`, `web/src/components/containers/DropMenuRow.vue`, `web/src/components/containers/DropMenu.vue`

**Interfaces:**

- Consumes: `KeyCombo` (`keys: string[]`), `VisuallyHidden`, `IconExternalLink`, `Button` (`href`).
- Produces: `MenuItem.kbd: string[]`, `MenuItem.href: string`; the `prepend-item` slot with the slot prop `phone: boolean`; Up and Down on a closed action menu's bound trigger.

- [x] **Step 1: Implement** the changes the Code grounding lists for these files.
- [x] **Step 2: Run the existing tests for the files:**

  ```
  cd web
  npx vitest run tests/DropMenu.test.js tests/DropMenuList.test.js tests/FieldChip.test.js
  ```

  Expect every test to pass. `Covered by: Manual steps 5 to 10`.
- [x] **Step 3: Commit** with the subject `feat: let a drop menu show key hints, links and a leading item`.

### Task 3: the About modal

**Kind:** peripheral (a new modal built from existing parts)
**Breaking cases:** a meta with no `version` key leaves out the Version term and value, with no empty row (targets an older server); at 390 px the modal is the bottom sheet the shared shell gives a phone, and the links wrap with no sideways scroll (targets the long Source text).

**Files:**

- Create: `web/src/composables/useAboutModal.js`, `web/src/components/about/AboutModal.vue`
- Modify: `web/src/App.vue`

**Interfaces:**

- Consumes: `useOverlay()` (`active`, `open(name)`, `close()`); `useMeta()` (`meta.value?.version`).
- Produces: `useAboutModal(): { isOpen: ComputedRef<boolean>, open: () => void, close: () => void }`; `AboutModal` (no props).

- [x] **Step 1: Implement** the changes the Code grounding lists for these files.
- [x] **Step 2: Run the lint for the new files:**

  ```
  cd web
  npx eslint src/components/about src/composables/useAboutModal.js src/App.vue
  ```

  Expect no problems. `Covered by: Manual steps 11 to 16`.
- [x] **Step 3: Commit** with the subject `feat: add an About modal`.

### Task 4: the user menu in the app bar

**Kind:** peripheral (a new menu built from existing parts)
**Breaking cases:** picking Settings from the menu opens the Settings modal with focus in it, and Escape gives focus back to the user menu button (targets the opener `useOverlay` records, which is the removed menu row when the modal opens before the menu closes); a handle with an empty name gives the menu the name `Signed in as HANDLE` with no trailing comma (targets the name's join).

**Files:**

- Create: `web/src/components/icons/IconBrandGithub.vue`, `web/src/components/user-menu/UserMenuIdentity.vue`, `web/src/components/user-menu/UserMenuDropdown.vue`, `web/tests/UserMenuDropdown.test.js`
- Modify: `web/src/layouts/default.vue`, `web/tests/DefaultLayout.test.js` (only if needed)

**Interfaces:**

- Consumes: `useMeta()` giving `meta` (a ref of `Meta | null`, with `me: { handle, name, source } | null`); `useShortcutsModal().open()`; `useSettingsModal().open()`; `useAboutModal().open()` from `@/composables/useAboutModal.js`, which opens the About modal.
- Produces: `UserMenuDropdown` (no props, no emits).

- [x] **Step 1: Implement** the changes the Code grounding lists for these files, and the test.
- [x] **Step 2: Run the tests:**

  ```
  cd web
  npx vitest run tests/UserMenuDropdown.test.js tests/DefaultLayout.test.js
  npx eslint src/components/user-menu src/components/containers src/components/icons/IconBrandGithub.vue src/layouts
  ```

  Expect both files to pass and no lint problems. Show each new case can fail: change the button's name to `User menu` in both states, run the file and watch the first case fail, then restore it.
- [x] **Step 3: Commit** with the subject `feat: add the user menu to the app bar`.

### Task 5: remove the sidebar's user row

**Kind:** peripheral (markup removal)
**Breaking cases:** N/A: a removal, checked by the sidebar tests and Manual step 2.

**Files:**

- Modify: `web/src/components/sidebar/Sidebar.vue`

- [x] **Step 1: Implement** the removal the Code grounding lists.
- [x] **Step 2: Run the tests and the lint:**

  ```
  cd web
  npx vitest run tests/Sidebar.test.js tests/SidebarColumns.test.js tests/SettingsModal.test.js
  npx eslint src/components/sidebar
  ```

  Expect every test to pass and no lint problems.
- [x] **Step 3: Commit** with the subject `feat: remove the user row from the sidebar`.

### Task 6: review fixes and the user's changes

**Kind:** peripheral (UI fixes and two changes the user asked for after the build)
**Breaking cases:** a Sheet and a Card with no `rounded` keep their radius (`none` and `default`) after they take `rounded` from the new factory, and a Button with no `rounded` keeps its size's radius (targets the factory's defaults); hovering the avatar's center shows `User menu`, with no identity too (targets the avatar's own title).

**Files:**

- Create: `web/src/props/makeRoundedProps.js`, `web/src/components/controls/ExternalLink.vue`, `web/src/composables/useUserMenuIdentity.js`
- Rename: `web/src/composables/useUserMenu.js` to `web/src/composables/useUserMenuDropdown.js`
- Modify: `web/cspell.json`, `web/src/components/controls/Button.vue`, `web/src/components/containers/Sheet.vue`, `web/src/components/containers/Card.vue`, `web/src/components/user-menu/UserMenuDropdown.vue`, `web/src/components/user-menu/UserMenuIdentity.vue`, `web/src/components/about/AboutModal.vue`, `web/src/components/containers/DropMenuRow.vue`, `web/src/composables/useDropMenu.js`, `web/src/layouts/default.vue`, `internal/httpserver/api.go`, `web/tests/UserMenuDropdown.test.js`, `web/tests/DefaultLayout.test.js`
- Delete: `web/src/components/shortcuts/ShortcutsTrigger.vue`, `web/src/components/settings/SettingsTrigger.vue`

- [x] **Step 1: Spelling.** Add `lioneil` to `words` in `web/cspell.json`; `npx cspell --no-progress` exits 0.
- [x] **Step 2: The round button.** Create `makeRoundedProps` holding `rounded`, the radius token scale `Sheet.vue` and `Card.vue` declare today by hand (`'none' | 'x-small' | 'icon-x-small' | 'control' | 'small' | 'button' | 'float' | 'default' | 'dialog' | 'x-large' | 'pill'`), with the JSDoc `The corner radius, on the radius token scale.`, through `applyDefaults` as `makeDisabledProps.js` does. `Sheet` spreads `makeRoundedProps({ rounded: 'none' })` and `Card` spreads `makeRoundedProps({ rounded: 'default' })` in place of their own `rounded` keys. `Button` spreads `makeRoundedProps({ rounded: undefined })`: unset, a button keeps its size's radius; set, a `button-rounded-VALUE` class gives the token's radius, mirroring `sheet-rounded-VALUE` in `Sheet.vue`, and it wins over the size's radius (`.button-icon.button-x-small` sets `--radius-icon-xs`). `UserMenuDropdown`'s button passes `rounded="pill"`, so its hover fill and focus ring are circles.
- [x] **Step 3: Remove the app bar's Keyboard shortcuts and Settings buttons.** Remove `<ShortcutsTrigger />` and `<SettingsTrigger />` and their imports from `web/src/layouts/default.vue`, delete the two component files (nothing else imports them), and remove their two `vi.mock` lines from `web/tests/DefaultLayout.test.js` along with any assertion on their stubs. The keys `?` and `Ctrl+,` and the command palette entries stay.
- [x] **Step 4: The avatar's tooltip.** `UserMenuDropdown` passes `title="User menu"` to its `Avatar`, so the avatar's own title (the name, or `Unassigned` with no identity, from `Avatar.vue`'s `:title`) is replaced. Prove in the browser that the element under the pointer at the avatar's center has the title `User menu`, with an identity and without one; if a fallthrough `title` does not replace the avatar's own, give `Avatar` the way to take one and report it.
- [x] **Step 5: The About modal as the mockup renders.** Remove the description's `max-width: 34ch`, so the line wraps at the modal body's width into two lines as the mockup shows at 1440 px. Make the space between the description and the facts 32 px, as the mockup renders it, and the facts' text `--fs-ui` (14 px), as the mockup's facts inherit. Measure both at 1440 px against the mockup open in the same browser. Drop the `column-gap="large"` that repeats `DescriptionList`'s default, and read the version with `??` in place of `||`.
- [x] **Step 6: The new-tab link control.** Create `ExternalLink.vue` in `components/controls/`: a link that opens in a new tab, built as `Flex tag="a" inline align="center" gap="x-small"` with `:href`, `target="_blank"` and `rel="noopener"`, its default slot, then a `VisuallyHidden` ` (opens in a new tab)`, then `IconExternalLink` at `size="default"` when its `icon` prop is set. Props: `href` (String, required, `The address the link opens in a new tab.`) and `icon` (Boolean, `Whether the link ends with the external link icon.`). Search `external-link` in `web/src` before naming any class. `AboutModal` uses it for the License link and, with `icon`, the Source link, and `.about-modal-link` is removed.
- [x] **Step 7: The identity reads its own state.** Rename `useUserMenu.js` to `useUserMenuDropdown.js` (the composable of `UserMenuDropdown.vue`), and its module-level `items` constant to `ITEMS` (the returned key stays `items`). Create `useUserMenuIdentity.js`, which returns the handle and name from `useMeta()` (`meta.value?.me`), with `@returns` docs. `UserMenuIdentity` reads them from it and keeps only the `phone` prop, which the `prepend-item` slot gives. Its padding becomes `var(--space-1-5) 10px var(--space-2)`; the 10 px matches the rows' horizontal padding in `DropMenuRow.vue`, which has no token.
- [x] **Step 8: Key caps out of the accessible name.** In `DropMenuRow.vue`, the row's `KeyCombo` takes `aria-hidden="true"`, and the row takes `aria-keyshortcuts` built from `row.kbd`: the tokens joined with `+`, with `Mod` written `Meta` on a Mac and `Control` elsewhere (`usePlatform().isMac`), so the rows read `Keyboard shortcuts` and `Settings` to a screen reader.
- [x] **Step 9: Comments.** In `DropMenuRow.vue`, the comment `A row's shortcut sits at its end` becomes `A row's shortcut is drawn at its end`. In `useDropMenu.js`, the comment above the new action-menu branch of `triggerKeydown` gives the reason: Down and Up on a closed menu button open it on its first or last item, as the menu button pattern has them. In `internal/httpserver/api.go`, the doc comment of `meta` names the version.
- [x] **Step 10: Tests.** In `web/tests/UserMenuDropdown.test.js`, keep only the case with no identity (the state a browser cannot reach) and drop the two cases with an identity, which the Manual covers. Run:

  ```
  cd web
  npx vitest run tests/UserMenuDropdown.test.js tests/DefaultLayout.test.js tests/DropMenu.test.js tests/Sheet.test.js tests/Card.test.js tests/Button.test.js
  npx eslint . --max-warnings 0
  npx stylelint "src/**/*.{vue,css}"
  npx cspell --no-progress
  cd ..
  gofmt -l internal
  go test ./internal/httpserver/
  ```

  Expect every test to pass and no lint, style or spelling problem. Run `tests/Sheet.test.js` and `tests/Card.test.js` only if they exist.
- [ ] **Step 11: Commit** each step that changes code on its own, with imperative subjects such as `fix: add lioneil to the spelling words`, `feat: give buttons a rounded prop`, `feat: remove the shortcuts and settings buttons from the app bar`, `fix: show the user menu title over the avatar`, `fix: match the about modal to its design`, `feat: add a link control that opens a new tab`, `refactor: let the identity rows read their own state`, `fix: keep key caps out of menu row names`, `docs: explain the menu trigger keys`, `test: keep only the no identity case`.

### Task 7: the README screenshots

Moved to DEV-0241 at sign-off on 2026-12-15; the steps below stay as the record of the plan.

**Kind:** peripheral (docs images)
**Breaking cases:** N/A: images, compared by eye with the old ones.

**Files:**

- Modify: the seven PNGs under `docs/assets/img/screenshots/`.

- [ ] **Step 1: Rebuild the Inkwell demo project** the screenshots show (key `INK`, name `Inkwell`, the viewer `mara`, Mara Quinn) in the scratchpad from the seven existing images, with the CLI from `make build`, and keep the seed script beside it.
- [ ] **Step 2: Capture** each image again at a 1440 by 900 viewport, device scale factor 1, served by that build: the four main shots (`board.png`, `ticket.png`, `planning.png`, `tickets.png`) in the Retro Light theme and the three theme shots in Light, Dark and Retro Dark (`diskette.theme` set to `retro-light`, `light`, `dark`, `retro-dark` in localStorage before the page loads), each showing the same view and state as the old image, with the pointer off every control, no focus ring and the user menu closed.
- [ ] **Step 3: Compare** each new image with the old one by eye: the only intended difference is the user menu button at the app bar's end and the sidebar without its footer row.
- [ ] **Step 4: Commit** with the subject `docs: retake the README screenshots`.

### Testing

- [x] **Unit** · `web/tests/UserMenuDropdown.test.js`: the names and text with `me` null (the two cases with an identity were dropped in review, under Testing effort). The existing suites for the changed files: `tests/DropMenu.test.js`, `tests/DropMenuList.test.js`, `tests/FieldChip.test.js`, `tests/DefaultLayout.test.js`, `tests/Sidebar.test.js`, `tests/SidebarColumns.test.js`, `tests/SettingsModal.test.js`; `go test ./internal/httpserver/ ./internal/cli/`.
- [x] **Feature** · N/A: no CLI script test covers the meta, and the board's behavior is proven in a real browser by the Manual below.
- [x] **Verification** · Criteria 1 to 9 of the ticket. The Manual below was not driven as written by the controller: the user verified the build and signed off on 2026-12-15. The evidence besides the user's check is the whole-ticket review's headless Chrome run on 54d1b2e2 (stamped `0.1.0-rc.9`) and the fix round's run on its last commit:
  - Criterion 1: pass. A 30 px button with the 24 px avatar after the live status, named `User menu, signed in as lioneil`; round hover fill and focus ring after the fix round; title `User menu` under the pointer.
  - Criterion 2: pass. The menu opens below the button, 8 px from the window's right edge.
  - Criterion 3: pass. The handle with the name under it, then a separator; the no-identity text through `web/tests/UserMenuDropdown.test.js`.
  - Criterion 4: pass. The four rows with icons, the key caps, and GitHub opening one new tab on Space, Enter or a click.
  - Criterion 5: pass. Picks close the menu first; Escape returns focus to the button; a click outside closes it (amended criterion).
  - Criterion 6: pass. The About modal with the mark, the line on two lines at the body's width, the version and both links opening new tabs; Close returns focus to the button.
  - Criterion 7: pass. `/api/v1/meta` answered `"version":"0.1.0-rc.9"` from the stamped build.
  - Criterion 8: pass. No sidebar user row, and no Keyboard shortcuts button or Settings gear in the app bar.
  - Criterion 9: pass. At 390 px the bottom sheet with its grabber over a scrim, and no sideways page scroll.

##### Manual *(covers criteria 1 to 9)*

Run on a stamped build in a scratch project, driving headless Chrome over the DevTools protocol at 1440 by 900, then at 390 by 844, in each of the four themes where a step says so. `S` is `/tmp/claude-1000/s/558495406674/scratchpad/user-menu`.

1. Build the web assets and a binary stamped `0.1.0-rc.9`, then make the scratch project:

   ```
   make build
   go build -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.1.0-rc.9" -o $S/diskette ./cmd/diskette
   mkdir -p $S/proj
   cd $S/proj
   git init -q
   $S/diskette init --key UM --name "User menu"
   $S/diskette team add lioneil --name "John Lioneil Dionisio"
   $S/diskette whoami lioneil
   $S/diskette new "First ticket"
   $S/diskette serve --port 7790
   ```

   Open http://127.0.0.1:7790/ in the browser. (criteria 1, 8)
2. Expect the app bar's end to read, in order: the sprint chip, the live status, then a round 30 px button showing `JL` in a 24 px avatar, with the accessible name `User menu, signed in as lioneil` and `aria-expanded="false"`. Expect the sidebar to end after Coming Soon's rows, with no user row. (criteria 1, 8)
3. Hover the user menu button: expect a round hover fill, and the tooltip `User menu` from the element under the pointer (`document.elementFromPoint` at the avatar's center has the title `User menu`). Tab to it from the live status: expect a round focus ring. Expect no Keyboard shortcuts button and no Settings gear in the app bar. (criteria 1, 8)
4. Click the button: expect the menu below it, its right edge 8 px from the window's edge, `aria-expanded="true"`, the menu named `Signed in as lioneil, John Lioneil Dionisio`, and in order `lioneil` with `John Lioneil Dionisio` under it, a separator, Keyboard shortcuts with `?`, Settings with `Ctrl` `,`, About, and GitHub with the external link icon, each with its icon, as the mockup's section 2 shows. (criteria 2, 3, 4)
5. Press Escape: expect the menu closed and focus on the button. Press Down: expect the menu open with Keyboard shortcuts focused. Press Up from Keyboard shortcuts: expect GitHub focused (wrap). Press Home, then End: expect Keyboard shortcuts, then GitHub. Press Escape, then Up on the button: expect the menu open on GitHub. (criterion 5)
6. Press Tab with the menu open: expect the menu closed. Open it, then click outside it on an empty part of the board: expect it closed, with focus where the click landed (the page body). (criterion 5)
7. Open the menu and pick Keyboard shortcuts with Enter: expect the menu closed, then the Keyboard shortcuts modal with focus in it. Press Escape: expect focus on the user menu button. (criteria 4, 5)
8. Open the menu and pick Settings with a click: expect the Settings modal. Press Escape: expect focus on the user menu button. (criteria 4, 5)
9. Open the menu, focus GitHub, and press Space: expect one new tab at https://github.com/lioneil/diskette and the menu closed. Repeat with Enter, and with a click: one new tab each time. Expect the GitHub row's accessible name `GitHub (opens in a new tab)`. (criterion 4)
10. Open the menu in each of the Dark, Retro light and Retro dark themes: expect the hint text and the focused row readable, as the mockup shows them in that theme. (criterion 4)
11. Open the menu and pick About: expect the About modal titled `About Diskette`, focus on its header close button, and in order the diskette mark, `Diskette` in the serif face, the line, then `Version 0.1.0-rc.9`, `License GNU GPL v3.0 only` and `Source github.com/lioneil/diskette`, with `Close` at the right of the footer, as the mockup's section 5 shows. (criteria 6, 7)
12. Click `GNU GPL v3.0 only`: expect a new tab at https://github.com/lioneil/diskette/blob/main/LICENSE. Click `github.com/lioneil/diskette`: expect a new tab at https://github.com/lioneil/diskette. (criterion 6)
13. Click `Close`: expect the modal closed and focus on the user menu button. (criterion 6)
14. Open the About modal in the Dark, Retro light and Retro dark themes: expect the mark, the text and the links readable in each. (criterion 6)
15. Resize to 390 by 844 and reload: expect the app bar without a sideways scroll, no Keyboard shortcuts button or Settings gear, and the user menu button at the end. Tap it: expect the bottom sheet with its grabber over a scrim, the identity and the four rows at a finger's height, as the mockup's section 4 shows. Tap the scrim: expect the sheet closed. (criterion 9)
16. At 390 by 844, open About from the sheet: expect the modal as the phone's bottom sheet, its text and links wrapping with no sideways scroll, as the mockup's section 5 shows at 390 px. (criteria 6, 9)
17. In another shell, read the meta and expect the stamped version:

    ```
    curl -s http://127.0.0.1:7790/api/v1/meta | grep -o '"version":"[^"]*"'
    ```

    ```
    "version":"0.1.0-rc.9"
    ```

    (criterion 7)
18. Stop the server with Ctrl+C, start `./diskette serve --port 7790` (the `make build` binary) from `$S/proj`, and repeat step 17: expect `"version":"dev"`. Open About: expect `Version dev`. (criterion 7)
19. Cleanup: stop the server with Ctrl+C, and remove the scratch folder:

    ```
    rm -rf /tmp/claude-1000/s/558495406674/scratchpad/user-menu
    ```

## User Testing Guide

*Unrehearsed: the user verified the build and signed off before the rehearsal, in this session.*
*Needs you: Walkthrough step 1 (starting the server in your terminal).*

### Setup

1. The stamped binary and the scratch project are made already. To make them again from the repository:

   ```
   make build
   S=/tmp/claude-1000/s/558495406674/scratchpad/user-menu
   go build -ldflags "-X github.com/lioneil/diskette/internal/cli.Version=0.1.0-rc.9" -o $S/diskette ./cmd/diskette
   mkdir -p $S/proj
   cd $S/proj
   git init -q
   $S/diskette init --key UM --name "User menu"
   $S/diskette team add lioneil --name "John Lioneil Dionisio"
   $S/diskette whoami lioneil
   $S/diskette new "First ticket"
   ```

### Walkthrough *(covers criteria 1 to 9)*

1. Start the board in the foreground:

   ```
   cd /tmp/claude-1000/s/558495406674/scratchpad/user-menu/proj
   /tmp/claude-1000/s/558495406674/scratchpad/user-menu/diskette serve --port 7790
   ```

2. Open http://127.0.0.1:7790/ and expect the round `JL` button at the right end of the app bar, after the live status, with no keyboard or gear button beside it, and no user row at the foot of the sidebar.
3. Click the `JL` button and expect the menu: `lioneil` with `John Lioneil Dionisio` under it, a line, then Keyboard shortcuts `?`, Settings `Ctrl ,`, About, and GitHub with the external link icon.
4. Click Settings and expect the Settings modal. Press Escape and expect the focus ring on the `JL` button.
5. Press Enter to open the menu, press Up and expect GitHub highlighted, then press Escape.
6. Open the menu, click About, and expect the About modal with the diskette mark, `Version 0.1.0-rc.9`, the license and the source links, and Close at the right.
7. Click `github.com/lioneil/diskette` and expect the repository in a new tab. Back on the board, click Close.
8. Narrow the window to a phone width (or use the device toolbar at 390 px), click the `JL` button, and expect the menu as a bottom sheet. Tap outside it to close it.
9. Switch to the Dark theme in Settings, open the menu and About again, and expect both readable.
10. Open `docs/assets/img/screenshots/board.png` in the repository and expect the user menu button in the app bar and no user row in the sidebar.

### Cleanup

1. Stop the server with Ctrl+C, and remove the scratch folder:

   ```
   rm -rf /tmp/claude-1000/s/558495406674/scratchpad/user-menu
   ```
