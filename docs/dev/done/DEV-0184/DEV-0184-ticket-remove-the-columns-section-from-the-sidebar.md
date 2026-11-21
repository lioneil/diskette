---
title: Remove the Columns section from the sidebar
type: task
priority: Medium
reporter: lioneil
labels: [web]
points: 2
sprint: SPRINT-0006
created: 2026-11-21T09:44:59+08:00
updated: 2026-11-21T12:15:13+08:00
links: {relates: [DEV-0092]}
rank: 158208
resolved: 2026-11-21T12:15:13+08:00
---

### Summary

The sidebar's Columns section comes out of the sidebar: the "Columns" `SectionLabel` and the `nav` of `NavRow`s under it in `web/src/components/sidebar/Sidebar.vue`, the rows that show one column alone or every column again. Its markup moves into its own component, `SidebarColumns.vue`, which nothing mounts for now. Requested by the user on 2026-11-21.

### Impact

The sidebar shows the Board and Planning rows and the Coming Soon™ rows. The Columns rows are the board's only way to show one column alone and to jump from the Planning page to a column (`goTo` in `web/src/composables/useColumnNavigation.js`), so neither is offered until DEV-0092 gives each lane a context menu. DEV-0092 planned this removal together with that menu; it keeps the menu.

### Approach

- Move the section into `web/src/components/sidebar/SidebarColumns.vue`, with the reads it needs from `useColumnNavigation` and `useBoard`, and its status dot style under a class named after the component (search `sidebar-columns` in `web/src` first). Mount it nowhere.
- `Sidebar.vue` keeps `total` from `useColumnNavigation` for the Board row's count, and drops the imports and reads the move leaves unused.
- `useColumnNavigation.js` and `web/tests/useColumnNavigation.test.js` stay. The Columns row assertions in `web/tests/Sidebar.test.js` move to a test of `SidebarColumns`.
- If keeping the component unmounted fails a lint rule, delete the section outright: the user allowed either.

### Done when

- [ ] The sidebar shows no Columns label or rows, at 1440 px and in the 390 px sheet, and the Board row still shows its ticket count.
- [ ] `SidebarColumns.vue` holds the section, nothing mounts it, and its test passes (or the section is deleted, as the Approach allows).
- [ ] `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` pass in `web/`.
