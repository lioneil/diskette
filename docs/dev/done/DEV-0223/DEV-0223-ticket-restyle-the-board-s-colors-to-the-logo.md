---
title: Add Retro Light and Retro Dark themes
type: feature
priority: Medium
reporter: lioneil
created: 2026-12-09T21:09:16+08:00
updated: 2026-12-10T08:45:31+08:00
points: 8
resolved: 2026-12-10T08:45:31+08:00
rank: 204800
---

Two new themes, Retro Light and Retro Dark, take their colors from the diskette logo (`docs/assets/img/logo.png`), beside the existing Light and Dark, which keep their names and their look. Requested by the user on 2026-12-09, who said the logo "does not look like the web UI"; the look was settled over six mockup rounds.

### Goal

**As a diskette user**, _I want a theme that looks like the diskette logo_, **so that** _the board and the logo read as one product, while anyone who prefers today's look keeps it_.

### Need / Pain / Gain

The board uses Gesso's imago tokens (`web/src/styles/imago-tokens.css`): neutral greys and a cobalt accent that share nothing with the logo's seven retro stripes. Replacing the default look outright was tried in the mockup and rejected; the logo's colors work as accents on a very light warm ground, offered as their own themes.

### Business Value

A recognizable identity for the people who want it, at no cost to the people who do not: Light and Dark stay exactly as they are.

### Feature checklist

#### Settings entry

The Theme card in Settings > Appearance is one dropdown with an icon for each of five choices: System, Light, Dark, Retro Light, Retro Dark. System follows the computer's setting with Light or Dark, as today. The choice is saved in browser storage under the existing `diskette.theme` key (`PREFERENCES.theme`), with the values `retro-light` and `retro-dark` added; the page head applies a saved retro choice before the first paint, as it does for light and dark; an unreadable value falls back to System. The Appearance section's text names the retro themes.

#### Keyboard shortcut

N/A: there is no theme shortcut today, and a theme is picked rarely.

#### Context menu entry

N/A: the theme is not an action on a card, a lane or the drawer.

#### Keyboard navigation

The Theme dropdown takes focus when Settings opens. The arrow keys on the closed dropdown step through the themes and apply each one; Enter or Space opens the menu, the arrows and Enter pick, and Escape closes it, with focus back on the dropdown. The focus ring in the retro themes takes the logo's violet.

#### Accessibility

The dropdown is named by the card's Theme title and reads the current theme; the menu marks the current theme as checked, and a screen reader hears "Theme" before each value the arrows step to. In both retro themes, text and the five contextual colors reach 4.5:1 on every surface (`--surface`, `--bg`, `--surface-2`, `--hover`), each of the seven label colors reaches 4.5:1 on its own fill, and priority icons and lane dots reach 3:1; `tests/priorityContrast.test.js` extends to both retro themes. Color never carries meaning alone.

#### Components and styling

Approved in the mockup (`mockup/snapshots/*-canvas.html` in this folder, the Canvas option with the top bar). Retro Light: the main window takes very light warm neutrals (`--bg` `#f7f5f0`, `--surface-2` `#f3f0ea`, `--hover` `#ece8df`, `--border` `#e7e3d9`, `--border-strong` `#d3cdc1`); the top bar and the page header sit on `--bg`, so white (`--surface`) is left for cards, panels, the search field, inputs and menus; the sidebar is a slightly deeper warm tint (`#f2efe8`) with its own border, hover and selected-row colors. Retro Dark: today's graphite neutrals with the top bar and page header on `--bg` and the sidebar one shade apart (`#191919`). Both: the accent is the logo's violet (`#705393`, `#ab92d9` in dark); success, warning, error and info come from the green, orange, red and plum stripes; labels draw on all seven stripes; lane dots and priority icons take stripe colors; the sprint progress bar fills with the violet primary. The layout, shapes and type are the same in all five themes. Light and Dark are unchanged.

#### Responsive layout

The same at 1440 px and 390 px as today, with no sideways scroll; the Theme dropdown fills the card's width in the Settings modal at 390 px.

#### Read-only board

Unchanged: the theme is the viewer's own choice and needs no write access.

#### Empty, loading and error states

The skeletons, banners and toasts take the retro tokens; their copy is unchanged.

#### Live updates

N/A: the theme is per browser and changes nothing on the server.

#### CLI, MCP and API parity

N/A: browser only, a display preference.

#### Bulk operations

N/A: no action on tickets.

#### Documentation

The README's Features section mentions the retro themes in one line, and the `imago-tokens.css` header says which values come from the logo.

### Out of Scope

- The full-height sidebar layout, tried in the mockup: every theme keeps today's top bar layout.
- The striped sprint progress bar and the disk mark in the sidebar, tried in the mockup and dropped.
- New fonts, outlines on components or other shape changes.
- A theme shortcut or a theme command in search.

### Additional information

- Source: chat with the user, 2026-12-09.
- Design: `mockup/snapshots/` in this folder, the approved Canvas option with the top bar: Board, Planning and Ticket at 1440 px and 390 px in light and dark, and `palette.html` with the token values and their contrast ratios, approved 2026-12-09. The rejected variants were removed once the themes shipped.
- Related: none.
- Open questions: none.
