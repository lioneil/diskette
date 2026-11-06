---
title: Show a sprint with an unknown state as its own state, and keep it out of the planned list and the Complete destination
type: bug
priority: Low
reporter: lioneil
labels: [web]
points: 2
created: 2026-11-02T13:19:33+08:00
updated: 2026-11-04T16:13:43+08:00
links: {relates: [DEV-0052]}
sprint: SPRINT-0005
rank: 29696
---

A sprint file with a blank or misspelled state is shown as Planned on the Planning page, but the server treats only the exact state `planned` as planned. The page can then name the wrong sprint as the Complete destination. Found by the review of the Planning page on 2026-11-02.

### Steps to Reproduce

1. In a scratch copy of a project, edit a sprint file so its state is blank or misspelled (for example `state: plannd`), and give it the lowest sprint code.
2. Run `diskette serve --port 7759` and open http://localhost:7759/planning.
3. Look at that sprint's group, then press Complete on the active sprint.

### Expected Result

The sprint shows its raw state in its own group or badge, is not offered as the Complete destination, and the confirmation names the next sprint whose state is exactly `planned`, or the backlog.

### Actual Result

The sprint is listed as Planned with no Start button and a locked Start date. The Complete confirmation names it as the destination, while the server moves the tickets to the next sprint whose state is exactly `planned`, or to the backlog.

### Environment

Diskette web board on main at `96d4e83`, Chrome.

### Severity / Impact

Only hand-edited sprint files trigger it. The confirmation tells the user one thing and the server does another. Workaround: fix the state in the sprint file.

### Additional Information

- Where: `web/src/composables/usePlanningGroups.js:50-52` (planned) and `:63` (`target: planned.value[0]`), `web/src/components/planning/SprintGroup.vue:74` (Start only when `planned`), `web/src/composables/useSprintDialog.js:68`; server `CompleteSprint` and `StartSprint` in `internal/domain/sprints.go` (`:354`, `:619`).
- Suspected cause: the page treats any state that is not active or completed as planned.
- Expected fix: derive `planned` and the completion target from `state === 'planned'`, and show any other state as its raw text in its own group or badge.
- Related: DEV-0052.
