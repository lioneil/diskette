# Add Retro Light and Retro Dark themes

The board gets two more themes beside Light and Dark: Retro Light and Retro Dark, which take their colors from the diskette logo. Settings > Appearance offers five choices, System, Light, Dark, Retro Light and Retro Dark. Light and Dark keep their names and render exactly as they do today. The retro themes change colors only: the layout, shapes and type are the same in all five. A retro theme gives the board very light warm neutrals (or today's graphite in Retro Dark), the logo's violet as the accent, the logo's green, orange, red and plum stripes as the success, warning, error and info colors, seven stripe colors for labels, and stripe colors for lane dots and priority icons. The approved design is the Chrome: Canvas, Layout: Top bar option of the mockup in `mockup/index.html` in this ticket's folder, and its token values are in `mockup/styles/tokens.css`.

## Decisions

- **Five theme choices.** System, Light, Dark, Retro Light and Retro Dark, in that order. System follows the computer's setting with Light or Dark and never picks a retro theme. Rejected: replacing Light and Dark with the retro look, which the mockup rounds showed is too large a change for people who like today's board.
- **Colors only.** Today's top bar layout stays in every theme. Rejected: the full-height sidebar and the striped progress bar tried in the mockup, which the user dropped.
- **Retro Light neutrals.** `--bg` `#f7f5f0`, `--surface-2` `#f3f0ea`, `--hover` `#ece8df`, `--border` `#e7e3d9`, `--border-strong` `#d3cdc1`, with white `--surface` for cards, panels, the search trigger, inputs and menus. The top bar and the page header take `--bg` in both retro themes and stay on today's surface color in Light and Dark. The search trigger and the outline buttons, which today sit on the bar's own color, take `--surface` in the retro themes.
- **Retro sidebar.** The sidebar takes `--sidebar` and its own border, hover and selected-row colors: `#f2efe8`, `#e2ddd1`, `#e8e4da` and `#e5dfe0` in Retro Light; `#191919`, `#292929`, `#242424` and `#322e3a` in Retro Dark. The mockup palette gives the sidebar no text colors of its own, so its text and dim text stay `--text` and `--text-dim`, and the contrast test holds them to 4.5:1 on the sidebar and its hover row, and the accent to 4.5:1 on the selected row.
- **Inputs keep today's rule.** The mockup's Canvas rules change only the bars, the search trigger and the outline buttons, so an input keeps its `--bg` well (Gesso's outline control field) in every theme. Rejected: a white input fill in the retro themes, which the mockup does not show and the user did not approve as a visible change.
- **Shared retro colors.** The accent and primary are the logo's violet, `#705393` in Retro Light and `#ab92d9` in Retro Dark. Success, warning, error and info come from the green, orange, red and plum stripes. The focus ring takes the accent, so it is violet.
- **Labels use seven stripes in the retro themes only.** Green, lime, yellow, orange, red, plum and violet, each with a stronger fill and its own text color from the mockup. A label that has a fixed color today keeps its hue family: `editor` violet, `bug` red, `models` green, `ux` plum, `infra` orange; every other label takes a stripe by the same stable hash of its name, over seven stripes. Light and Dark keep today's five-color mapping and hash in `useLabels.js`. Rejected: widening the hash to seven colors in every theme, which would recolor existing labels in Light and Dark, and a CSS-only remap, which cannot pick among seven stripes from five color keys.
- **Lane dots, priority icons, priority name and sprint bar.** Lane dots take backlog grey, todo violet, in progress yellow, review orange and done green. Priority icons take critical red, high orange, medium yellow, low green and trivial violet. The priority name beside an icon uses `--text`. The sprint progress bar fills with `--primary`. In Light and Dark each of these keeps today's color, through tokens whose Light and Dark values are the references the code uses today.
- **The retro tokens go in a new file, `web/src/styles/retro-tokens.css`.** `imago-tokens.css` is a copy of Gesso v13 that is replaced on update, so values this project owns do not belong in it. The new file loads after it, which also puts the retro blocks after Gesso's system-dark block, so a retro theme beats the computer's dark setting at equal specificity. It is added to the Stylelint ignore list for the reason `imago-tokens.css` is there: a token file is the one place a hex value is written. The header of `imago-tokens.css` gains one sentence that says the logo's values are in the new file.
- **One stored value per theme.** The choice is kept under the existing `diskette.theme` key (`PREFERENCES.theme`) with the values `retro-light` and `retro-dark` beside `light` and `dark`; System removes the key. The page head applies a saved retro value before the first paint. An unknown value falls back to System.
- **Anything that asks whether the theme is dark treats Retro Dark as dark.** The only reader is `dark()` in `web/src/composables/useMarkdown.js`, which picks the diagram palette. No CSS outside `imago-tokens.css` selects on `data-theme` or `prefers-color-scheme`.
- **One dropdown holds the five themes.** The Theme card is a dropdown whose menu lists the five themes with their icons, so it fits at 390 px with no wrapping. Both retro items use one new Lucide icon, `save`, a floppy disk, since the logo is a diskette and the label names the theme.
- **Out of scope.** The full-height sidebar, the striped progress bar, the disk mark, fonts, outlines or other shape changes, a theme shortcut, and a theme command in search. The three theme commands in `useCommands.js` stay as they are.

## User Stories

**US-1. As a diskette user**, _I want to pick Retro Light or Retro Dark in Settings beside System, Light and Dark_, **so that** _the board can look like the diskette logo_. Where: this ticket (`SettingsModal.vue`, `useTheme.js`).

**US-2. As a returning user**, _I want my retro choice kept and applied before the page paints_, **so that** _the board never flashes the wrong theme on a reload_. Where: this ticket (`index.html`, `useTheme.js`).

**US-3. As a Light or Dark user**, _I want every color to stay exactly as it is_, **so that** _the new themes cost me nothing_. Where: this ticket (the tokens that default to today's references, the label mapping that stays gated on a retro theme).

**US-4. As a Retro Light user**, _I want very light warm neutrals, a top bar and page header on the main ground, a deeper warm sidebar, white cards and violet accents_, **so that** _the board reads like the logo on paper_. Where: this ticket (`retro-tokens.css`, `Sheet.vue`, `AppBar.vue`, `PageHeader.vue`, `CommandPaletteTrigger.vue`, `Button.vue`, `Sidebar.vue`).

**US-5. As a Retro Dark user**, _I want today's graphite with the violet accent, the bars on the main ground and a sidebar one shade apart_, **so that** _the dark board carries the logo's colors_. Where: this ticket (the same files).

**US-6. As a retro theme user reading the board**, _I want labels, lane dots, priority icons and the sprint bar drawn in the logo's stripes_, **so that** _the stripes are easy to tell apart and the text on them stays readable_. Where: this ticket (`useLabels.js`, `LabelChip.vue`, `useBoard.js`, `PriorityMark.vue`, `SprintProgress.vue`).

**US-7. As a Retro Dark user reading a diagram in a document**, _I want the diagram drawn for a dark ground_, **so that** _its text stays readable_. Where: this ticket (`useMarkdown.js`).

**US-8. As a phone user**, _I want the theme dropdown to fit the Settings dialog at 390 px_, **so that** _I can pick a theme without sideways scrolling_. Where: this ticket (`SettingsModal.vue`, `SelectField.vue`).

**US-9. As a keyboard user**, _I want to reach the theme dropdown with Tab, step it with the arrows and open it with Enter or Space, with focus starting on it_, **so that** _I never need a mouse to change the theme_. Where: this ticket (`SettingsModal.vue`, `SelectField.vue`, `SelectButton.vue`).

**US-10. As a user who changes theme from the command palette**, _I want Theme: light, Theme: dark and Theme: follow the system to keep working from a retro theme_, **so that** _the palette still gets me back to a plain theme_. Where: exists: `web/src/composables/useCommands.js`, function `pickTheme`.

**US-11. As a reader of the README**, _I want the Features list to mention the retro themes_, **so that** _I learn they exist_. Where: this ticket (`README.md`).

## Acceptance Criteria

- AC-1: When the user opens Settings > Appearance, the Theme card shall hold one dropdown whose menu lists System, Light, Dark, Retro Light and Retro Dark with their icons, in that order, and the Appearance text shall name the retro themes. (US-1)
- AC-2: When the user picks a theme from the dropdown, or steps to it with the arrows on the closed dropdown, the board shall apply that theme at once, show it in the dropdown and check it in the menu, and save the choice under `diskette.theme` as `light`, `dark`, `retro-light` or `retro-dark`, or remove the key for System. (US-1)
- AC-3: While the choice is System, the board shall follow the computer's setting with Light or Dark and shall never show a retro theme. (US-1)
- AC-4: When the page loads with a saved `retro-light` or `retro-dark` value, the page head shall set the theme before the first paint, and when the saved value is anything else the board shall follow System. (US-2)
- AC-5: While Light or Dark is in use, every color on the board, including the label colors, the lane dots, the priority icons and names, the sprint bar, the bars, the search trigger, the outline buttons and the sidebar, shall be the color it is today. (US-3)
- AC-6: While Retro Light is in use, the board shall draw `--bg` `#f7f5f0`, `--surface-2` `#f3f0ea`, `--hover` `#ece8df`, `--border` `#e7e3d9` and `--border-strong` `#d3cdc1`; the top bar and the page header on `--bg`; cards, panels, menus, the search trigger and the outline buttons on white; and the sidebar on `#f2efe8` with its own border, hover and selected-row colors. (US-4)
- AC-7: While Retro Dark is in use, the board shall draw today's graphite neutrals, the top bar and the page header on `--bg`, the search trigger and the outline buttons on `--surface`, and the sidebar on `#191919` with its own border, hover and selected-row colors. (US-5)
- AC-8: While either retro theme is in use, the accent and primary shall be the logo's violet, the focus ring shall be violet, and the success, warning, error and info colors shall come from the green, orange, red and plum stripes. (US-4, US-5)
- AC-9: While either retro theme is in use, each label shall be drawn in one of seven stripe colors on that stripe's stronger fill, a label with a fixed color today shall keep its hue family, and the same label name shall always get the same stripe. (US-6)
- AC-10: While either retro theme is in use, the lane dots shall be backlog grey, todo violet, in progress yellow, review orange and done green; the priority icons shall be critical red, high orange, medium yellow, low green and trivial violet; the priority name next to an icon shall use `--text`; and the sprint progress bar shall fill with `--primary`. (US-6)
- AC-11: In both retro themes, text, dim text, the accent and the five contextual colors shall reach 4.5:1 on `--surface`, `--bg`, `--surface-2` and `--hover`; each label color shall reach 4.5:1 on its own fill; the priority icon and lane dot colors shall reach 3:1 on the same four surfaces; and the sidebar's text and dim text shall reach 4.5:1 on the sidebar and its hover row and the accent 4.5:1 on its selected row. (US-4, US-5, US-6)
- AC-12: While Retro Dark is in use, a diagram in a rendered document shall be drawn with the dark palette, and while Retro Light is in use with the light palette, whatever the computer's setting. (US-7)
- AC-13: In every theme the layout shall be the same, and at 390 px the Settings dialog shall show the theme dropdown and its menu with no sideways scroll. (US-8)
- AC-14: When Settings opens, the theme dropdown shall have focus; the arrows shall step and apply the themes, Enter or Space shall open the menu, and Escape shall close it with focus back on the dropdown. (US-9)
- AC-15: While a retro theme is in use, Theme: follow the system, Theme: light and Theme: dark in the command palette shall switch to that theme. (US-10)
- AC-16: The README's Features section shall mention the retro themes in one line, and the header of `imago-tokens.css` shall say the logo's values are in `retro-tokens.css`. (US-11)

## Design

### Theme state

`useTheme()` keeps one `theme` ref with the values `system`, `light`, `dark`, `retro-light` and `retro-dark`, reads the saved value when the module loads (an unknown value gives `system`, and the old `dk-theme` key still moves over only for `light` and `dark`), sets `data-theme` on the root for every value but `system`, and returns `isRetro`, a computed that is true for the two retro values. The inline script in `web/index.html` applies a saved retro value before the first paint with the same list, spelled out again because it runs before the app loads. Both are tested: `useTheme` in `tests/useTheme.test.js`, the head script by running its text in `tests/themeHeadScript.test.js`.

### Tokens

`retro-tokens.css` holds a default `:root` block and two theme blocks. The default block gives every token a retro theme changes a value that is the reference the code uses today: `--chrome` is `var(--surface)`, `--field-fill` is `var(--bg)`, `--outline-fill` is `transparent`, `--sidebar-border`, `--sidebar-hover` and `--sidebar-active` are `var(--border)`, `var(--hover)` and `var(--accent-soft)`, `--priority-label` is `currentcolor`, each `--priority-*` is the contextual color the icon uses today, and each `--lane-*` is the color the column dot uses today. The two theme blocks, selected by `:root[data-theme="retro-light"]` and `:root[data-theme="retro-dark"]`, set every token the dark blocks of `imago-tokens.css` set, so a retro theme chosen on a computer set to dark inherits nothing from Gesso's system-dark block, plus the sidebar, chrome, priority, lane, label and sprint tokens. The tests read the CSS file: the contrast test for the ratios, and a token test that holds the default block to today's references and each theme block to the full set.

### Chrome, search trigger, outline buttons and sidebar

`Sheet` takes two more `bgColor` values, `chrome` (the fill `--chrome`, the app bar and the page headers) and `field` (the fill `--field-fill`, a field set on a bar), and `Toolbar` takes `chrome`. `AppBar` and `PageHeader` pass `chrome`, `CommandPaletteTrigger` passes `field`. `Button` gives its outline variant the fill `--outline-fill`, which is transparent in Light and Dark. `Sidebar` maps its own `--border`, `--hover` and `--accent-soft` to the three sidebar tokens, so its rows, divider and footer take them. Tests assert the new `Sheet` classes and each component's `bgColor`; the CSS itself is checked in a real browser.

### Lane dots, priority and sprint bar

`columnDot` in `useBoard.js` returns `var(--lane-backlog)` and the other four lane tokens, and keeps `var(--secondary)` for a column it does not know. `PriorityMark.vue` colors each tone with its `--priority-*` token, and its label takes `--priority-label`. `SprintProgress.vue` gives its bar `color="success"` in Light and Dark and `color="primary"` in the retro themes (`isRetro` from `useTheme()`). The epic progress bars keep `success`.

### Labels

`useLabels()` gains `labelStripe(name)`. It returns a stripe name (`green`, `lime`, `yellow`, `orange`, `red`, `plum` or `violet`) while `isRetro` is true and `undefined` otherwise, and `labelColor(name)` is unchanged. `LabelChip.vue` keeps passing `labelColor(name)` to `Chip`, and while a stripe is set it adds a class and two custom properties, so the chip's `--color`, `--color-label` and `--color-tint` come from the stripe's pair of tokens (`--label-green` and `--label-green-soft` for green, and likewise for the others), and its text uses the stripe color unmixed.

### Dark readers

`dark()` in `useMarkdown.js` returns true for `dark` and `retro-dark` and false for `light` and `retro-light`, and follows the computer's setting only while no theme is set.

### Settings

`SettingsModal.vue` lists five themes in one `SelectField`, and its Appearance text reads: "Choose the board's colors. System follows your computer's light or dark setting. Retro Light and Retro Dark take their colors from the diskette logo."

## Verification Plan

### VP-1: Five choices, saved and applied (covers AC-1, AC-2, AC-3, AC-4, AC-15)

- **Preconditions:** the board is open in a browser with nothing saved under `diskette.theme`, and the computer's setting is known.
- **Expectations:** Settings offers the five themes in one dropdown; each one applies at once and is saved; a reload keeps a retro choice from the first paint; an unknown saved value falls back to System; System follows the computer and never shows a retro theme; the palette's three theme commands still switch from a retro theme.
- **Verified when:** the stored value after each pick is `light`, `dark`, `retro-light` or `retro-dark` (none for System), `data-theme` on the root matches before the app script runs on a reload, a saved `retro-sepia` leaves no `data-theme`, and System on a computer set to dark gives the Dark colors.

### VP-2: Light and Dark are unchanged (covers AC-5)

- **Preconditions:** the board shows tickets with labels of all five today's colors, every priority, an active sprint and the five lanes, in Light and in Dark.
- **Expectations:** every color the retro work touches reads as it did before: the five label colors (including a hashed label), the lane dots, the priority icons and names, the sprint bar, the top bar, the page header, the search trigger, an outline button and the sidebar.
- **Verified when:** the computed colors of those elements in Light and in Dark equal the values the code produced before this work (Light: `--error` `#c12e2e`, `--warning` `#8c5e00`, `--success` `#0a764f`, `--info` `#386a9e`, `--accent` `#1848cc`, bars `#ffffff`, search trigger `#f3f3f3`; Dark: `#d9705c`, `#cf9a3f`, `#5fa372`, `#7da0c4`, `#6690f5`, bars `#1d1d1d`, search trigger `#141414`), and the token test holds the default block to today's references.

### VP-3: Retro Light and Retro Dark surfaces (covers AC-6, AC-7, AC-8, AC-13)

- **Preconditions:** the board is open on the Board, Planning and Tickets pages at 1440 px and 390 px, in each retro theme.
- **Expectations:** the neutrals, the bars, the search trigger, the outline buttons, the sidebar and the accent are the values in the criteria, the focus ring is violet, and the layout matches Light and Dark with no sideways scroll.
- **Verified when:** the computed colors named in AC-6 to AC-8 match, a focused button shows a violet ring, and no page has a horizontal scrollbar at 390 px.

### VP-4: Stripes on labels, lanes, priority and the sprint bar (covers AC-9, AC-10)

- **Preconditions:** tickets carry the labels `editor`, `bug`, `models`, `ux`, `infra` and at least five others, every priority is in use, and a sprint is active.
- **Expectations:** the named labels keep their hue family, the others spread over the seven stripes and keep their stripe across reloads, the lane dots, priority icons and names and the sprint bar follow the decisions.
- **Verified when:** the label tests pass, and in a browser each stripe's text and fill match the mockup palette, each lane dot and priority icon matches its token, the priority name is `--text`, and the sprint fill equals `--primary`.

### VP-5: Contrast (covers AC-11)

- **Preconditions:** the retro token blocks exist.
- **Expectations:** every pair in AC-11 reaches its ratio in both retro themes.
- **Verified when:** `tests/priorityContrast.test.js` passes with its retro cases.

### VP-6: Diagrams follow Retro Dark (covers AC-12)

- **Preconditions:** a document with a diagram is open, and the computer's setting is each of light and dark.
- **Expectations:** Retro Dark draws the dark diagram palette and Retro Light the light one, whatever the computer's setting.
- **Verified when:** `tests/useMarkdown.test.js` passes its retro cases, and in a browser the diagram's text is readable in both retro themes.

### VP-7: Settings at 390 px and by keyboard (covers AC-13, AC-14)

- **Preconditions:** Settings is open at 390 px and at 1440 px.
- **Expectations:** the dropdown shows the active theme's icon and label at 1440 px and 390 px, and its open menu lists the five themes with the active one checked, with no sideways scroll; focus starts on the dropdown, the arrows step and apply the themes, Enter or Space opens the menu, and Escape closes it.
- **Verified when:** the dialog has no horizontal scroll at 390 px, each arrow press changes the theme and keeps focus on the dropdown, and Escape returns focus to it.

### VP-8: Documentation (covers AC-16)

- **Preconditions:** the work is built.
- **Expectations:** the README and the token file header say what they should.
- **Verified when:** the README's Features section has one line naming Retro Light and Retro Dark, and the header of `imago-tokens.css` names `retro-tokens.css`.

## Feature checklist

The checklist lives in the ticket, in `DEV-0223-ticket-restyle-the-board-s-colors-to-the-logo.md` in this folder. In short: a Settings entry (five choices under the existing key), no shortcut and no context menu entry, the same keyboard navigation, the contrast guarantees above, the mockup-approved components and styling, the same layout at 1440 px and 390 px, an unchanged read-only board, skeletons and toasts that take the retro tokens, no live-update, CLI, MCP, API or bulk change, and the README and token header as documentation.

## Amendments

- A new `web/src/props/makeWrapProps.js` holds the `wrap` prop, which `Flex`, `PageHeader` and `SearchHeader` spread in place of their hand-written `wrap` keys, because the components share the concept; behaviour of `Flex` is unchanged.
- 2026-12-10: the Theme card is one dropdown with icons in place of the five buttons, chosen by the user (this replaces the 3 + 2 button rows chosen on 2026-12-09). It is a `SelectField` named Theme by the card title and its own value; the closed button shows the active theme's icon and label, the arrows on it step and apply the themes so the board previews behind the dialog, and picking an item applies it. `SelectField` and `SelectButton` gain an `autofocus` prop so focus starts on the button, and `SelectField` keeps a caller's `aria-labelledby` when it has no label. `ButtonGroup` returns to its original form, without `wrap`.
