---
name: Epics
state: closed
start: 2026-11-16
end: 2026-11-22
committed:
  - {code: DEV-0060, points: 2}
  - {code: DEV-0076, points: 1}
  - {code: DEV-0079, points: 3}
  - {code: DEV-0114, points: 5}
  - {code: DEV-0126, points: 2}
  - {code: DEV-0132, points: 3}
  - {code: DEV-0144, points: 2}
  - {code: DEV-0145, points: 3}
  - {code: DEV-0146, points: 5}
  - {code: DEV-0147, points: 3}
  - {code: DEV-0148, points: 5}
  - {code: DEV-0149, points: 2}
  - {code: DEV-0160, points: 2}
added:
  - {code: DEV-0037, points: 3, at: "2026-11-17T21:31:49+08:00"}
  - {code: DEV-0175, points: 3, at: "2026-11-18T18:01:10+08:00"}
  - {code: DEV-0176, points: 8, at: "2026-11-20T13:26:05+08:00"}
  - {code: DEV-0178, points: 5, at: "2026-11-20T19:07:40+08:00"}
removed:
  - {code: DEV-0132, points: 3, at: "2026-11-20T19:08:19+08:00"}
closed: 2026-11-21T09:07:01+08:00
completed:
  - {code: DEV-0037, points: 8}
  - {code: DEV-0060, points: 3}
  - {code: DEV-0076, points: 1}
  - {code: DEV-0079, points: 5}
  - {code: DEV-0114, points: 13}
  - {code: DEV-0126, points: 2}
  - {code: DEV-0144, points: 2}
  - {code: DEV-0145, points: 5}
  - {code: DEV-0146, points: 8}
  - {code: DEV-0147, points: 8}
  - {code: DEV-0148, points: 8}
  - {code: DEV-0149, points: 5}
  - {code: DEV-0160, points: 2}
  - {code: DEV-0175, points: 6}
  - {code: DEV-0176, points: 8}
  - {code: DEV-0178, points: 5}
---

## Goal

Add epics: keep them out of sprints and the Planning page's rows, show them and their tickets in an Epics card beside the sprints, create, archive and delete them there, show an epic's tickets and progress in its drawer, move an epic through the columns as its tickets move, and hide epic cards from the board's lanes; show a ticket's labels on its Planning row; and finish the small drawer, Planning, sprint and serve tickets moved from SPRINT-0004.

## Retro

Held 2026-11-21. The sprint's end moved from 2026-11-20 to 2026-11-22 because the user's day job left less time that week, and it closed on 2026-11-21, one day past its first end, with all 16 tickets and 89 points done and nothing carried over. The lessons are in `docs/wiki/work/retro-lessons.md`.

### The numbers

- 13 tickets and 38 points committed; 4 tickets (19 points) added and 1 (DEV-0132, 3 points) removed. Re-estimates on 10 tickets added 35 points, so the sprint grew by 51 points, 134% of its commitment.
- Done: 16 tickets, 89 points.
- The time log shows 25.20 active agent hours for 88 points, 0.29 hours per point. DEV-0060 has no rows, and DEV-0164 is logged but is in no sprint. Gaps of 45 minutes or less between stretches add about 9.3 hours of the user's reviews: about 34.5 joint hours, 0.39 hours per point (SPRINT-0004: 0.50).
- The final reviews found 2 Critical and 38 Important defects; 14 of 16 tickets had at least one that the suite and lint had passed.
- Rehearsals corrected guide steps on 8 of 13 tickets and found one build defect that the reviews and the suite had passed (DEV-0079).
