# Retro lessons

What the sprint retros taught, grouped by the part of the work each lesson changes. Each lesson says what to do, then the sprint and tickets that showed it. The ones every agent brief needs are also in the "Lessons for agent briefs" list in `CLAUDE.md`, and the point scale and capacity are in `story-points.md`.

## Planning a sprint

- **Start with the goal's first item.** SPRINT-0004's goal opened with epics, and DEV-0114 and DEV-0145 to DEV-0149 (23 points) were never started while the week went to added and grown work. (SPRINT-0004)
- **When work joins a sprint, take the same points out.** Added tickets and re-estimates grew SPRINT-0004 by 27 points, 30% of its commitment, and nothing left the sprint, so its committed goal was the work that was dropped. Move the last tickets in the sprint's order back to the backlog, or agree with the user that the new work is a stretch. (SPRINT-0004)
- **Commit to the measured capacity.** A one-week sprint holds about 45 points; `story-points.md` shows the arithmetic. SPRINT-0004 committed 90 and finished 70 in seven days. (SPRINT-0004)

## Estimating

- **Re-point a UI ticket once its mockup and shape are approved.** The rounds before building are where its size shows: DEV-0063 went from 3 to 8, DEV-0130 from 5 to 8 and DEV-0141 from 3 to 5, and each was raised only at close. (SPRINT-0004)
- **Raise a ticket's points on the day work joins it or it reopens.** DEV-0071 gained two components, DEV-0072 two defects and DEV-0073 a second race, each at its first points, and DEV-0063 kept about 5 points of rework within its 8. `story-points.md` has the rule. In SPRINT-0005 re-estimates on 10 tickets gave 35 of the sprint's 51 points of growth, and DEV-0114 went from 5 to 13 after it started when the collapsing sections and the epic header joined it; past 8, that work is its own ticket. (SPRINT-0004, SPRINT-0005)
- **Audit a sweep or close-out ticket's code before pointing it.** "Follow icons.md" was a sweep of 73 call sites, and a "close out" ticket had none of its work done. (SPRINT-0003)

## Designing

- **Choose one design before building.** When a mockup round ends with two favourites, compare them in the mockup with real content until one wins. DEV-0063's round ended with two drawer layouts; DEV-0152 and DEV-0153 built both behind a Settings choice, merged on 2026-11-11, and PR #52 removed both the next day, with 480 lines deleted and no points or logged time for the removal. (SPRINT-0004)

- **File the ticket an Out of Scope line defers to, on the day the line is written.** DEV-0185's Out of Scope left hiding the sprint UI to "a later ticket" that was never filed, so its Settings switch reached review with no visible effect, and the user found the gap there; the hiding joined the ticket and took it from 5 to 8 points. Read each Out of Scope line against the ticket's Goal: work the Goal still needs belongs in the ticket. (SPRINT-0006)

## Briefs and premises

- **A UI brief lists the states to check in a real browser:** hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out, so CSS with no effect passes the unit suite. On seven SPRINT-0004 tickets the final review was the first to see such a defect: DEV-0061, DEV-0062, DEV-0064, DEV-0130, DEV-0152, DEV-0153 and DEV-0155. (SPRINT-0004)
- **Prove a claim about a library by running it** with the version the repo pins, before a spec or plan depends on it. DEV-0155's spec said a Mermaid diagram's own theme ignores the board's `themeVariables`; Mermaid 12.2.0 applies them. (SPRINT-0004)
- **A claim that the code already does something cites the file and function.** DEV-0117's spec said popovers already paused shortcuts, and they did not. (SPRINT-0003)
- **A brief lists every visible change the user approved,** and any other visible difference is a regression. This recurred in SPRINT-0004 on DEV-0064, DEV-0130, DEV-0152 and DEV-0153. (SPRINT-0003, SPRINT-0004)
- **A brief that adds a shortcut, an overlay or a focus move lists the overlay cases to try:** the key pressed while a sheet, a modal or the drawer is already open, where focus goes when the overlay closes, and Tab out of its last control. happy-dom shows none of them. SPRINT-0005's reviews found six such defects on four tickets: "/" opened a search behind the open Epics sheet (DEV-0146, DEV-0175), Shift+N opened a modal over the sheet and the sheet's focus trap took Tab from it (DEV-0146), closing the sheet lost focus (DEV-0175), Tab out through the clear button left an empty search open (DEV-0178), and focus moved only after the server answered a menu move (DEV-0037). (SPRINT-0005)
- **A premise that a value cannot occur names what refuses it in the files.** The commands refuse values a hand edit can still write, and `diskette check` accepts them. DEV-0079's plan said a sprint with both dates is never inverted because `CreateSprint` and `EditSprint` refuse it; a sprint file edited by hand ended before it started, the board previewed "-4 days", and the server refused the start. (SPRINT-0005)

