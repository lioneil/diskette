---
title: Give the Planning page's rows and Plan a sprint button complete accessible names
type: bug
priority: Medium
reporter: lioneil
labels: [web, accessibility]
points: 3
created: 2026-11-02T13:19:33+08:00
updated: 2026-11-13T12:43:11+08:00
links: {relates: [DEV-0052]}
sprint: SPRINT-0004
rank: 18005
resolved: 2026-11-13T12:43:11+08:00
---

The Planning page's rows and its Plan a sprint button have incomplete accessible names. A row is a button named by its text, so a screen reader hears "JD" for the assignee, "3" for the points, nothing for the type and nothing for an unassigned ticket, and it hears the button as "Plan a sprint N" because the key cap is read as text. Found by the review of the Planning page on 2026-11-02.

### Steps to Reproduce

1. In a scratch copy of a project that has SPRINT-0003 planned, run `diskette serve --port 7759` and open http://localhost:7759/planning.
2. Turn on a screen reader (Orca, VoiceOver or NVDA), or open the accessibility tree in Chrome DevTools.
3. Move to a ticket row in SPRINT-0003, then to an unassigned ticket's row.
4. Move to the Plan a sprint button.

### Expected Result

A row announces its type, "assigned to <full name>" or "unassigned", and "<n> points", the way it already announces the priority. The button is named "Plan a sprint" and exposes its shortcut through `aria-keyshortcuts`.

### Actual Result

A row announces the assignee's initials, with the full name only in a nested `title`, the bare number for the points, and nothing for the type or for a missing assignee. The button is announced as "Plan a sprint N".

### Environment

Diskette web board on main at `96d4e83`, Chrome.

### Severity / Impact

Screen reader users cannot tell a row's type, who it is assigned to or what its number means, and hear a stray "N" on the button. Workaround: open the ticket in the drawer, which names each field.

### Additional Information

- Where: `web/src/components/planning/PlanningRow.vue:43` (type glyph), `:54-57` (assignee), `:58-60` (points); `web/src/components/planning/PlanningMainWindow.vue:45` (`<Kbd>N</Kbd>`), `web/src/components/display/Kbd.vue`.
- Suspected cause: `Kbd` renders a plain `span`, so its text joins the button's name, and the row's glyph, initials and number carry no text a screen reader can use.
- Expected fix: add `sr-only` text for the type, "assigned to <name>" or "unassigned", and "<n> points", as the row already does for the priority. Mark the `Kbd` `aria-hidden="true"` and give the button `aria-keyshortcuts="n"`.
- Related: DEV-0052.
