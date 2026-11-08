# Story points

Tickets are estimated in points from the Fibonacci sequence: 1, 2, 3, 5, 8 or 13. The gaps widen as the numbers grow because a larger ticket is harder to estimate precisely, so 4, 6 or 7 points is never an estimate.

- **1 to 5:** estimate and build as it is.
- **8:** look for natural breaking points, such as a backend change and its UI, or a feature and its settings entry. Split the ticket into smaller tickets where one exists, or accept the 8 when the work does not divide cleanly.
- **13:** the ticket must be broken down into smaller tickets before anyone starts it. A 13 is too large for one ticket.

Points are set with `diskette new --points N` or `diskette edit`, and the sprint totals in `diskette sprint show` add them up.

## Hours per point

Points are a relative size: estimate a ticket against other tickets. Hours only plan a sprint's capacity.

| Points | With agents (agent work and the user's reviews) | Without agents |
|---|---|---|
| 1 | 15 min | 5 h |
| 2 | 30 min | 10 h |
| 3 | 45 min | 15 h |
| 5 | 1.25 h | 25 h |
| 8 | 2 h | 40 h, one week |
| 13 | split it | split it |

The without-agents column is the scale's original definition, 8 points to a 40-hour week. The with-agents column was measured in SPRINT-0003: 12.94 active agent hours for 91 logged points (0.14 hours per point, a floor, since the clock was stopped during some background agent work), plus about 11 hours of the user's reviews, estimated from the gaps of 45 minutes or less between logged stretches. That is about 0.26 hours per point, rounded to 0.25. Small tickets cost more per point, since setup, the testing guide and the pull request take the same time at any size: 2-point tickets ran at 0.21 agent hours per point against 0.13 for 8-point tickets.

## Sprint capacity

Sprints are one week, with about 90 points committed:

- 40 hours at 4 points an hour is 160 points.
- About 75% of a day goes to ticket work, which leaves 120.
- Work found during a sprint added 37% to SPRINT-0003's commitment, which leaves about 90.

Take 2 points off for each hour under 40 the user can give the week. The rate comes from one sprint of repetitive migration work; recheck it against SPRINT-0004.