## Tests

- **Show every new test fails without the code it covers, branches included.** Break the line, run the test, watch it fail, and restore the line: a guard, a `catch`, a boundary and a wiring binding each get that run, and the report records it. On 10 of 16 SPRINT-0005 tickets the final review found a test that passed with its code broken, or a branch with no test: a mocked router that never navigated (DEV-0076), a `>` to `>=` boundary (DEV-0144), two port tests (DEV-0126), a failed-fetch `catch` (DEV-0079), and wiring tests on DEV-0037, DEV-0060, DEV-0160, DEV-0175, DEV-0176 and DEV-0178. (SPRINT-0005)

## Testing guides

- **Write a guide's expected text from the running build.** Rehearsals corrected guides on 8 of 13 tickets, most of them for text the guide predicted: 6 of DEV-0126's 7 steps had the wrong ports and error lines, 4 of DEV-0160's steps were wrong, and DEV-0079's step 8 quoted a "13d" the icon-only chip never draws. Drive the build once while writing the guide, and copy what it shows. (SPRINT-0005)
- **A rehearsal checks a hover the way a pointer does:** move a real mouse event onto the element and check that the element under the pointer (`document.elementFromPoint`) is the one with the `title`. DEV-0079's first rehearsal read the `title` attribute and passed a tooltip that never showed, because `Button` gave every `aria-disabled` button `pointer-events: none`; the second rehearsal found it after two reviews and the suite had passed it. (SPRINT-0005)
- **Mark a drag step as needing the user, and give it a keyboard path where the board has one.** The rehearsals drove no SortableJS or HTML5 drag: DEV-0145's step 7 and DEV-0148's steps 2, 4, 6 and 12 became the user's steps. (SPRINT-0005)
- **Hand over a guide with its setup done, on the repo's own binary.** Rebuild `./diskette` with `make build` after the last code commit, seed the demo project, leave `diskette serve` running on the port the guide names, and have the rehearsal drive that binary. DEV-0088's first guide asked the user to build and seed, packed several actions into each step, and its last change was verified on a private build in the scratchpad, so the user's Shift click "did not work" on a binary that predated it. Each step is one action and one expected result. (SPRINT-0008)

## What to keep

- **One Opus whole-ticket review per ticket.** It found a defect the tests had passed on 14 of 16 tickets in SPRINT-0005, 13 of 16 in SPRINT-0004, and nearly every ticket in SPRINT-0003.
- **Plan a bug from its root cause first.** DEV-0075 and DEV-0077 took about 0.3 agent hours each, with one implementer, one review and one fix wave. (SPRINT-0004)
- **Reproduce a browser defect in a real browser.** DEV-0072's focus on a card in a collapsed lane passed in happy-dom and failed in headless Chrome. (SPRINT-0004)
- **Specify a ticket in full before it starts.** DEV-0176 (8 points in 0.95 agent hours, its server work in four dispatches of 1 to 2 minutes) and DEV-0144 (2 points in 0.40 hours) had complete specs and independent tasks at filing. (SPRINT-0005)
