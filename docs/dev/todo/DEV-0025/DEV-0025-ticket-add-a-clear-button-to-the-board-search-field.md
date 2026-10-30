---
title: Add a clear button to the board search field
type: feature
priority: Low
reporter: lioneil
labels: [Quality of Life]
created: 2026-10-29T09:40:12+08:00
updated: 2026-10-29T23:05:57+08:00
points: 1
sprint: SPRINT-0001
order: 5
---

Append an X button to the board toolbar's search field that clears the text in one click.

### Need / Pain / Gain

The search field (`web/src/components/board/SearchInput.vue`) can only be cleared by selecting the text and deleting it. After a search narrows the board, getting back to every ticket takes more effort than starting the search did.

### Business Value

Searching becomes a quick, reversible action, so people use it more freely to find tickets on a busy board.

### User Story

As someone filtering the board by code or title, I want an X in the search field that clears it, so that I can return to the full board in one click.

### Acceptance Criteria

1. [ ] **Given** the search field holds text, **then** an X button shows at its end, in place of the `/` key hint.
2. [ ] **When** the user clicks the X, **then** the text is cleared, the board shows every ticket the other filters allow, and focus returns to the search field.
3. [ ] **Given** the search field is empty, **then** the X is hidden and the `/` hint shows as today.
4. [ ] The X is a real button with the accessible name "Clear search", reachable by Tab and operable with Enter and Space, and its focus ring is fully visible (see DEV-0023).
5. [ ] Escape in a non-empty search field clears it as well. In an empty field, Escape keeps its current behavior.

### Out of Scope

- Clearing the Type, Priority, Assignee, Label and Sprint filters, which the toolbar's own clear action handles.
- The command palette's search field.

### Additional Information

- Design: the X uses the existing Lucide `x` icon at the field's icon size, styled like the `/` key hint's slot.
- Related: DEV-0023 (toolbar focus ring), DEV-0004 (web board).
- Open questions: none.
