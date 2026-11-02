---
title: Filter the Planning page's rows with a search field
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-02T21:44:43+08:00
updated: 2026-11-03T00:05:01+08:00
links: {relates: [DEV-0025, DEV-0052, DEV-0083]}
sprint: SPRINT-0002
---

The Planning page gets a search field that narrows every sprint and the Backlog to the rows whose code or title match, so a writer can find a ticket in a long Backlog without scrolling. Requested by the user on 2026-11-02.

### Need / Pain / Gain

The Planning page (`web/src/components/planning/PlanningMainWindow.vue`) lists every open and planned sprint and the whole Backlog with no way to narrow them. Finding one ticket means scrolling, or opening the command palette, which finds the ticket but opens it in the drawer without showing where it is in the plan. The board already has a search field (`SearchInput` in `BoardToolbar.vue`, matching code and title in `useBoardView.js`), so the two pages behave differently.

### Business Value

During planning a writer often looks for specific tickets to pull into a sprint ("the login bugs", "DEV-0042"). A filter brings them up in place, with their group and order, ready to drag or move.

### User Story

As a writer planning a sprint, I want to type part of a ticket's code or title and see only the matching rows in each group, so I can find and move tickets without scrolling the whole Backlog.

### Acceptance Criteria

1. [ ] **Given** the Planning page, **when** the user types in the search field, **then** each group shows only its rows whose code or title contain the text, ignoring case, with the same match rule as the board's search.
2. [ ] A group's heading keeps its full ticket and point totals and adds how many rows match ("2 of 7 match"). A group with no match shows its heading and a "No tickets match" line in place of its rows. Collapsed groups stay collapsed.
3. [ ] "/" focuses the field when no other field has focus, the clear button and Escape empty it, and an empty field shows every row again.
4. [ ] **Given** a filter, **when** the user drags a row or presses Alt+Up or Alt+Down, **then** the row goes directly after the shown row above it (or before the shown row below, at the top), and the rows the filter hides keep their order. Move to the top or bottom of its group places it in the whole group.
5. [ ] A ticket changed by the CLI, an agent or another browser joins or leaves the shown rows as its title starts or stops matching.
6. [ ] The text lasts while the user stays on the page and is gone after a reload. It is separate from the board's search text.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

"/" focuses the field, as it does on the board. The Keyboard shortcuts modal's "/" row reads "Filter the board or the Planning page". No browser-reserved key is involved.

#### Context menu entry

N/A: the field has no context menu, and the row menu is unchanged.

#### Keyboard navigation

The field is the first Tab stop after the page title, before Plan a sprint. Escape in the field empties it, and a second Escape leaves it. Tab from the field reaches the first shown row; Up and Down move between the shown rows only.

#### Accessibility

The field is a search input named "Filter tickets". After typing pauses, the count is announced through `useAnnounce` ("3 tickets match", or "No tickets match"). Focus rings and contrast use the board's tokens in both themes. No motion.

#### Components and styling

Reuses `SearchInput` with its clear button, `useSearchShortcut` and the board's `matchesText` rule (moved where both pages can import it). No new component. A mockup of the page header with the field, empty and with a filter applied, at 1440 px and 390 px and in both themes, is approved before the UI is built.

#### Responsive layout

At 1440 px the field is beside the page title, before Plan a sprint. At 390 px it takes the full width under the title. No sideways scroll.

#### Read-only board

A viewer without write access gets the field and the filter, which only read. Drags and moves stay unavailable to them as today.

#### Empty, loading and error states

While the page loads the field is shown and disabled. A filter with no match in any group shows each heading with "No tickets match". The page's existing empty and error states are unchanged.

#### Live updates

Live reloads apply the filter to the new rows, as in AC 5. A move made while filtered keeps today's preview, refusal and conflict behaviour.

#### CLI, MCP and API parity

Unchanged: `diskette list` already takes free text with a sprint term (`diskette list sprint=none login`), and the MCP list tool and `/api/v1` take the same query.

#### Documentation

The Keyboard shortcuts modal's "/" row. No README or wiki page describes the Planning page yet.

### Out of Scope

- Filter menus on the Planning page (type, priority, assignee, label) like the board's.
- Searching ticket bodies.
- Keeping the text across reloads or in the URL.

### Additional Information

- Where: `web/src/components/planning/PlanningMainWindow.vue` (the header), `web/src/composables/usePlanningGroups.js` (the rows of each group), `web/src/composables/useBacklogMoves.js` and `usePlanningSortable.js` (positions while filtered), `web/src/composables/useBoardView.js` (`matchesText`), `web/src/composables/useShortcutTable.js` (the "/" row).
- Related: DEV-0025 (the board search's clear button), DEV-0052 (the Planning page), DEV-0083 (planning order and positions).
