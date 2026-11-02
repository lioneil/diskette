---
title: Spatial Keyboard Navigation for the whole app
type: feature
priority: Medium
reporter: lioneil
labels: [Quality of Life]
created: 2026-10-29T09:52:30+08:00
updated: 2026-11-02T21:50:50+08:00
sprint: SPRINT-0002
points: 8
---

Make the whole web app operable from the keyboard alone, the way a video game menu is operable from a controller: every UI element can be reached by navigation, focus is always somewhere visible, and the same few keys mean the same thing on every screen. The board is the first and largest surface: Down arrow in the search field moves focus onto the board, and from there the arrow keys reach every card and lane.

### Need / Pain / Gain

Arrow keys already move between cards once a card has focus (`onKeydown` in `web/src/components/board/KanbanBoard.vue`), but there is no quick way onto the board. From the search field, Tab walks through every toolbar filter first. Lane headers (collapse, isolate) are outside the arrow-key movement, and nothing leads back from the board to the search field. Someone who searches, then wants to open the result, has to reach for the mouse. Outside the board it is worse: the sidebar, the toolbar, the ticket drawer and the dialogs each behave differently, and some controls can only be reached by Tab walking or by pointer.

### Business Value

Search, pick and open becomes a keyboard-only flow, which is how the people who work in the terminal and the command palette already work. A single navigation model across the app means it is learned once. It also makes the app usable for anyone who cannot use a pointer.

### User Story

As a keyboard-first user, I want to reach and operate every part of the app with a small, consistent set of keys, so that I never need the mouse to find, read or act on a ticket.

### Design model: controller-style navigation

Game menus solve this with a controller, which has no pointer: a D-pad moves a visible highlight between elements in screen space, one button confirms, one button goes back, and the shoulder buttons switch between panels. The app follows the same model:

- **D-pad (arrow keys):** spatial movement between the elements of the current region, in the direction pressed.
- **Confirm (Enter or Space):** activates the focused element.
- **Back (Escape):** closes the innermost layer (menu, dialog, drawer) and returns focus to the element that opened it, or from the board returns to the search field.
- **Shoulder buttons (a pair of keys such as `[` and `]`, or F6 and Shift+F6):** cycle focus between the app's regions (sidebar, toolbar, board, drawer).
- **Focus memory:** each region remembers its last focused element, so returning to a region resumes where the user left it.

### Acceptance Criteria

1. [ ] **Given** any screen of the app, **then** every interactive element (buttons, filters, menu items, lane headers, cards, sidebar entries, drawer sections, links, dialog controls) can be reached and activated with the keyboard alone, and the focused element always shows a visible focus ring.
2. [ ] **Given** focus is in the board search field, **when** the user presses Down arrow, **then** focus moves to the first card of the first expanded lane that has cards, with its focus ring visible and the card scrolled into view.
3. [ ] **Given** a card has focus, **then** Up and Down move within the lane, Left and Right move to the neighboring expanded lane with cards, landing on the same row or that lane's last card (as today), and Home and End jump to the first and last card of the lane.
4. [ ] **Given** the first card of a lane has focus, **when** the user presses Up arrow, **then** focus moves to that lane's header, where Enter or Space collapses or expands it and the isolate action is reachable from the keyboard. Down from the header returns to the first card.
5. [ ] Enter on a focused card opens its ticket in the drawer, and closing the drawer returns focus to that card (as today).
6. [ ] Escape on the board, or the `/` key, returns focus to the search field with its text selected.
7. [ ] **Given** the ticket drawer is open, **then** the arrow keys move between its sections, links and controls, and Escape closes it and returns focus to the element that opened it.
8. [ ] The region keys cycle focus between the sidebar, the toolbar, the board and the open drawer, and each region resumes at its last focused element.
9. [ ] Each region takes a single Tab stop (roving `tabindex`): Tab from the search field still reaches the toolbar filters, and Tab into the board lands on the last focused card rather than walking every card.
10. [ ] Focus is never lost: when the focused element disappears (a card filtered out, a lane collapsed, a dialog closed), focus moves to the nearest remaining element in the same region instead of falling back to the page body.
11. [ ] With no cards on the board (an empty project, or a search that matches nothing), Down arrow in the search field does nothing and nothing errors.
12. [ ] The keys are listed in the keyboard shortcuts dialog.

### Feature checklist

#### Settings entry

N/A: the keys are fixed, like the board's other shortcuts, and each region's last focused element is remembered in memory for the visit only, so nothing is stored.

#### Keyboard shortcut

