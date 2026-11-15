---
name: Epics, Planning filters and the last of the migration
state: closed
start: 2026-11-09
end: 2026-11-15
committed:
  - {code: DEV-0060, points: 2}
  - {code: DEV-0061, points: 5}
  - {code: DEV-0062, points: 2}
  - {code: DEV-0063, points: 3}
  - {code: DEV-0064, points: 2}
  - {code: DEV-0070, points: 3}
  - {code: DEV-0071, points: 3}
  - {code: DEV-0072, points: 2}
  - {code: DEV-0073, points: 2}
  - {code: DEV-0075, points: 2}
  - {code: DEV-0076, points: 1}
  - {code: DEV-0077, points: 2}
  - {code: DEV-0079, points: 3}
  - {code: DEV-0088, points: 5}
  - {code: DEV-0089, points: 3}
  - {code: DEV-0090, points: 3}
  - {code: DEV-0114, points: 5}
  - {code: DEV-0126, points: 2}
  - {code: DEV-0130, points: 5}
  - {code: DEV-0131, points: 1}
  - {code: DEV-0132, points: 3}
  - {code: DEV-0141, points: 3}
  - {code: DEV-0142, points: 8}
  - {code: DEV-0144, points: 2}
  - {code: DEV-0145, points: 3}
  - {code: DEV-0146, points: 5}
  - {code: DEV-0147, points: 3}
  - {code: DEV-0148, points: 5}
  - {code: DEV-0149, points: 2}
added:
  - {code: DEV-0151, points: 3, at: "2026-11-10T09:25:09+08:00"}
  - {code: DEV-0152, points: 5, at: "2026-11-11T11:50:30+08:00"}
  - {code: DEV-0153, points: 5, at: "2026-11-11T11:50:30+08:00"}
  - {code: DEV-0038, at: "2026-11-12T15:05:05+08:00"}
  - {code: DEV-0155, points: 3, at: "2026-11-12T15:54:45+08:00"}
closed: 2026-11-15T16:29:21+08:00
completed:
  - {code: DEV-0038, points: 2}
  - {code: DEV-0061, points: 5}
  - {code: DEV-0062, points: 2}
  - {code: DEV-0063, points: 8}
  - {code: DEV-0064, points: 2}
  - {code: DEV-0070, points: 2}
  - {code: DEV-0071, points: 3}
  - {code: DEV-0072, points: 2}
  - {code: DEV-0073, points: 2}
  - {code: DEV-0075, points: 2}
  - {code: DEV-0077, points: 2}
  - {code: DEV-0130, points: 8}
  - {code: DEV-0131, points: 1}
  - {code: DEV-0141, points: 5}
  - {code: DEV-0142, points: 8}
  - {code: DEV-0151, points: 3}
  - {code: DEV-0152, points: 5}
  - {code: DEV-0153, points: 5}
  - {code: DEV-0155, points: 3}
moved:
  - {code: DEV-0060, points: 2, to: SPRINT-0005}
  - {code: DEV-0076, points: 1, to: SPRINT-0005}
  - {code: DEV-0079, points: 3, to: SPRINT-0005}
  - {code: DEV-0088, points: 5, to: SPRINT-0005}
  - {code: DEV-0089, points: 3, to: SPRINT-0005}
  - {code: DEV-0090, points: 3, to: SPRINT-0005}
  - {code: DEV-0114, points: 5, to: SPRINT-0005}
  - {code: DEV-0126, points: 2, to: SPRINT-0005}
  - {code: DEV-0132, points: 3, to: SPRINT-0005}
  - {code: DEV-0144, points: 2, to: SPRINT-0005}
  - {code: DEV-0145, points: 3, to: SPRINT-0005}
  - {code: DEV-0146, points: 5, to: SPRINT-0005}
  - {code: DEV-0147, points: 3, to: SPRINT-0005}
  - {code: DEV-0148, points: 5, to: SPRINT-0005}
  - {code: DEV-0149, points: 2, to: SPRINT-0005}
---

## Goal

Finish the style guide migration; add epics: an Epics card beside the Planning page's sprints, an epic's tickets in its drawer, epic columns that follow their tickets, and epics kept out of sprints and the board's lanes; filter, sort, page and multi-select the Planning page's rows and close its open review findings; and give the ticket drawer a predictable header and fields.

## Retro

Held 2026-11-15. The sprint closed on its last day with 19 tickets and 70 of 117 points done. The 15 open tickets (47 points) moved to SPRINT-0005, and none of them had been started, the epics among them. A one-week sprint has a limit, and this one found it. The lessons are in `docs/wiki/work/retro-lessons.md`.

### The numbers

- 29 tickets and 90 points committed. 5 tickets were added (18 points at close), and re-estimates added 9 more: DEV-0063 from 3 to 8, DEV-0130 from 5 to 8, DEV-0141 from 3 to 5, and DEV-0070 from 3 to 2. The sprint grew by 27 points, 30% of its commitment.
- Done: 14 committed tickets (52 points) and the 5 added ones (18 points). DEV-0156 (3 points, the Dependabot merge workflow) was done outside the sprint.
- The time log shows 21.77 active agent hours for the 59 points it covers, 0.37 hours per point. Gaps of 45 minutes or less between stretches add 7.92 hours of the user's reviews: 29.68 joint hours, 0.50 hours per point. SPRINT-0003 measured 0.26 the same way.
- That rate is a floor. DEV-0038, DEV-0070, DEV-0071, DEV-0131 and DEV-0155 (11 points) have no rows, and neither has the rework in PR #52.
- Agent hours per point by size: 0.38 for 2-point tickets, 0.53 for 5 and 0.48 for 8. The 2-point tickets ranged from 0.19 hours (DEV-0064) to 2.40 (DEV-0073).
- Logged hours by day, 11-09 to 11-15: 0.71, 4.23, 4.63, 1.35, 2.94, 7.90 and 0.02.

