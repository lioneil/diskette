---
title: Board search header and filter menu polish
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-20T19:03:35+08:00
updated: 2026-11-20T19:07:40+08:00
links: {blocks: [DEV-0175]}
sprint: SPRINT-0005
---

### Goal

**As someone narrowing the board**, _I want the search as a button that turns the whole page header into a search field, the Type menu's rows led by their type glyphs, and an empty filter menu that says it is empty_, **so that** _the header gives its filter menus more room and every menu reads at a glance_.

### Need / Pain / Gain

The Board page's search field (`SearchInput` in `BoardToolbar.vue`) takes 120 to 240 px of the header, so the filter menus run out of room and scroll sideways sooner. The Label menu opens as an empty white box when no ticket on the board has a label: `useBoardFilters` builds each menu's options from the tickets, and `DropMenu` draws nothing for an empty list. The Type menu lists bare names, while the drawer's type menu (`TicketTypeMenu.vue`) leads each row with the type's glyph. DEV-0175 designs the same search button for the Planning page's Epics card, so one component serves both headers. Asked for by the user on 2026-11-20.

### Business Value

The board's header gives its filter menus the room the field took, the filter menus read the same as the drawer's menus, and the Board and the Epics card search the same way from one component.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

"/" opens the search header on the Board page with focus in its field, as it focuses the field today (`useSearchShortcut.js`). The Keyboard shortcuts modal keeps its row "Filter the board or the Planning page" (`useShortcutTable.js`), since the Planning page keeps its field. No new key.

#### Context menu entry

N/A: the search and the filter menus are controls of the page header, and no context menu lists them.

#### Keyboard navigation

The search button takes the field's place in the Tab order, first among the header's tools. Click, Enter, Space or "/" opens the search header with focus in the field; typing narrows the board by code or title as it does today. Escape clears the query, closes the search header and returns focus to the button. The clear button shows whenever the search header is open: with text it empties the field and keeps it open, and on an empty field it closes it and returns focus to the button. Tab out of an empty field closes it; Tab out of a field that holds a query keeps it open. A filter menu with no items opens with focus on its empty row, and Escape closes it and returns focus to its button, as from any menu.

#### Accessibility

The search button is an icon button named "Filter by code or title", with the title "Filter by code or title (/)" and `aria-keyshortcuts="/"`. The field's accessible name is "Filter by code or title". The ticket count hides with the rest of the header while the search header is open, so the count ("12 of 40 tickets") is announced through `useAnnounce` when typing pauses. A menu's empty row is a `menuitem` with `aria-disabled="true"`, focused when the menu opens, so a screen reader reads "No labels". The type glyphs in the Type menu are decorative, since each row's label names the type. With reduced motion the two headers swap with no movement and no fade.

#### Components and styling

- `SearchHeader`, a new organism with a `v-model` for the query and the props `label`, `placeholder` and `shortcut`. Closed, it lays out its default slot, then `SearchHeaderButton`, then its `append` slot; open, it shows `SearchHeaderField` across its full width and hides the rest.
- `SearchHeaderButton`: an icon `Button` holding `IconSearch` (`web/src/components/icons/IconSearch.vue`).
- `SearchHeaderField`: the full-width field, built on `SearchInput` with no border, no background and no focus ring. `SearchInput` gains Vuetify's `persistentClear` prop and `click:clear` event for the clear button that shows on an empty field.
- `PageHeader` places its title in `SearchHeader`'s default slot when the page gives it a search, so the title hides with the rest. The Board puts its count in the default slot, and its filter menus, Clear, divider and sort in the `append` slot.
- The motion is DEV-0175's: the magnifier slides from the button to the start of the header (280 ms, `--ease-out`) while the rest fades out, and closing runs it back (240 ms).
- The Type menu reuses what `TicketTypeMenu.vue` does: `FilterPopover` fills `DropMenu`'s `type` slot with `TypeGlyph`, `useFilterMenu` passes each option's `type` through, and the Type options of `useBoardFilters` and `usePlanningView` carry it. `TicketTypeMenu` itself is a single-choice picker whose trigger is the ticket's own glyph; the filter is a multi-choice menu with a named button and a count badge, so it is not reused whole.
- `DropMenu` gains Vuetify's `noDataText` prop, "No items" by default, drawn as one dimmed row when the menu has no items. `FilterPopover` passes each menu's own text.
- The mockup is [mockup/index.html](mockup/index.html), reviewed by the user before the build.

#### Responsive layout

At 1440 px the search header keeps the page header's height and the field spans it. At 390 px the closed header keeps today's two rows, the title row holding the search button and the menus below; the open search header is one row holding the field. No sideways page scroll at either width. The filter menus are bottom sheets at 390 px as today, the empty row and the glyphs included.

#### Read-only board

A viewer (`can_write` false) gets the search and the filter menus, since neither changes anything. The server is unchanged.

#### Empty, loading and error states

The Label menu with no labels shows "No labels", the Type menu with no tickets "No types", and the Priority menu "No priorities". The Assignee and Sprint menus always hold their Unassigned and No sprint rows. Filtering shows no toast.

#### Live updates

A ticket filed, edited or moved from the CLI, an agent or another browser joins or leaves the narrowed board under the same query, as today, since `useBoardView` filters the live list. A label added elsewhere replaces "No labels" with that label the next time the menu opens.

#### CLI, MCP and API parity

Browser only: `diskette list` already filters by text and by field, and the MCP list tool and `/api/v1` list tickets.

#### Bulk operations

N/A: the search and the menus narrow the board, and act on no selection of tickets.

#### Documentation

None: the Keyboard shortcuts modal's "/" row is unchanged.

### Out of Scope

- The Planning page's search field, which keeps its field and its "/" binding.
- The Epics card's search, which DEV-0175 builds from `SearchHeader`.
- Type glyphs in the Planning page's phone Filter and sort submenu, whose rows draw no glyphs today, priority included.
- A search field inside the menus, which is DEV-0174.

### Additional information

- Source: the user's request on 2026-11-20: "add an empty state for the Label Menu", "In the Type Menu add the type's icons similar to the TicketTypeMenu.vue - in fact, check if we can reuse this", "Board page search: convert it into an icon only and when clicked it will expand to the whole Page Header like the one ticket we have for Epic Card. Componentize this". On the approach: "a single organism-sized component: SearchHeader: SearchHeaderButton, SearchHeaderField (the full width), slot", mocked up "with both the PageHeader and a Card".
- Design: [the mockup](mockup/index.html), awaiting the user's review.
- Related: DEV-0175 builds the Epics card search from `SearchHeader` and is blocked by this ticket; DEV-0174's "No matches" row is the empty row `noDataText` draws; DEV-0025 added the board field's clear button.
- Open questions: whether a `Card`, `CardHeader`, `CardBody` and `CardFooter` family is built, here or in its own ticket. The codebase has none: each card is a `Sheet` with a header of its own (`SettingsCard.vue`, `SprintGroup.vue` with `PlanningGroupHeader.vue`, the `planning-epics-header` Flex in `PlanningEpics.vue`, `KanbanColumn.vue`). The mockup names the Epics card's parts that way.
