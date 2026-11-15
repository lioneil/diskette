# Retro lessons

What the sprint retros taught, grouped by the part of the work each lesson changes. Each lesson says what to do, then the sprint and tickets that showed it. The ones every agent brief needs are also in the "Lessons for agent briefs" list in `CLAUDE.md`, and the point scale and capacity are in `story-points.md`.

## Planning a sprint

- **Start with the goal's first item.** SPRINT-0004's goal opened with epics, and DEV-0114 and DEV-0145 to DEV-0149 (23 points) were never started while the week went to added and grown work. (SPRINT-0004)
- **When work joins a sprint, take the same points out.** Added tickets and re-estimates grew SPRINT-0004 by 27 points, 30% of its commitment, and nothing left the sprint, so its committed goal was the work that was dropped. Move the last tickets in the sprint's order back to the backlog, or agree with the user that the new work is a stretch. (SPRINT-0004)
- **Commit to the measured capacity.** A one-week sprint holds about 45 points; `story-points.md` shows the arithmetic. SPRINT-0004 committed 90 and finished 70 in seven days. (SPRINT-0004)

## Estimating

- **Re-point a UI ticket once its mockup and shape are approved.** The rounds before building are where its size shows: DEV-0063 went from 3 to 8, DEV-0130 from 5 to 8 and DEV-0141 from 3 to 5, and each was raised only at close. (SPRINT-0004)
- **Raise a ticket's points on the day work joins it or it reopens.** DEV-0071 gained two components, DEV-0072 two defects and DEV-0073 a second race, each at its first points, and DEV-0063 kept about 5 points of rework within its 8. `story-points.md` has the rule. (SPRINT-0004)
- **Audit a sweep or close-out ticket's code before pointing it.** "Follow icons.md" was a sweep of 73 call sites, and a "close out" ticket had none of its work done. (SPRINT-0003)

## Designing

- **Choose one design before building.** When a mockup round ends with two favourites, compare them in the mockup with real content until one wins. DEV-0063's round ended with two drawer layouts; DEV-0152 and DEV-0153 built both behind a Settings choice, merged on 2026-11-11, and PR #52 removed both the next day, with 480 lines deleted and no points or logged time for the removal. (SPRINT-0004)

## Briefs and premises

- **A UI brief lists the states to check in a real browser:** hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out, so CSS with no effect passes the unit suite. On seven SPRINT-0004 tickets the final review was the first to see such a defect: DEV-0061, DEV-0062, DEV-0064, DEV-0130, DEV-0152, DEV-0153 and DEV-0155. (SPRINT-0004)
- **Prove a claim about a library by running it** with the version the repo pins, before a spec or plan depends on it. DEV-0155's spec said a Mermaid diagram's own theme ignores the board's `themeVariables`; Mermaid 12.2.0 applies them. (SPRINT-0004)
- **A claim that the code already does something cites the file and function.** DEV-0117's spec said popovers already paused shortcuts, and they did not. (SPRINT-0003)
- **A brief lists every visible change the user approved,** and any other visible difference is a regression. This recurred in SPRINT-0004 on DEV-0064, DEV-0130, DEV-0152 and DEV-0153. (SPRINT-0003, SPRINT-0004)

## What to keep

- **One Opus whole-ticket review per ticket.** It found a defect the tests had passed on 13 of the 16 tickets it reviewed in SPRINT-0004, and on nearly every ticket in SPRINT-0003.
- **Plan a bug from its root cause first.** DEV-0075 and DEV-0077 took about 0.3 agent hours each, with one implementer, one review and one fix wave. (SPRINT-0004)
- **Reproduce a browser defect in a real browser.** DEV-0072's focus on a card in a collapsed lane passed in happy-dom and failed in headless Chrome. (SPRINT-0004)
