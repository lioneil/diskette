---
title: Recheck the hours per point and the sprint capacity against SPRINT-0004
type: task
priority: Medium
reporter: lioneil
labels: [process]
points: 2
created: 2026-11-12T12:07:08+08:00
updated: 2026-11-15T16:48:57+08:00
due: 2026-11-15
resolved: 2026-11-15T16:48:57+08:00
rank: 148480
---

Recheck the story point rates against SPRINT-0004, as the note at the end of `docs/wiki/work/story-points.md` asks, and decide how rework on a ticket after its estimate is counted. Take it up in SPRINT-0004's retro on 2026-11-15, or before SPRINT-0005 starts on 2026-11-16. Requested by the user on 2026-11-12.

**Done when:** `docs/wiki/work/story-points.md` and the Story points and Sprints sections of `CLAUDE.md` give the hours per point and the sprint capacity measured from SPRINT-0004, and a rule for counting rework, and SPRINT-0005's commitment has been checked against them.

### Need / Pain / Gain

The rates come from one sprint of repetitive migration work. SPRINT-0003 gave about 0.25 hours per point with agents (0.14 agent hours plus the user's reviews) and a capacity of about 90 points a week, after 37% of work was found during the sprint. SPRINT-0004 is a sprint of feature work: on 2026-11-12 it showed 29 tickets and 90 points committed, 3 tickets and 13 points added, and 39 of 108 points done, with three days left.

The rules also say nothing about rework. DEV-0063 was estimated at 8 points, closed, then reopened twice on 2026-11-12, to keep only the side pane (about 3 points of work) and to move the status into the fields (about 2). Its points stayed at 8, so about 5 points of work are not on the board and the sprint's totals understate it.

### Business Value

Sprint commitments match what a week can hold, and the board's points show the work that was done.

### Acceptance Criteria

1. [x] The hours per point for SPRINT-0004 are measured as SPRINT-0003's were (active agent hours and the user's review hours over the points logged), and `docs/wiki/work/story-points.md` gives the result beside SPRINT-0003's, with the date.
2. [x] The sprint capacity is worked out again from SPRINT-0004: points committed against points completed, and the share of points added during the sprint. The 90 point figure in `story-points.md` and in the Sprints section of `CLAUDE.md` is confirmed or changed.
3. [x] A rule for rework after an estimate is decided with the user and written in `story-points.md` and the Story points section of `CLAUDE.md`: when a ticket is reopened, or changed while in review, either its points are raised or the rework is filed as its own ticket. DEV-0063 is the worked example.
4. [x] SPRINT-0005's commitment is checked against the capacity from criterion 2 before the sprint starts, and changed if it is over.

### Out of Scope

- Changing the Fibonacci scale or the split rules at 8 and 13.
- Reports that compute these figures on the board: DEV-0055 (burndown) and DEV-0056 (committed and completed points).

### Additional Information

- Source of the recheck: the last line of the "Sprint capacity" section of `docs/wiki/work/story-points.md`.
- Related: DEV-0063 (the rework that prompted the rule), DEV-0055, DEV-0056.
