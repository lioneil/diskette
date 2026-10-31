---
title: Adopt Gesso's pressed state and contextual button variants
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 2
sprint: SPRINT-0001
created: 2026-10-31T09:20:12+08:00
updated: 2026-10-31T09:20:30+08:00
labels: [web]
---

Gesso v13 (`468e88b` in codrasil/gesso) gives every button a pressed state and adds the contextual variants, and the board follows Gesso as its style guide. Port the change into `web/src/styles/imago-tokens.css` and `web/src/styles/imago-components.css` as Gesso writes it: the `--press`, `--hover-filter` and `--overlay-pill-press` tokens in the light theme and both dark blocks; the pressed layer on `.btn::before` with its exceptions for the pale-fill variants, the toggles and the overlay pill; the `:active` fills for ghost, depressed, outline, danger, overlay and link; `danger-solid` hovering with `--hover-filter`; and the `secondary`, `success`, `warning` and `info` variants, quiet and `-solid`. The two files stay at Gesso v11 elsewhere, so their header says which parts come from v13. `Button.vue`'s comment lists the new variants. No board button changes variant in this ticket.

**Done when:** a pressed button on the board shows the inner shadow and tint while held, in both themes; the toggles and the danger button take the shadow without the tint; the new variants render as Gesso's guide does; and `npm --prefix web run lint`, `npm --prefix web test` and `npm --prefix web run build` pass.
