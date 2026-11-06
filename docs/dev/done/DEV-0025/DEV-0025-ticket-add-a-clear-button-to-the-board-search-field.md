---
title: Add a clear button to the board search field
type: feature
priority: Low
reporter: lioneil
labels: [Quality of Life]
created: 2026-10-29T09:40:12+08:00
updated: 2026-11-01T04:04:05+08:00
points: 1
sprint: SPRINT-0001
resolved: 2026-11-01T04:04:05+08:00
rank: 113664
---

Append an X button to the board toolbar's search field that clears the text in one click.

### Need / Pain / Gain

The search field (`web/src/components/board/SearchInput.vue`) can only be cleared by selecting the text and deleting it. After a search narrows the board, getting back to every ticket takes more effort than starting the search did.

### Business Value

Searching becomes a quick, reversible action, so people use it more freely to find tickets on a busy board.

### User Story

As someone filtering the board by code or title, I want an X in the search field that clears it, so that I can return to the full board in one click.

### Acceptance Criteria

1. [x] **Given** the search field holds text, **then** an X button shows at its end, in place of the `/` key hint.
2. [x] **When** the user clicks the X, **then** the text is cleared, the board shows every ticket the other filters allow, and focus returns to the search field.
3. [x] **Given** the search field is empty, **then** the X is hidden and the `/` hint shows as today.
4. [x] The X is a real button with the accessible name "Clear search", reachable by Tab and operable with Enter and Space, and its focus ring is fully visible (see DEV-0023).
5. [x] Escape in a non-empty search field clears it as well. In an empty field, Escape keeps its current behavior.

### Feature checklist

#### Settings entry

N/A: clearing a field is an action with nothing to configure.

#### Keyboard shortcut

Escape in the non-empty board search field clears it. The key is handled on the field, so it reaches nothing else while the field holds text. It is added to the Keyboard shortcuts modal as "Clear the board filter: Esc", next to "Filter the board: /".

#### Context menu entry

N/A: the search field has no context menu, and the browser's own menu stays on the input.

#### Keyboard navigation

Tab from the search field reaches the X, the next stop before the filter menus. Enter or Space on the X clears the text and returns focus to the field. Escape in the field clears it and focus stays in the field. In an empty field Escape does what it does today.

#### Accessibility

The X is a native button named "Clear search", with the same title as a tooltip. Its focus ring is drawn in full with the board's `--focus-width` and `--focus-offset`. The board count beside the title is already a polite live region, so the new total is announced when the search clears. The icon uses `--text-dim`, which meets contrast in both themes. Nothing animates.

#### Components and styling

It reuses the `Button` control (ghost, icon only, extra small) and `IconX`, and adds a `clearable` prop to `SearchInput` so the command palette's field keeps its current look. The button is the `/` hint's 18px square, so the field keeps its width as text comes and goes. Mockup: `progress/mockup/`, open `index.html#/board`.

#### Responsive layout

At 1440 px the X takes the hint's slot at the field's end. At 390 px the hint is hidden today, and the X still shows while the field holds text, at a 28px touch size. No sideways scroll at either width.

#### Read-only board

The same for a viewer without write access: searching never writes, so the server is not involved.

#### Empty, loading and error states

N/A: the button shows only while the field holds text, and clearing cannot fail. No toast, since the board itself changes.

#### Live updates

N/A: the search text is per browser and changes nothing on disk.

#### CLI, MCP and API parity

Browser only. The CLI and MCP search with a query argument and have no field to clear.

#### Documentation

The Keyboard shortcuts modal gains the Escape row. No `--help`, README or wiki page describes the search field.

### Out of Scope

- Clearing the Type, Priority, Assignee, Label and Sprint filters, which the toolbar's own clear action handles.
- The command palette's search field.

### Additional Information

- Design: the X uses the existing Lucide `x` icon at the field's icon size, styled like the `/` key hint's slot.
- Related: DEV-0023 (toolbar focus ring), DEV-0004 (web board).
- Open questions: none.
