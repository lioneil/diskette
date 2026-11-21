# Story points

Tickets are estimated in points from the Fibonacci sequence: 1, 2, 3, 5, 8 or 13. The gaps widen as the numbers grow because a larger ticket is harder to estimate precisely, so 4, 6 or 7 points is never an estimate.

- **1 to 5:** estimate and build as it is.
- **8:** look for natural breaking points, such as a backend change and its UI, or a feature and its settings entry. Split the ticket into smaller tickets where one exists, or accept the 8 when the work does not divide cleanly.
- **13:** the ticket must be broken down into smaller tickets before anyone starts it. A 13 is too large for one ticket.

Points are set with `diskette new --points N` or `diskette edit`, and the sprint totals in `diskette sprint show` add them up.

## Reference tickets

Size a new ticket against these done tickets, whose points at close matched their estimate:

| Points | Ticket | The work |
|---|---|---|
| 1 | DEV-0076 | A bug with its cause known: picking an isolated column from the Planning page turned the isolation off. One composable's decision and one sidebar binding. |
| 2 | DEV-0144 | An active sprint's start made editable: one server rule, reached from the CLI, MCP, the API and the Edit sprint dialog's Start field, fully specified at filing. |
| 3 | DEV-0085 | A search field that narrows the Planning page's sprints and Backlog by code or title, as the board's search does. |
| 5 | DEV-0178 | The board's search as a button that turns the page header into a search field, type glyphs in the Type menu and an empty state for the filter menus, after a mockup round. |
| 8 | DEV-0176 | Tickets under several keys in one project: the keys in the config, codes minted under each, and the key choice in the CLI, MCP, the API and the New ticket modal. |

## Hours per point

Points are a relative size of a ticket's perceived implementation effort: estimate a ticket against other tickets. Time is one aspect of that effort, and the hours below only plan a sprint's capacity.

| Points | With agents (agent work and the user's reviews) | Without agents |
|---|---|---|
| 1 | 30 min | 1 to 2 h |
| 2 | 1 h | 2 to 4 h |
| 3 | 1.5 h | 3 to 6 h |
| 5 | 2.5 h | 5 to 10 h |
| 8 | 4 h | 8 to 16 h, one to two days |
| 13 | split it | split it |

The without-agents column is the user's own estimate, set on 2026-11-15: an 8 such as DEV-0063 takes one to two working days solo. It replaced the scale's original definition, 8 points to a 40-hour week, which was never measured. The with-agents column is measured from a time log of active agent hours per ticket, plus the user's review time, estimated from the gaps of 45 minutes or less between logged stretches:

| Sprint | Work | Agent hours | Review hours | Points logged | Hours per point | Measured |
|---|---|---|---|---|---|---|
| SPRINT-0003 | style guide migration | 12.94 | about 11 | 91 | 0.26 | 2026-11-08 |
| SPRINT-0004 | features and bugs | 21.77 | 7.92 | 59 | 0.50 | 2026-11-15 |
| SPRINT-0005 | features and bugs | 25.20 | about 9.3 | 88 | 0.39 | 2026-11-21 |

The scale uses SPRINT-0004's 0.50, since feature work is what sprints hold from now on; SPRINT-0005's 0.39 left it unchanged. Both figures are floors: the clock was stopped during some background agent work in SPRINT-0003, and in SPRINT-0004 five tickets (11 points) and one rework pull request were never logged. Small tickets vary most: SPRINT-0004's 2-point tickets ran from 0.19 to 2.40 agent hours each.

## Rework

A ticket's points are raised on the day work joins it or it reopens, to the size of the whole work, so the sprint shows the growth when it happens. When the rework would take the ticket past 8, the rework becomes its own ticket, by the split rules above.

DEV-0063 is the worked example. It was estimated at 3 and raised to 8 at close, then reopened twice on 2026-11-12 for about 5 points of rework that it kept within its 8. Under this rule it goes to 8 when its mockup shows the size, and the reopen, which would make it 13, is filed as its own 5-point ticket.

## Sprint capacity

Sprints are one week, with about 45 points committed:

- 40 hours at 2 points an hour is 80 points.
- About 75% of a day goes to ticket work, which leaves 60.
- Work found during a sprint added 37% to SPRINT-0003's commitment and 30% to SPRINT-0004's, about a third, which leaves about 45.

Take 1 point off for each hour under 40 the user can give the week. SPRINT-0004 committed 90 points and finished 70 in seven days, with 29.68 joint hours logged for 59 of them. SPRINT-0005, the first sprint planned against this figure, committed 38 points and finished 89, with about 34.5 joint hours for 88 of them; its end moved two days later because the user's day job left less time that week, and it closed one day past its first end.

diskette is a side project worked in the time a day job leaves, and that time changes from week to week. The capacity stays at about 45 points when a sprint finishes more, so a busy week still fits it.
