---
title: Adopt Gesso's pressed state and contextual button variants
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 2
sprint: SPRINT-0001
created: 2026-10-31T09:20:12+08:00
updated: 2026-10-31T10:15:44+08:00
labels: [web]
resolved: 2026-10-31T10:15:44+08:00
rank: 121856
---

Gesso v13 gives every button a pressed state and adds the contextual variants, and v12 raised the contrast of `--text-dim`. The board follows Gesso as its style guide, and its `web/src/styles/imago-tokens.css` and `web/src/styles/imago-components.css` are verbatim copies of Gesso v11. Bring both up to v13 as Gesso writes them:

- the `--press`, `--hover-filter` and `--overlay-pill-press` tokens in the light theme and both dark blocks;
- `--text-dim` from `#6a6a6a` to `#646464` in the light theme and from `#908e89` to `#9a9893` in both dark blocks, so dim text clears 4.5:1 on the hover fill;
- the pressed layer on `.btn::before` with its exceptions for the pale-fill variants, the toggles and the overlay pill, and the `:active` fills for ghost, depressed, outline, danger, overlay and link;
- `danger-solid` hovering with `--hover-filter`, and the `secondary`, `success`, `warning` and `info` variants, quiet and `-solid`.

Gesso v12's project card and chat card rules are left out, since the board has neither. The files' header says they are Gesso v13 without those cards. `Button.vue` documents itself and each prop in JSDoc, listing the new variants. No board button changes variant in this ticket.

**Done when:** a pressed button on the board shows the inner shadow and tint while held, in both themes; the toggles and the danger button take the shadow without the tint; dim text uses the new values; the two files match Gesso v13's blocks apart from the header and the two card sections; and `npm --prefix web run lint`, `npm --prefix web test` and `npm --prefix web run build` pass.
