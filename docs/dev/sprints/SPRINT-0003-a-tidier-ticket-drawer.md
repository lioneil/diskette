---
name: Style guide migration
state: closed
start: 2026-11-15
end: 2026-11-28
committed:
  - {code: DEV-0104, points: 8}
  - {code: DEV-0105, points: 5}
  - {code: DEV-0106, points: 8}
  - {code: DEV-0107, points: 8}
  - {code: DEV-0108, points: 8}
  - {code: DEV-0109, points: 8}
  - {code: DEV-0110, points: 5}
  - {code: DEV-0111, points: 3}
  - {code: DEV-0113, points: 3}
  - {code: DEV-0117, points: 8}
  - {code: DEV-0118, points: 8}
added:
  - {code: DEV-0125, points: 2, at: "2026-11-06T01:28:52+08:00"}
  - {code: DEV-0128, points: 2, at: "2026-11-06T02:01:11+08:00"}
  - {code: DEV-0133, points: 3, at: "2026-11-06T08:18:05+08:00"}
  - {code: DEV-0134, points: 5, at: "2026-11-06T11:19:18+08:00"}
  - {code: DEV-0136, points: 5, at: "2026-11-06T18:55:45+08:00"}
  - {code: DEV-0137, points: 5, at: "2026-11-06T18:55:45+08:00"}
  - {code: DEV-0138, points: 1, at: "2026-11-06T22:11:39+08:00"}
closed: 2026-11-08T22:01:02+08:00
completed:
  - {code: DEV-0104, points: 8}
  - {code: DEV-0105, points: 5}
  - {code: DEV-0106, points: 5}
  - {code: DEV-0107, points: 8}
  - {code: DEV-0108, points: 8}
  - {code: DEV-0109, points: 8}
  - {code: DEV-0110, points: 5}
  - {code: DEV-0111, points: 8}
  - {code: DEV-0113, points: 3}
  - {code: DEV-0117, points: 8}
  - {code: DEV-0118, points: 8}
  - {code: DEV-0125, points: 2}
  - {code: DEV-0128, points: 2}
  - {code: DEV-0133, points: 5}
  - {code: DEV-0134, points: 5}
  - {code: DEV-0136, points: 5}
  - {code: DEV-0137, points: 5}
  - {code: DEV-0138, points: 1}
---

## Goal

Move the web frontend onto the Coding Style Guide: the control atoms, the Modal family, the shared molecule components and every folder's markup and classes.

## Retro

Held 2026-11-08. The sprint closed with every ticket done a week before its planned start, worked from 2026-11-05 to 2026-11-08: 18 tickets, 99 points, none moved to the next sprint.

### The numbers

- 72 points committed. 7 tickets (23 points) were added during the sprint. DEV-0111 was re-estimated from 3 to 8, DEV-0106 from 8 to 5 when DEV-0136 and DEV-0137 were split from it, and DEV-0133 from 3 to 5.
- The uncommitted time log, from DEV-0105 on, shows 12.94 active agent hours for 91 points: 0.14 hours per point against the scale's nominal 5. That is a floor. DEV-0104 was never logged, and on DEV-0106, DEV-0111, DEV-0125, DEV-0128 and DEV-0134 the clock was stopped while agents ran in the background.
- Counting every gap of 45 minutes or less between logged stretches as the user's review time adds about 11 hours: about 24 joint hours for 91 points, or 0.26 hours per point.
- Relative sizes held: 8-point tickets averaged 1.06 agent hours, 5-point tickets 0.71 and 2-point tickets 0.42.

### What went well

- Shapes and a before-and-after list approved before code: DEV-0107 and DEV-0108 ran their tasks without rework.
- An inventory subagent before design (DEV-0117) settled every value, so the mockup had no open questions about looks.
- One Opus whole-branch review per ticket found a real defect on nearly every ticket: sidebar links without an `href` (DEV-0109), a 12 px gap on every page (DEV-0137), a wide comment table widening the drawer (DEV-0118), the copy button's lost "copied" state (DEV-0136).
- Guide rehearsals corrected between 1 and 15 steps each and found two real bugs: an open popover that did not pause single-key shortcuts (DEV-0117), and Reload saving a half-edited title, also on `main` (DEV-0118).
- Bugs found during a ticket were fixed in it: the folded lanes (DEV-0110), the title Reload and the Markdown pane height (DEV-0118).
- The end state: no lint suppressions, every lint rule on every file, the global stylesheet down from 1303 lines to 42, and one `type` and `variant` vocabulary across the components, written into the coding guide.

### What went wrong

- The vendored global stylesheet caused most regressions. Its rules kept styling class names the new components reused: `.field-chip` (DEV-0107), specificity ties and deleted rules (DEV-0108), `.sheet` making every Sheet a column (DEV-0136), the Chip border (DEV-0117). DEV-0113 found 411 of its 540 classes unused, at the end of the sprint.
- A recorded lesson came back. DEV-0105's note said to check every caller when a shared default changes; DEV-0137 then added three `Flex` wrappers that took the 12 px default gap, the sprint's only "Ready to merge? No". The lessons in per-ticket notes never reached later briefs.
- Titles hid scope. DEV-0111's "follow icons.md" was a sweep of 73 icon call sites. DEV-0113's "close out" had none of its work done. DEV-0125 and DEV-0128, both 2 points, grew to about 5 each. DEV-0106 split into three tickets.
- Claims about current behaviour were taken on trust: DEV-0117's spec said popovers already paused shortcuts, and DEV-0108's first decision rested on a premise the code did not hold.
- Lint was treated as the target: a class and a suppression added only to pass a rule (DEV-0105), and the class ownership rule breaking 39 call sites when new components took vendored names (DEV-0117).
- The user caught what agents missed after hand-off: four corrections on DEV-0105, the Markdown pane height on DEV-0118, and a PR #42 checkbox claiming more browser checks than ran.
- Friction: the permission classifier refused a squash merge (DEV-0117) and a merged branch's deletion (DEV-0113); local `main` was ahead of `origin/main` at branch time (DEV-0105); a separate worktree missed DEV-0138's wording (DEV-0133); a screenshot agent left a server running on port 7711 (DEV-0118).

### What can be improved

- Recurring lessons go into `CLAUDE.md` under "Lessons for agent briefs", which every session and subagent reads, in place of per-ticket notes alone.
- A sweep or close-out ticket gets a short audit of the code it covers before it is pointed.
- A claim that the code "already does X" cites the file and function that does it.
- In a migration, finding and deleting dead global rules is the first ticket.
- Keep the time log running while agents work in the background, so SPRINT-0004 gives clean data.

### Decided

- With agents, one point is about 15 minutes of joint time; without agents it stays 5 hours. Sprints are one week with about 90 points committed. Both are recorded in `CLAUDE.md` and `docs/wiki/process/story-points.md`.
