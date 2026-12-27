---
title: Revamp Settings with a sidebar of categories
type: feature
priority: Medium
reporter: lioneil
points: 5
created: 2026-11-03T10:18:40+08:00
updated: 2026-12-27T22:32:35+08:00
links: {relates: [DEV-0057]}
rank: 21994
labels: [v1]
sprint: SPRINT-0012
resolved: 2026-12-27T22:32:35+08:00
---

Revamp the Settings UI with a sidebar of topics: Appearance, Board, Project, This board and About, each a category that shows its own settings beside the list, so Settings stays easy to scan as more settings are added.

### Need / Pain / Gain

Settings is one modal that stacks every section in a single scrolling column: Appearance, then Board (added with the Done column window), then This board. Each new setting makes the column longer, and finding one means scrolling and reading section labels. Settings screens in comparable tools (GitHub, Linear, VS Code) list their categories in a sidebar and show one category at a time, which keeps each view short and makes the whole set of settings visible at a glance.

### Business Value

Settings can grow (the board, notifications, the AI chat key, the team) without turning into a long page, and a user finds a setting by its category in one click.

### User Story

As someone changing how the board works for me, I want Settings to list its categories in a sidebar, so that I can go straight to the setting I want.

### Acceptance Criteria

1. [ ] **Given** Settings is open, **then** a sidebar lists its categories in this order: Appearance, Board, Project, This board, About, and the area beside it shows the chosen category's settings.
2. [ ] Choosing a category shows its settings at once; the first category is chosen when Settings opens, unless a category was named when opening it.
3. [ ] Every existing setting keeps its behaviour, wording and storage: the theme, the epics switch, the sprints switch and the board details.
4. [ ] Mod+, still opens Settings, and Escape and the close button still close it.
5. [ ] At 390 px the categories become a list that opens each category as its own view, with a back control to the list.
6. [ ] The chosen category can be named when Settings is opened, so another feature can open it on its own category (for example a "Change in Settings" link).

### Feature checklist

#### Settings entry

This ticket reshapes Settings itself. No new setting is added; the existing ones move into their categories unchanged: Theme under Appearance, Epics under Board, Sprints under Project, the project details under This board. About shows what the About dialog shows. The chosen category is not remembered: Settings always opens on the first one, unless a category is named when opening it.

#### Keyboard shortcut

Unchanged: Mod+, opens Settings and Escape closes it. No new key; the categories are reached with Tab and the arrow keys.

#### Context menu entry

N/A: Settings has no context menu.

#### Keyboard navigation

The sidebar is a list of tabs in a vertical `tablist`: Tab reaches the chosen category, Up and Down move between categories and show each, Home and End go to the first and last, and Tab moves into the chosen category's controls. Escape closes Settings from anywhere in it. On a phone, Enter or Space opens a category and its back control returns focus to that category in the list.

#### Accessibility

The sidebar is `role="tablist"` with `aria-orientation="vertical"` and each category a `tab` with `aria-selected` and `aria-controls`; the settings area is the matching `tabpanel`, labelled by its tab. The modal keeps its dialog role, title and focus trap. Focus is visible in both themes, the chosen category's highlight meets contrast in both themes, and switching categories does not animate under reduced motion.

#### Components and styling

Reuses `Modal.vue`, the sidebar's `nav-row` look from `Sidebar.vue` for the category rows, and the Settings modal's existing section, card and row classes (`dk-set`, `dk-set-card`, `dk-set-row`) inside each category. The modal grows wider to hold the sidebar. A mockup of the modal at 1440 px and 390 px, both themes, is approved by the user before the Vue work starts.

#### Responsive layout

At 1440 px the sidebar is a fixed-width column on the modal's left and the chosen category fills the rest, with the modal's height fixed so switching categories does not resize it. At 390 px Settings is the existing bottom sheet, showing the category list first and one category at a time, with no sideways page scroll.

#### Read-only board

Unchanged: every current setting is a per-browser view preference or read-only information, so a viewer without write access gets the same categories and settings.

#### Empty, loading and error states

This board shows its details once the project's details have loaded, as now; before that its category shows the existing loading state. No toast: settings apply at once, as now.

#### Live updates

N/A: the settings are kept in this browser; the project details in This board refresh as they do today.

#### CLI, MCP and API parity

Browser only: Settings holds per-browser preferences and shows the board's details. The CLI and MCP have their own configuration in `.diskette/config.yml` and `.diskette/local.yml`.

#### Bulk operations

N/A: Settings acts on no ticket.

#### Documentation

The README's mention of the board's settings, if any, names the categories. No `--help` text changes.

### Out of Scope

- New settings: each new setting comes with the feature that needs it.
- A Settings page at its own URL in place of the modal.
- Settings kept in `.diskette/config.yml` or `.diskette/local.yml` and edited from the board.

### Additional Information

- Asked for by the user on 2026-11-03: "Settings page UI revamp: Add a sidebar of topics/categories to the settings page."
- Settings today: `web/src/components/settings/SettingsModal.vue`, opened through `useSettingsModal.js`; the Board category arrived with DEV-0057 (the Done column window).
- Decided 2026-12-27: the title is inside a gray sidebar, each category has an icon, and About joins as the last category.
- Decided: Settings stays a modal, as this ticket assumed. The question was whether Settings stays a modal with a sidebar or becomes a page with its own route; this ticket assumes the modal and lists a page as out of scope.
