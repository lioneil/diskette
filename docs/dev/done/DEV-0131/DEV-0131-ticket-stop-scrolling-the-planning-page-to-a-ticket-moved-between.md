---
title: Stop scrolling the Planning page to a ticket moved between sprints and the backlog
type: task
priority: High
reporter: lioneil
labels: [web]
points: 1
created: 2026-11-06T04:07:22+08:00
updated: 2026-11-09T10:00:04+08:00
rank: 17536
sprint: SPRINT-0004
resolved: 2026-11-09T10:00:04+08:00
---

Moving a ticket between a sprint and the backlog on the Planning page (drag, the row menu or the keyboard) scrolls the page to the moved row. The user wants the page to stay where it is, keeping the glide of the rows and the tint on the moved row. Requested by the user on 2026-11-06.

**Done when:** moving a ticket between any two groups on the Planning page leaves the page's scroll position unchanged, the rows still glide to their new places and the moved row still shows its fading tint, and `web/tests/usePlanningMotion.test.js` no longer expects a scroll.

- Where: `web/src/composables/usePlanningMotion.js`, the `capture` function's returned callback: the `moved?.querySelector('[data-row]')?.scrollIntoView?.({ block: 'nearest', ... })` call, and the JSDoc above `usePlanningMotion` that says the page scrolls to the moved row.
- Check: focus still follows a row moved by the keyboard, if it did before, without the browser scrolling it into view on its own.
- Related: DEV-0053 (moving tickets between sprints and the backlog).
