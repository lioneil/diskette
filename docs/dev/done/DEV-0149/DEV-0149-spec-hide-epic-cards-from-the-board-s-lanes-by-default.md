# Hide epic cards from the board's lanes by default

The board's lanes leave epic cards out unless the viewer turns on "Show epics on the board" in Settings. The lanes, their counts, the toolbar's ticket count, the sidebar's counts, the Type filter and the drawer's J and K all follow the setting, so every number and step on the board matches the cards it shows. Epics stay one search, one palette entry or one link away, and the Planning page's Epics card keeps listing them. The setting is a new Switch control in its own card, titled "Epics", in the Settings modal's Board section, remembered in this browser, and the modal's copy is rewritten as one set with no repeated reminder.

## Decisions

- **One setting, read through one predicate.** A new composable, `web/src/composables/useBoardEpics.js`, holds whether epics show on the board and offers `isOnBoard(ticket)`, true while the setting is on or for any ticket whose type is not `epic`. The four board composables that list or count lane tickets apply it: `useBoardView` (the lanes), `useBoardFilters` (the Type menu and the toolbar count), `useColumnNavigation` (the sidebar counts) and `useDrawerShortcuts` (J and K). Rejected: filtering in `useBoard`, whose `tickets` are also read by search (`useTicketSearch.js`), the command palette (`CommandPaletteDialog.vue`), the Planning page and `useEpicProgress.js`, so epics would vanish from all of them; and a `v-if` on epic cards in `KanbanColumn.vue`, which would leave the counts, J and K and the Type menu counting cards the lanes do not show.
- **Hidden by default, saved in this browser.** The choice is saved under a new `PREFERENCES` key, `boardEpics: 'diskette.board.epics'` in `web/src/preferences.js`, as the string `true` or `false`. Restoring reads `true` as on; anything else (no entry, another value, storage that throws) is off, the default. The composable mirrors `useDoneWindow.js`: a module-level ref restored when the module loads, and one watcher that saves it, created once in a detached `effectScope`.
- **Every board count follows the lanes.** The lanes show no points (the head of `KanbanColumn.vue` shows only the count), so the ticket's "counts and points" are these counts: each lane's count and its "N of M" while the Done window hides tickets (from `viewColumns` in `useBoardView.js`), the toolbar's "N tickets" and "N of M tickets" (`count` in `useBoardFilters.js`), and the sidebar's Board count and column counts (`total` and `countOf` in `useColumnNavigation.js`). The Done lane's "Show all" count follows too, because the Done window is applied after the epics are left out.
- **The Type menu is built from the tickets on the board.** `useBoardFilters` passes the tickets `isOnBoard` keeps to `menuValues` for the Type menu, so epic is offered only while epics show. `menuValues` (`web/src/composables/useTicketView.js`) keeps any value already chosen, so a saved Type filter that holds epic keeps the option listed and the viewer can clear it; while it is chosen and epics are hidden, the lanes read "No tickets match the filters.". The other menus are built from the same tickets, so a label or an assignee only an epic has is offered only while epics show.
- **J and K step through what the lane shows.** `step` in `useDrawerShortcuts.js` reads the lane from `viewColumns`, which has no hidden epic. When the open ticket is not in it (a filter hides it, or it is a hidden epic opened by link or search), the lane falls back, as today, to the column's tickets in the order `tickets` holds them, now only those `isOnBoard` keeps plus the open ticket itself, so the step has a place to start from.
- **The control is a new Switch molecule.** The ticket named "the Settings modal's existing switch control", and none exists: `web/src/components/controls/` has no switch and no file in `web/src` has `role="switch"`. On 2026-11-17 the user chose a new `Switch` over a second `RadioGroup`. It goes in `web/src/components/controls/Switch.vue` and is built from `ControlSelection` with `type="checkbox"` and `role="switch"` (`useSelection.js` already handles a single checkbox through `trueValue` and `falseValue`), two `Sheet`s for the track and the thumb, `ControlHint` and `ControlErrorMessages`, as `RadioOption.vue` is built from `ControlSelection`, `Sheet`, `StatusDot` and `ControlHint`. It takes `label`, `hint`, `errorMessages`, `hideDetails` and `disabled` from `makeControlProps()` (Vuetify's `VSwitch` names) and a Boolean `v-model`. `vue/no-reserved-component-names` is case-sensitive in `web/eslint.config.js`, so `Switch` does not clash with SVG's `switch` element.
- **The switch has its own card, titled "Epics".** The Board section holds two cards 8 px apart: the Done column card and the Epics card, whose title is styled as the Theme card's. The user asked for it on 2026-11-17 when the mockup showed the switch reading as a third Done column option. `SettingsSection.vue` today wraps its slot in one `Sheet`, so the card is extracted into a new `SettingsCard.vue` (a `Sheet` with the padded column, and an optional `title` with a generated id for `aria-labelledby`), `SettingsSection` renders its slot directly, and each of the modal's three sections wraps its controls in `SettingsCard`; the Theme card takes `title="Theme"`, which replaces `.settings-modal-theme-title`.
- **The modal's copy is one set.** On 2026-11-17 the user had the "remembered in this browser" reminder dropped from every section and the whole modal rewritten for cohesion: each section's text opens with what the section sets ("Choose ...") or, for the read-only This board section, what it shows, and carries only facts the controls do not show. Appearance: "Choose the board's colors. System follows your computer's light or dark setting." Board: "Choose which tickets the lanes show." (the sentence about the Done column's foot button is dropped: the button reads "Show all done" on the board itself). This board: "The board reads these when `diskette serve` starts." The unset "You are" value: "Nobody yet, set with `diskette whoami`", the same shape as the set value "<handle>, set with `diskette whoami`". The switch's label is "Show epics on the board" and its hint "The Planning page's Epics card lists every epic."; the card titles, the Done column options and their hint are unchanged.
- **The screen reader announces the state.** A native checkbox with `role="switch"` has its on or off state read by the screen reader when it changes, so no `useAnnounce` call is added.
- **The mockup was approved on 2026-11-17.** `progress/mockup/index.html`, with its values in `progress/mockup/approved.md`: a 30 by 18 px pill track, a 12 px thumb, the accent fill when on, the focus ring a pill round the track (`ControlSelection.vue` changes `border-radius: 50%` to `var(--radius-pill)` on `.control-selection-visual`, which draws the same circle on a 16 px radio), and the hint 4 px under the label and indented to the label text. The Switch's root lays its label and details out as a column: an inline label added a line-box gap that put the hint 7.9 px under the label where the radio's is 4 px.
- **The Planning page is unchanged.** It reads `useBoard` directly and lists epics on its Epics card whatever the setting.
- **No server, API, CLI or MCP change.** See Layers.
- **Points.** Raised from 2 to 3 on 2026-11-17 for the Switch, and to 5 the same day for `SettingsCard` and the modal's copy.

## User Stories

**US-1. As someone working the board**, _I want epic cards left out of the lanes by default_, **so that** _the lanes show only work I pick up_. Where: this ticket.

**US-2. As someone working the board**, _I want the lane counts, the toolbar's ticket count and the sidebar's counts to leave hidden epics out_, **so that** _the numbers match the cards I see_. Where: this ticket.

**US-3. As someone who wants epics back**, _I want a "Show epics on the board" switch in the Settings modal's Board section, remembered in this browser_, **so that** _the epics come back at once and stay back_. Where: this ticket.

**US-4. As someone using only the keyboard or a screen reader**, _I want to reach the switch with Tab, toggle it with Space and hear its new state_, **so that** _I change it without a mouse_. Where: this ticket.

**US-5. As someone looking for an epic while epics are hidden**, _I want search (Mod+P) and the epic's link to still find and open it_, **so that** _hiding never loses an epic_. Where: exists: `web/src/composables/useTicketSearch.js` and `web/src/components/command/CommandPaletteDialog.vue` read every ticket from `useBoard().tickets`, and the drawer opens the route's ticket through `useTicketRoute`; this ticket keeps them unfiltered and checks them.

**US-6. As someone reading tickets in the drawer**, _I want J and K to skip the hidden epics_, **so that** _stepping through a lane matches the lane_. Where: this ticket.

**US-7. As someone filtering the board**, _I want the Type filter to offer epic only while epics show_, **so that** _I am never offered a filter that shows nothing_. Where: this ticket.

**US-8. As a viewer of a read-only board**, _I want the same setting in my browser_, **so that** _my lanes leave epics out as a writer's do_. Where: this ticket.

**US-9. As someone whose board changes from the CLI, an agent or another browser**, _I want new and moved epics to follow the setting_, **so that** _the lanes stay as I set them without a reload_. Where: this ticket.

**US-10. As the person who approves the design**, _I want the built switch and the Board section to match the mockup I approved_, **so that** _no visible difference is a surprise_. Where: this ticket.

**US-11. As someone reading Settings**, _I want every section's text in one shape, with no reminder repeated across sections_, **so that** _the modal reads as one piece and each line tells me something new_. Where: this ticket.

## Acceptance Criteria

- AC-1: While "Show epics on the board" is off, the board shall show no card whose type is epic in any lane. (US-1)
- AC-2: If this browser holds no saved choice for `diskette.board.epics`, holds a value other than `true`, or its storage throws, then the board shall treat "Show epics on the board" as off. (US-1, US-3)
- AC-3: While "Show epics on the board" is off, each lane's count, and its "N of M" while the Done window hides tickets, shall leave epics out. (US-2)
- AC-4: While "Show epics on the board" is off, the board toolbar's "N tickets" and "N of M tickets" shall leave epics out. (US-2)
- AC-5: While "Show epics on the board" is off, the sidebar's Board count and its column counts shall leave epics out. (US-2)
- AC-6: While "Show epics on the board" is off, a lane whose only tickets are epics shall show the empty message it shows with no tickets. (US-1)
- AC-7: The Settings modal's Board section shall show, after the Done column card, a card titled "Epics" holding the "Show epics on the board" switch with the hint "The Planning page's Epics card lists every epic.". (US-3)
- AC-8: The Settings modal's Board section shall read "Choose which tickets the lanes show." under its title. (US-3, US-11)
- AC-9: When "Show epics on the board" is turned on, the board shall show every epic card in its lane, counted, without a reload. (US-3)
- AC-10: When "Show epics on the board" is turned off, the board shall remove every epic card from the lanes and the counts without a reload. (US-3)
- AC-11: When "Show epics on the board" changes, the board shall save the choice under `diskette.board.epics` in this browser and restore it on the next load. (US-3)
- AC-12: The switch shall expose the role `switch`, the accessible name "Show epics on the board", its hint as its accessible description and its on or off state. (US-4)
- AC-13: When Space is pressed on the focused switch, the switch shall toggle the setting. (US-4)
- AC-14: The Settings modal shall put the switch in its Tab order after the Done column options, with the board's focus ring while it has focus. (US-4)
- AC-15: While "Show epics on the board" is off, the search dialog (Mod+P) shall list the epics that match its text, as it does while it is on. (US-5)
- AC-16: While "Show epics on the board" is off, when `/board/<epic code>` is opened, the board shall open that epic in the ticket drawer. (US-5)
- AC-17: The Planning page shall show the same epics and tickets whether "Show epics on the board" is on or off. (US-5)
- AC-18: While "Show epics on the board" is off, when J or K is pressed in the ticket drawer, the drawer shall open the next or previous ticket of the open ticket's lane that is not an epic. (US-6)
- AC-19: While "Show epics on the board" is off and the drawer shows an epic, when J or K is pressed, the drawer shall open the next or previous ticket of the epic's column that is not an epic, in the column's order. (US-6)
- AC-20: While "Show epics on the board" is off, the board's Type filter shall offer no epic option unless epic is already chosen in it. (US-7)
- AC-21: While "Show epics on the board" is on and the board has an epic, the board's Type filter shall offer epic. (US-7)
- AC-22: While the board is read-only, the Settings modal shall show the switch, and the board shall follow it as a writable board does. (US-8)
- AC-23: While "Show epics on the board" is off, when an epic is created or moved from the CLI, an agent or another browser, the board shall keep it out of the lanes and the counts. (US-9)
- AC-24: While "Show epics on the board" is on, when an epic is created or moved from the CLI, an agent or another browser, the board shall show it in its lane without a reload. (US-9)
- AC-25: The switch and the Settings modal's Board section shall match the mockup at `progress/mockup/index.html` that the user approved on 2026-11-17, in the states off, on, focused, the dark theme and 390 px. (US-10)
- AC-26: The Settings modal's Appearance section shall read "Choose the board's colors. System follows your computer's light or dark setting." under its title. (US-11)
- AC-27: The Settings modal's This board section shall read "The board reads these when `diskette serve` starts." under its title. (US-11)
- AC-28: While this clone has no handle set, the Settings modal's "You are" value shall read "Nobody yet, set with `diskette whoami`". (US-11)
- AC-29: The Settings modal shall show the switch's hint and each radio option's hint 4 px under their label, starting under the label text. (US-10)

## Design

### Layers

The web board only. The server (`internal/`), `/api/v1`, the CLI and the MCP tools do not change: `diskette list` and `/api/v1/tickets` keep listing epics, and the setting is a display choice in one browser. The search dialog (`CommandPaletteDialog.vue`, whose `>` mode lists commands), the drawer's route and the Planning page read `useBoard()` directly and keep every epic (AC-15, AC-16, AC-17).

### The setting: `web/src/composables/useBoardEpics.js`

Created here, shaped as `useDoneWindow.js`. Module level: `isShowingEpics`, a ref restored from `PREFERENCES.boardEpics` when the module loads (`true` reads on, anything else off, a throwing storage off, AC-2), and a watcher created once in a detached `effectScope(true)` that writes `'true'` or `'false'` on every change, swallowing a storage that throws (AC-11). It returns `{ isShowingEpics, isOnBoard }`, where `isOnBoard(ticket)` is `isShowingEpics.value || ticket.type !== 'epic'`. Tests: `web/tests/useBoardEpics.test.js`, with `vi.resetModules()` per case as `web/tests/useDoneWindow.test.js` does: off with empty storage, on from `true`, off from another value and from a throwing `getItem`, the saved value after a change, a `setItem` that throws, and `isOnBoard` for an epic and a feature in both states.

### The board: `useBoardView`, `useBoardFilters`, `useColumnNavigation`, `useDrawerShortcuts`

- `useBoardView.js`: `viewColumns` filters `ordered` with `isOnBoard` before the text filter, the filter menus, the sort and `groupByColumn`, so the lanes, their totals and their Done window leave hidden epics out (AC-1, AC-3, AC-6, AC-9, AC-10). `isOnBoard` reads the ref, so the computed follows the switch and every reload of `tickets` (AC-23, AC-24).
- `useBoardFilters.js`: the menus read `tickets` filtered with `isOnBoard`, so Type offers epic only while epics show, and any chosen value stays listed through `menuValues` (AC-20, AC-21). `total` counts the same filtered tickets (AC-4).
- `useColumnNavigation.js`: `countOf` counts only tickets `isOnBoard` keeps, so `total` follows (AC-5).
- `useDrawerShortcuts.js`: in `step`, the fallback lane keeps the column's tickets that `isOnBoard` keeps or that are the open ticket (AC-18, AC-19). The shown lane needs no change, since `viewColumns` already leaves hidden epics out.

Tests: a new `web/tests/useBoardViewEpics.test.js` beside the other `useBoardView*.test.js` files (lanes and totals with the setting off and on, a lane of only epics, the switch flipping the lanes, the Type menu with and without a chosen epic, the toolbar count); `web/tests/useColumnNavigation.test.js` (counts in both states); `web/tests/useDrawerShortcuts.test.js` (J and K skip an epic between two features; from an open hidden epic, J opens the next feature of its column).

### The Switch: `web/src/components/controls/Switch.vue`

A molecule in `controls/`, a sibling of `RadioOption.vue`. Props: `...makeControlProps()` (`label`, `hint`, `errorMessages`, `hideDetails`, `disabled`); model: `defineModel` Boolean, default false. The root is a `Flex` column (`align="start"`, `gap="none"`, so the label is a block-level box and the hint is 4 px under it) that receives `class` and `style`, while every other attribute goes to the input through `useSplitAttrs`, as `TextField.vue` splits them; it holds a `ControlSelection` with `type="checkbox"`, `role="switch"`, `disabled` and `aria-describedby`; its `visual` slot draws the track (a bordered `Sheet`, `rounded="pill"`, the accent fill when checked) and the thumb (a `Sheet`, `rounded="pill"`, moved to the end when checked); its default slot is the label. Under it, the hint through `ControlHint`, or the errors through `ControlErrorMessages` while there are any, wired with `useControlHint`, `useErrorMessages`, `useControlDetails` and `useDescribedBy` as `TextField.vue` wires them (AC-12, AC-13). Its classes are `.switch` and `.switch-*`, which no file in `web/src` uses. The thumb's slide uses the board's duration tokens, and the Switch's own `@media (prefers-reduced-motion: reduce)` rule removes it, as `Banner.vue` and `SlideYTransition.vue` each have one: the board has no global reduced-motion rule. Tests: `web/tests/Switch.test.js` (role and name, checked follows the model, a click toggles it and a second click turns it off, the hint describes it, errors replace the hint, `hideDetails` drops the line, `disabled` blocks the toggle, attributes reach the input and the class the root; Space is checked in a browser under VP-3, since happy-dom has no Space activation).

### Settings: `web/src/components/settings/SettingsModal.vue`

A new molecule, `web/src/components/settings/SettingsCard.vue`, is the card: a `Sheet` (`border`, `rounded="default"`) holding a `Flex` column (`gap="default"`) with the padding `.settings-section-row` has today (16 px 18 px, 14 px at 760 px and below), and, when its `title` prop is set, a `strong` title (`--fs-ui`, weight 600) with an id from `useId` that the default slot receives as `titleId`. `SettingsSection.vue` renders its slot directly under its text, in its `Flex` column (`gap="small"`, 8 px), and drops `.settings-section-row`. In `SettingsModal.vue` the Appearance section wraps the theme buttons in `<SettingsCard title="Theme" v-slot="{ titleId }">` with `ButtonGroup`'s `aria-labelledby` bound to `titleId` (replacing `id="theme-lbl"` and `.settings-modal-theme-title`); the Board section holds `<SettingsCard>` with the Done column's `RadioGroup` and `<SettingsCard title="Epics">` with `<Switch v-model="isShowingEpics" label="Show epics on the board" hint="The Planning page's Epics card lists every epic." />` from `useBoardEpics` (AC-7, AC-14); the This board section wraps its `DescriptionList` in `<SettingsCard>`. The texts are AC-8, AC-26, AC-27 and AC-28. The Settings trigger has no write check (`SettingsTrigger.vue`), so a read-only viewer reaches the switch (AC-22). Tests: `web/tests/SettingsModal.test.js` (the Epics card after the Done column card, its title, the switch and its hint, toggling it sets `isShowingEpics`, every section's text, the unset "You are" value, the Theme buttons labelled by the card title).

### Feature checklist

- **Settings entry:** "Show epics on the board" in the Board section after the Done column options, off by default, under `diskette.board.epics` in browser storage (AC-7, AC-11).
- **Keyboard shortcut:** none; Settings opens with Mod+, (`settings` in `web/src/composables/useShortcutTable.js`).
- **Context menu entry:** N/A.
- **Keyboard navigation:** the switch follows the Done column options in Tab order and Space toggles it (AC-13, AC-14); J and K skip hidden epics (AC-18, AC-19); arrow keys between cards move among the cards shown, which are the ones in `viewColumns`.
- **Accessibility:** role `switch`, its label and hint, its state read by the screen reader (AC-12); focus ring and contrast as the other Settings controls in both themes (AC-25).
- **Components and styling:** the new `Switch` molecule in `controls/`; the new `SettingsCard` molecule in `settings/`, which `SettingsSection` stops drawing itself; `RadioGroup` unchanged; the mockup approved on 2026-11-17 (AC-25).
- **Responsive layout:** unchanged at 1440 px; the switch row fits the Settings modal at 390 px with its hint wrapping under the label (AC-25).
- **Read-only board:** the same setting in the viewer's browser (AC-22).
- **Empty, loading and error states:** a lane of only epics shows its usual empty message (AC-6); no new toast.
- **Live updates:** AC-23, AC-24, through `useBoard`'s tickets that `useLiveUpdates` reloads.
- **CLI, MCP and API parity:** N/A, a browser display setting; `diskette list` and the API list epics as today.
- **Bulk operations:** N/A, a display setting.
- **Documentation:** the switch's hint and the Board section's text. `README.md` and `docs/wiki/` have no page that lists the Settings (checked 2026-11-17), so no page changes.

## Verification Plan

### VP-1: Epics out of the lanes and the counts (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6)

- **Preconditions:** a scratch copy of this repo's project (never the source repo) served with `diskette serve` and opened at 1440 px with empty browser storage; DEV-0017 (an epic in In progress) and DEV-0094 (an epic in Backlog) present; one lane given only an epic, by moving the epic to an otherwise empty custom or Review lane in the scratch copy.
- **Expectations:** no epic card in any lane; each lane's count, the toolbar's ticket count and the sidebar's counts equal the non-epic tickets the CLI lists for those columns; the lane holding only an epic reads its empty message.
- **Verified when:** DEV-0017 and DEV-0094 are in no lane; the In progress count equals `diskette list column=in-progress` minus its epics; the toolbar count equals the sum of the lane counts; the sidebar's Board count equals the toolbar count; the epic-only lane reads "Nothing here."; with `diskette.board.epics` set to `junk`, a reload gives the same board.

### VP-2: The switch brings epics back and is remembered, and the modal's copy (covers AC-7, AC-8, AC-9, AC-10, AC-11, AC-25, AC-26, AC-27, AC-28, AC-29)

- **Preconditions:** the board of VP-1, the Settings modal opened with Mod+,.
- **Expectations:** the Appearance, Board and This board sections read their new texts; the Board section shows the Done column card, then the Epics card with the switch and its hint 4 px under the label, as the radio hint is; turning it on shows DEV-0017 and DEV-0094 in their lanes and raises the counts at once; a reload keeps it on; turning it off removes them; the switch and the section match the approved mockup.
- **Verified when:** each section's text equals AC-8, AC-26 and AC-27 and no section mentions this browser; with `.diskette/local.yml` holding no handle in the scratch copy, "You are" reads AC-28's text; the measured gap between each hint and its label is 4 px; each change shows on the board behind the modal without a reload; `localStorage['diskette.board.epics']` reads `true` after turning on and `false` after turning off; after a reload the switch and the lanes keep the last choice; the user ticks AC-25 against the mockup in light, dark and at 390 px.

### VP-3: Keyboard and screen reader (covers AC-12, AC-13, AC-14)

- **Preconditions:** the Settings modal opened from the keyboard, the accessibility tree inspected.
- **Expectations:** Tab moves from the Done column options to the switch with a visible focus ring; Space toggles it; the tree shows a switch named "Show epics on the board", described by its hint, with its checked state.
- **Verified when:** the switch is the Tab stop after the radio group; Space flips `aria-checked` or the input's `checked` and the board follows; the accessibility tree reads role `switch`, the name, the description and the state.

### VP-4: Hidden epics are still found (covers AC-15, AC-16, AC-17)

- **Preconditions:** the board of VP-1 with the switch off.
- **Expectations:** Mod+P with "sprints" lists DEV-0017; `/board/DEV-0094` opens DEV-0094 in the drawer; the Planning page's Epics card lists both epics as it does with the switch on.
- **Verified when:** each search lists the epic; the drawer shows DEV-0094's title; the Planning page shows the same epics in both states.

### VP-5: J and K skip hidden epics (covers AC-18, AC-19)

- **Preconditions:** the board of VP-1 with the switch off, an epic ranked between two features of one lane in the scratch copy.
- **Expectations:** from the feature above the epic, J opens the feature below it, and K returns; with the epic opened by link, J opens the next feature of its column.
- **Verified when:** the drawer's code after each key is the expected feature's, never an epic's.

### VP-6: The Type filter (covers AC-20, AC-21)

- **Preconditions:** the board of VP-1.
- **Expectations:** with the switch off, the Type menu has no Epic option; with it on, Epic is offered; with Epic chosen and the switch turned off, Epic stays listed and the lanes read "No tickets match the filters." until it is cleared.
- **Verified when:** the Type menu's options match each state, and clearing Epic brings the lanes back.

### VP-7: Read-only and live updates (covers AC-22, AC-23, AC-24)

- **Preconditions:** the board of VP-1 and a terminal on the scratch copy; a read-only board seen from a second device (`can_write` false), or the unit test for it when no second device is at hand.
- **Expectations:** with the switch off, `diskette new "Scratch epic" --type epic` and a `diskette move` of an epic leave the lanes and counts as they were; with it on, the new epic appears in its lane without a reload; a read-only viewer finds the switch in Settings and the lanes follow it.
- **Verified when:** the counts stay unchanged with the switch off after each CLI change; the new epic's card appears with the switch on; the read-only viewer's lanes match the writer's in both states.

## Amendments

- 2026-11-17, review: AC-7 changed from "a \"Show epics on the board\" switch after the Done column options, with the hint \"Epics are listed on the Planning page's Epics card.\"" to "a card titled \"Epics\" after the Done column card, holding the switch with the hint \"The Planning page's Epics card lists every epic.\"". The user's mockup review: the switch read as a third Done column option.
- 2026-11-17, review: AC-8 changed from "What the board's lanes show. Remembered in this browser. The button at the foot of the Done column shows the rest of its tickets." to "Choose which tickets the lanes show.". The user had the browser reminder dropped from the whole modal and the copy rewritten as one set.
- 2026-11-17, review: US-11, AC-26, AC-27 and AC-28 added. The same request covers the Appearance and This board texts and the unset "You are" value.
- 2026-11-17, review: AC-29 added. The user found the switch hint further from its label than the radio hint (7.9 px against 4 px in the mockup).
- 2026-11-17, implementation: AC-15 changed from "the search dialog (Mod+P) and the command palette shall list the epics that match their text" to "the search dialog (Mod+P) shall list the epics that match its text", with US-5 and VP-4 to match. The verification run found the command palette is the search dialog's `>` mode, which lists commands only and never listed tickets; the ticket search is the same dialog.
- 2026-11-17, review: AC-25 changed from "the mockup that the user approves" to "the mockup that the user approved on 2026-11-17".
