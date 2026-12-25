---
title: Title-case the folders in the wiki's page list
type: bug
priority: Low
assignee: lioneil
reporter: lioneil
labels: [web]
points: 1
parent: DEV-0005
sprint: SPRINT-0011
created: 2026-12-26T04:55:53+08:00
updated: 2026-12-26T05:23:23+08:00
resolved: 2026-12-26T05:23:23+08:00
---

### Description

The wiki's page list shows a folder that has no README by its name on disk, such as `guide` and `work`, while every other row shows a title. `buildTree` in `web/src/composables/useWikiTree.js` uses the folder's name as the row's name.

Requested by the user on 2026-12-26.

### Steps to reproduce

1. Open the Wiki page of this project's board.
2. Read the names of the folders in the page list.

### Current result

```
Coding Standards
guide
work
```

### Expected result

A folder with no README is shown in title case, with hyphens and underscores as spaces. The folder on disk and the page addresses keep their names, and a folder with a README keeps the title of that page.

```
Coding Standards
Guide
Work
```

### Additional information

- Feature: the page list came with the wiki on the board, DEV-0193.
- Severity: Low.
- Reproduced: opened the Wiki page: the folders read `guide` and `work`.
- Re-tested: opened `/wiki/guide/sprints` on the new build: the folders read Guide and Work, and the address is unchanged.
