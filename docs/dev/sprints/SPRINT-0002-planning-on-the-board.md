---
name: Sprint planning and the style guide groundwork
state: closed
start: 2026-11-01
end: 2026-11-14
committed:
  - {code: DEV-0026, points: 8}
  - {code: DEV-0051, points: 5}
  - {code: DEV-0052, points: 5}
  - {code: DEV-0053, points: 8}
  - {code: DEV-0054, points: 5}
  - {code: DEV-0057, points: 3}
added:
  - {code: DEV-0058, points: 3, at: "2026-11-01T23:49:06+08:00"}
  - {code: DEV-0059, points: 2, at: "2026-11-01T23:49:06+08:00"}
  - {code: DEV-0065, points: 2, at: "2026-11-02T01:02:53+08:00"}
  - {code: DEV-0066, points: 1, at: "2026-11-02T01:04:11+08:00"}
  - {code: DEV-0083, points: 5, at: "2026-11-02T18:46:00+08:00"}
  - {code: DEV-0055, points: 5, at: "2026-11-02T21:59:14+08:00"}
  - {code: DEV-0056, points: 3, at: "2026-11-02T21:59:14+08:00"}
  - {code: DEV-0085, points: 3, at: "2026-11-02T21:59:14+08:00"}
  - {code: DEV-0087, points: 2, at: "2026-11-02T21:59:14+08:00"}
  - {code: DEV-0094, at: "2026-11-03T21:45:18+08:00"}
  - {code: DEV-0095, points: 5, at: "2026-11-03T21:49:39+08:00"}
  - {code: DEV-0096, points: 3, at: "2026-11-03T21:49:39+08:00"}
  - {code: DEV-0097, points: 5, at: "2026-11-03T21:49:39+08:00"}
  - {code: DEV-0112, points: 2, at: "2026-11-03T21:49:39+08:00"}
  - {code: DEV-0098, points: 8, at: "2026-11-04T10:39:20+08:00"}
  - {code: DEV-0099, points: 5, at: "2026-11-04T12:53:31+08:00"}
  - {code: DEV-0101, points: 5, at: "2026-11-04T13:41:53+08:00"}
  - {code: DEV-0100, points: 3, at: "2026-11-04T16:13:38+08:00"}
  - {code: DEV-0102, points: 3, at: "2026-11-04T16:13:38+08:00"}
  - {code: DEV-0103, points: 5, at: "2026-11-04T16:13:38+08:00"}
  - {code: DEV-0119, points: 2, at: "2026-11-05T01:17:48+08:00"}
removed:
  - {code: DEV-0094, at: "2026-11-03T21:48:49+08:00"}
  - {code: DEV-0026, points: 8, at: "2026-11-04T16:13:38+08:00"}
  - {code: DEV-0054, points: 5, at: "2026-11-04T16:13:38+08:00"}
  - {code: DEV-0055, points: 5, at: "2026-11-04T16:13:38+08:00"}
  - {code: DEV-0056, points: 3, at: "2026-11-04T16:13:38+08:00"}
closed: 2026-11-05T02:17:45+08:00
completed:
  - {code: DEV-0051, points: 5}
  - {code: DEV-0052, points: 8}
  - {code: DEV-0053, points: 8}
  - {code: DEV-0057, points: 3}
  - {code: DEV-0058, points: 5}
  - {code: DEV-0059, points: 2}
  - {code: DEV-0065, points: 2}
  - {code: DEV-0066, points: 1}
  - {code: DEV-0083, points: 3}
  - {code: DEV-0085, points: 3}
  - {code: DEV-0087, points: 2}
  - {code: DEV-0095, points: 5}
  - {code: DEV-0096, points: 3}
  - {code: DEV-0097, points: 5}
  - {code: DEV-0098, points: 8}
  - {code: DEV-0099, points: 5}
  - {code: DEV-0100, points: 3}
  - {code: DEV-0101, points: 5}
  - {code: DEV-0102, points: 3}
  - {code: DEV-0103, points: 5}
  - {code: DEV-0112, points: 2}
  - {code: DEV-0119, points: 2}
---

## Goal

Plan and track sprints from the board, then start moving the web frontend onto the Coding Style Guide.

## Retro

Held 2026-11-05, when the sprint closed nine days early with every ticket done: 22 tickets, 88 points, 13 pull requests (#17 to #29).

### What went well

- The goal was met in full. Sprints are planned, started and completed from the board and through the API and MCP (#17, #18), tickets move between sprints and the backlog (#19), rows order freely (#20), and the Planning page has a search filter and a row menu (#21).
- The style guide groundwork is in: the guide's lint tooling and local rules, the type check (#24), the layout primitives (#25), composable cleanup (#26), a domain-free app bar (#27), and Vuetify prop names with the first props factory (#28, #29). `web/eslint-suppressions.json` now guards each file as it is cleared.
- Before-and-after browser captures paid off. They settled the button and field sizes on DEV-0103 by eye, and proved DEV-0119 changed nothing on screen (pixel-identical apart from timestamps).
- One final whole-branch review on Opus found real defects at low cost: DEV-0119's unitless `maxWidth` would have stretched a dialog to the full width.
- The user's corrections were recorded as standing rules the same day (Vuetify prop names, the molecule test, controls own their parts, fix within the ticket, lean tests for the migration), so the same correction was not needed twice.

### What went wrong

- The commitment said little about the work. The sprint started with 6 tickets and 34 points, then added 21 tickets (72 points) and removed 5 (21 points). Two of the six committed tickets, DEV-0026 and DEV-0054, left the sprint unfinished, and the style guide epic arrived mid-sprint.
- Process overhead cost a lot early on. On DEV-0052 a planning subagent wrote a 4,553-line plan full of code, ran it, and reverted it to commit only the documents. Per-task reviewers repeated work the final review does anyway.
- A worktree for DEV-0099 lost its gitignored progress note when it was removed.
- DEV-0103 merged with its `Modal` half still unbuilt, so it closed early and the rest moved to a new ticket, DEV-0119.
- File and line references in the Sprint 3 tickets went stale after each refactor merged, and eight tickets needed a refresh pass.
- The linters and reviewers missed a design rule on DEV-0057 (a radio hint built by its consumer), and the `local/no-global-component-class` suppressions in 9 files belong to no ticket.
- Sprint file names keep the slug of their first name: `SPRINT-0003-a-tidier-ticket-drawer.md` holds "Style guide migration", and both Sprint 4 and Sprint 5 files are named `planning-page-polish`.
- Sprint 1 closed with an empty retro.

### What can be improved

- Start Sprint 3 with its tickets committed, and give each mid-sprint addition a reason in the ticket, so the committed figure measures the plan.
- Plans carry decisions and tests, with code only where the code is the decision; one final review per branch; no worktrees. These are now standing rules.
- Before opening a pull request, check the branch against the ticket's Done when, and split the ticket before the merge if part of it will wait.
- Cite a symbol or selector next to each line number in a ticket, so a stale reference is quick to find again.
- Name the owning ticket for every suppressed rule, starting with `local/no-global-component-class`.
- Keep blocker links to real code dependencies: DEV-0104 blocking DEV-0105 is an ordering choice, so the link should go if DEV-0105 goes first.
- Hold the retro when the sprint closes, in a file of its own, and keep sprint file names in step with the sprint's name (filed as a ticket).
