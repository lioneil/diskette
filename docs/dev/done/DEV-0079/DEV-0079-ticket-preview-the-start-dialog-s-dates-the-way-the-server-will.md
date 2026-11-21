---
title: Preview the Start dialog's dates the way the server will record them
type: bug
priority: Low
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-02T13:19:34+08:00
updated: 2026-11-21T09:06:29+08:00
links: {relates: [DEV-0052]}
sprint: SPRINT-0005
rank: 22897
assignee: lioneil
resolved: 2026-11-21T09:06:29+08:00
---

The Start dialog's date preview can disagree with what the server records. For a planned sprint with an end date and no start, where the end is before today, the dialog reads "Nov 2 to Oct 30" and "-2 days", and after Start sprint the server refuses with "end is before start". Separately, the preview uses the browser's today while the server fills an unset start with its own today. Found by the review of the Planning page on 2026-11-02.

### Steps to Reproduce

1. In a scratch copy of a project, give a planned sprint (for example SPRINT-0003) an end date before today and no start date.
2. Run `diskette serve --port 7759` and open http://localhost:7759/planning.
3. Press Start on that sprint and read the dialog.
4. For the second case, open the board from a browser whose time zone is on a different calendar day than the server, close to midnight, and read the previewed start and end.

### Expected Result

The preview shows the dates the server will write. When the end is before the start, the dialog blocks the start and says why ("Ends before it starts"), and it shows no length.

### Actual Result

The dialog shows an inverted range and a negative length, and Start sprint ends in a server refusal. Near midnight in another time zone the preview is one day off from what is written.

### Environment

Diskette web board on main at `96d4e83`, Chrome.

### Severity / Impact

Low: the server refuses the bad start, and the one-day offset needs a time zone mismatch near midnight. The user sees numbers that are wrong.

### Additional Information

- Where: `web/src/composables/useSprintActions.js:68-80` (`first` at `:70`, `last` at `:71`, `length` at `:72`, `todayISO()` at `:69`); server `StartSprint` in `internal/domain/sprints.go:344`.
- Suspected cause: the preview computes today in the browser, and nothing checks that the end is not before the start.
- Expected fix: prefer the server's date, for example a `today` field on the meta endpoint, so the CLI, API and board agree. Fall back to blocking the start with a reason in `startReason` when the end is before the start, and leave the length out.
- Related: DEV-0052.
- Joined on 2026-11-21: the active sprint's days left, on the Planning page's card and in the app bar chip, count from the server's today too. With the server a day ahead, a sprint it had just started read one day more than it has. Points raised from 2 to 3.
- Found while testing on 2026-11-21: a refused Start button never shows its tooltip, because `Button` turns off pointer events on an `aria-disabled` button (`web/src/components/controls/Button.vue`, the `.button[aria-disabled='true']` rule). Fixed in this ticket; points raised from 3 to 5.
