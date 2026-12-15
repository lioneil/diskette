---
title: DEV-0058 spec links a missing mockup
type: bug
priority: Medium
reporter: lioneil
labels: [docs]
points: 1
created: 2026-12-05T22:35:37+09:00
updated: 2026-12-09T03:56:09+08:00
sprint: SPRINT-0008
resolved: 2026-12-09T03:56:09+08:00
rank: 196608
---

### Steps to Reproduce

1. From the repo root run:

   ```
   diskette check
   ```

### Expected Result

The check passes on a clean checkout.

### Actual Result

```
link  docs/dev/done/DEV-0058/DEV-0058-spec-mark-each-priority-with-a-colored-icon.md  progress/mockup/index.html does not exist
```

`diskette check` exits 1 on `origin/main`.

### Environment

- `origin/main` at 43fd6d6.

### Severity / Impact

Low for users. Medium for the team: a check that always fails stops anyone noticing a new broken link.

### Additional Information

- Found on 2026-12-05 while filing DEV-0206. The mockup was kept in the ticket's local `progress/` folder, which is not committed.
- The fix removes the link or points it at a committed copy of the mockup.