### What went well

- The Opus whole-ticket review found a defect that tests and lint had passed on 13 of the 16 reviewed tickets: the writer's breadcrumb chips with no styles (DEV-0061), a ghost row after every drag (DEV-0130), italics the editor wrote and could not read back (DEV-0141), pie labels under 4.5:1 contrast (DEV-0155), and an older failed load clearing a newer one's spinner (DEV-0073).
- Small bugs planned from their root cause were cheap: DEV-0075 and DEV-0077 took about 0.3 hours each, with one implementer, one review, one fix wave and a rehearsal.
- Browser defects were reproduced in a real browser: DEV-0072's focus on a card in a collapsed lane passed in happy-dom and failed in headless Chrome.
- Review fixes began with a failing test (DEV-0130, DEV-0141), and DEV-0130 recorded six spec amendments with their reasons.
- Rehearsals corrected guide steps on DEV-0062, DEV-0071, DEV-0073 and DEV-0075.
- Dependabot bumps now merge themselves once CI passes (DEV-0156): 10 of 15 merged with no hand work, and the TypeScript 7 major (PR #73) was held with its reason written on the pull request.

### What went wrong

- Built work was reversed a day later. DEV-0152 (the description wrapped round the fields) and DEV-0153 (a Settings choice between drawer layouts) merged on 2026-11-11. PR #52 removed both on 2026-11-12, with DEV-0062's status in the header: 382 lines added, 480 removed. DEV-0063's mockup round had ended with two favoured layouts, and both were built behind a setting before one was chosen. The 10 points count as done; the removal is in no ticket's points and no time-log row.
- Features with mockup and shape rounds outgrew their points, and the points were raised only at close: DEV-0063 from 3 to 8, DEV-0130 from 5 to 8 (7.37 hours, 0.92 per point), DEV-0141 from 3 to 5.
- Work joined tickets with no re-estimate: two more components in DEV-0071, two more defects in DEV-0072 (its code and tests doubled), a second race in DEV-0073 (2.40 hours on a 2-point ticket), an items props refactor across six callers in DEV-0130, and two reopens of DEV-0063 (about 5 points it kept within its 8).
- On seven tickets the final review was the first to see a visual defect the unit suites passed: styles that never applied (DEV-0061), a phone-width rule with no effect (DEV-0062), a padding change missing from the approved list (DEV-0064), hover strips and a focus ring across the card (DEV-0152), hover fills lost in the dark theme (DEV-0153), the header at phone width (DEV-0130), and diagram contrast and theme overrides (DEV-0155). The lesson "a brief lists every visible change the user approved" recurred.
- Specs and plans held wrong premises: DEV-0155's spec said a diagram's own theme ignores the board's `themeVariables`, which Mermaid 12.2.0 applies; DEV-0130's shapes prescribed a two-child `template v-for` whose Fragments broke the drop; DEV-0073's plan said `fetchSprints` would stay unchanged, and the fix had to change it.
- The goal's first part, epics (DEV-0114 and DEV-0145 to DEV-0149, 23 points), was never started. Added and grown work took the time, and no ticket left the sprint when work joined it.

### Friction

- PR #73 (TypeScript 7.0.2) cannot merge: `vue-tsc` 3.3.14 crashes under it, and the CI run started by hand on 2026-11-15 failed.
- DEV-0141's pull request was squash-merged on GitHub while the ticket stayed in `review`.
- DEV-0152 and DEV-0153 were stacked on DEV-0063's branch and rebased after each squash merge.
- `time_log.py stop` takes no ticket code. Given one, it exited, and DEV-0073's clock ran through a wait on the user.
- The Chrome extension disconnected during DEV-0073's rehearsal.

### Decided

- **Hours per point:** with agents, one point is about 30 minutes of joint time, from SPRINT-0004's 0.50 on feature work. Without agents it stays 5 hours. Recorded in `CLAUDE.md` and `docs/wiki/work/story-points.md` (DEV-0154).
- **Capacity:** a one-week sprint commits about 45 points, and 1 point comes off for each hour under 40 the user can give the week.
- **Rework:** a ticket's points are raised on the day work joins it or it reopens. Rework that would take a ticket past 8 becomes its own ticket.
- **SPRINT-0005** runs 2026-11-16 to 2026-11-20 as "Epics", 38 points: the epic tickets, DEV-0160 and the small tickets moved from this sprint. DEV-0055, DEV-0056, DEV-0081, DEV-0082, DEV-0086, DEV-0088, DEV-0089 and DEV-0090 went back to the backlog.
- **Time log:** it continues through SPRINT-0005, with every ticket and its rework logged.
- The two lessons about briefs, the browser states to check and proving a library claim, join the "Lessons for agent briefs" in `CLAUDE.md`.
