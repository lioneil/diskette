---
title: Share one confirm dialog ticket list and one ticket-to-item function
type: task
priority: Low
reporter: lioneil
labels: [web]
points: 2
created: 2026-11-02T13:19:34+08:00
updated: 2026-11-04T16:13:43+08:00
links: {relates: [DEV-0052]}
sprint: SPRINT-0005
rank: 35840
---

The confirm dialog and the sprint actions each write the same code twice, so a change can reach one copy and miss the other.

- `web/src/components/feedback/ConfirmDialog.vue:47-52` and `:56-61`: the `li` with code, title and points is written once for each layout. Move the list into a small `ConfirmItems.vue` used in both places.
- `web/src/composables/useSprintActions.js:95` and `:121`: Start and Complete both write `{ code, title, points: t.points ?? null }`. Add one module-level `toItem` used by both.

**Done when:** `ConfirmDialog.vue` has one ticket list, `useSprintActions.js` has one ticket-to-item function, the dialog looks the same in both layouts, and the web tests and lint pass.