Down in the search field moves onto the board; Home and End jump within a lane; Up from a lane's first card reaches its header; `/` and Escape return to the search field (`/` already filters the board); the region keys cycle between the sidebar, the toolbar, the board and the open drawer. The keys live in the shared table in `web/src/composables/useShortcutTable.js`: the "On the board" group gains the Down, Home, End and lane header rows, and a new "Anywhere" group holds the region keys, so the Keyboard shortcuts modal lists them (AC 12). `[` is taken (it toggles the sidebar), so the region keys lean to F6 and Shift+F6, which the board does not use; F6 moves focus to the address bar in Chrome and Firefox, so the spec confirms each browser delivers it to the page when `preventDefault` is called.

#### Context menu entry

N/A: navigation adds no actions. The card context menu (DEV-0037) follows the same focus rules: it opens from the focused card with the Menu key or Shift+F10, and Escape returns focus to the card.

#### Keyboard navigation

The Acceptance Criteria are the feature. Where focus goes: Down from the search field to the first card of the first expanded lane with cards; Enter on a card into the drawer, and back to the card when the drawer closes; Escape or `/` from the board to the search field with its text selected; Up from a lane's first card to its header and Down back; a region key to the next region's last focused element; a removed element's focus to the nearest remaining element in its region.

#### Accessibility

Each region is a landmark with a name: the sidebar's `aside` ("Project"), the toolbar's `role="toolbar"` ("Filter and sort"), the board's `main`, and the drawer. Moving between regions announces the region's name through `useAnnounce`. Each region has one Tab stop (roving `tabindex`), and the focused element always shows the app's focus ring, unclipped (DEV-0023), in both themes. Scrolling a focused card into view uses `behavior: 'auto'` under `prefers-reduced-motion`.

#### Components and styling

No new visible component, so no mockup: the focus ring is the app's existing one. New: a `useRegions` composable for the region keys and focus memory, with the board's arrow handling in `KanbanBoard.vue` (`onKeydown`) and `useColumnNavigation` extended for the search field, Home, End and lane headers.

#### Responsive layout

No layout changes. At 390 px the sidebar is a sheet and the drawer covers the board, so the region keys skip the sidebar while its sheet is closed and skip the board while the drawer is open. At 1440 px every region is in the cycle. No sideways scroll.

#### Read-only board

Every navigation key works for a viewer without write access (`can_write` false). The Alt+arrow card moves stay writer only, as DEV-0016 made them, and the server's refusals are unchanged.

#### Empty, loading and error states

With no cards (an empty project, or a search that matches nothing), Down in the search field does nothing (AC 11). While the board loads, Down does nothing. When the stream is down, the offline banner's Retry button is a Tab stop between the app bar and the board. No toasts.

#### Live updates

A card focused when a live update removes or hides it gives its focus to the nearest remaining card in its lane, or the lane header (AC 10). A card moved by the CLI, an agent or another browser keeps focus in its new lane when it stays visible. Nothing is saved, so there is no conflicting save.

#### CLI, MCP and API parity

Browser only: keyboard navigation has no CLI, MCP or API equivalent.

#### Documentation

N/A: the Keyboard shortcuts modal is the documentation for the keys; no `--help`, README or wiki page lists them.

### Out of Scope

- Moving cards between lanes or reordering them from the keyboard, which belongs with drag-and-drop editing (DEV-0016).
- Gamepad API support. The controller is the design model; the input is the keyboard.

### Additional Information

- Design: none. The focus ring is the app's existing one.
- Related: DEV-0023 (clipped focus ring in the toolbar), DEV-0025 (search clear button, which shares the search field's Escape key), DEV-0029 (Tab inside a dialog over an open ticket), DEV-0016 (keyboard card moves), DEV-0004 (web board).
- Open questions: should Escape in the search field clear the text (DEV-0025) and a second Escape leave the field, or should the two keys stay separate? A single rule across both tickets avoids the conflict. Which keys act as the region keys: `[` and `]`, F6 and Shift+F6, or both?
- Since this ticket was written, the board's `[` key toggles the sidebar and the ticket drawer has its own keys (DEV-0050: `j`, `k`, `r`, `1` to `9`, `e`, `m`, `a`, `p`, `l`, `y`, `Shift+Y`, `.`), so the region keys question leans to F6 and Shift+F6.
- The Sprints, Backlog and Epics pages planned in this sprint (DEV-0052, DEV-0053, DEV-0054) add `G` sequences to move between pages; the region keys cycle the regions of whichever page is open.
- If the work runs past 8 points, it splits into board navigation (AC 2 to 6 and 9 to 11) and the regions plus the drawer (AC 1, 7, 8 and 12).
