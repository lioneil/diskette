---
title: Show an error on the End field when the active sprint's end date is cleared
type: bug
priority: Medium
reporter: lioneil
labels: [web]
points: 2
created: 2026-11-02T13:19:33+08:00
updated: 2026-11-14T15:02:21+08:00
links: {relates: [DEV-0052]}
sprint: SPRINT-0004
rank: 18263
resolved: 2026-11-14T15:02:21+08:00
---

Clearing the End date of the active sprint and pressing Save sends the request with `end: ""` and shows only a warning toast, with no mark on the field. Found by the review of the Planning page on 2026-11-02.

### Steps to Reproduce

1. In a scratch copy of a project that has SPRINT-0003 planned, run `diskette serve --port 7759` and open http://localhost:7759/planning.
2. Open Edit on the active sprint.
3. Clear the End field and press Save.

### Expected Result

The dialog stays open, the End field shows an error that it is required, and no request is sent.

### Actual Result

The request goes out with `end: ""`, the server refuses, and the user sees a warning toast with nothing marked on the field.

### Environment

Diskette web board on main at `96d4e83`, Chrome.

### Severity / Impact

Anyone who clears End on an active sprint sees a refusal they cannot attribute to a field. No data is lost.

### Additional Information

- Where: `web/src/composables/useSprintDialog.js:70` (`endRequired`), `:98-103` (`submit` checks only the name).
- Suspected cause: the form submits through `@commit` and `@submit.prevent`, so native validation never runs, and `submit()` checks only the name.
- Expected fix: in `submit()`, when `endRequired` is true and `form.end` is empty, set an error on End the way the name check does, and return.
- Related: DEV-0052.
