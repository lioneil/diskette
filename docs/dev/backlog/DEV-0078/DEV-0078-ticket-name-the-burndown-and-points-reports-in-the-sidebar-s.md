---
title: Name the burndown and points reports in the sidebar's Reports hint
type: task
priority: Trivial
reporter: lioneil
labels: [web]
points: 1
created: 2026-11-02T13:19:34+08:00
updated: 2026-11-04T16:13:43+08:00
links: {relates: [DEV-0052, DEV-0055, DEV-0056]}
sprint: SPRINT-0005
rank: 33792
---

The sidebar's Reports row says "Comes with sprint planning", but sprint planning has shipped and Reports has not. The hint should name what brings Reports: the burndown chart (DEV-0055, "Show a burndown chart for the active sprint") and the committed and completed points comparison (DEV-0056, "Compare committed and completed points on a Reports page").

- `web/src/components/sidebar/Sidebar.vue:27`: change `hint: 'Comes with sprint planning'` to a hint that names the burndown and points reports, in the same short form as the Wiki and Chat hints.

**Out of Scope:** `web/src/components/illustrations/IllustrationNotFound.vue` has no importer, and it stays: the 404 and 503 illustrations are both kept as components.

**Done when:** the Reports row's hint names the burndown and points reports, no hint says "sprint planning", and the web tests and lint pass.
