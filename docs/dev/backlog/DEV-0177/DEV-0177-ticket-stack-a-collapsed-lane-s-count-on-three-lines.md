---
title: Stack a collapsed lane's count on three lines
type: bug
priority: Low
reporter: lioneil
labels: [web]
points: 1
created: 2026-11-20T18:41:26+08:00
updated: 2026-11-20T18:41:26+08:00
rank: 167936
---

A collapsed lane whose window hides some of its tickets shows its count as "58 of 250" on one line, crammed into the narrow lane. Reported by the user on 2026-11-20 with a screenshot of the collapsed Done lane.

### Steps to Reproduce

1. Open the board of a project whose Done lane holds more tickets than its window shows. This repository's own board shows "58 of 250" in Done.
2. Collapse the Done lane with the chevron button in its head.

### Expected Result

The count reads on three centered lines in the collapsed lane: the number shown, "of", and the total:

```
58
of
250
```

The expanded lane keeps "58 of 250" on one line, and the screen reader name stays "58 of 250 Done tickets shown".

### Actual Result

The collapsed lane shows "58 of 250" on one line under its vertical title, wider than the lane's other parts.

### Environment

Diskette web board on main at `0ec22f3`, Chrome, light theme.

### Severity / Impact

Minor: the count is hard to read in a collapsed lane. No data is affected.

### Additional Information

- Where: `web/src/components/board/KanbanColumn.vue`, the `.kanban-column-count` `Block` in the lane head, which renders the windowed text in one string, and the styles for `.kanban-column-count` and `.kanban-column-head-collapsed`.
- A lane without a window shows a single number and is unchanged.
