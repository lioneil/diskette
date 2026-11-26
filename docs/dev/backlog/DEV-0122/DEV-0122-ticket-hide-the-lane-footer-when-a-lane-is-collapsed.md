---
title: Hide the lane footer when a lane is collapsed
type: bug
priority: Low
reporter: lioneil
labels: [web]
points: 1
created: 2026-11-05T10:15:28+08:00
updated: 2026-11-26T20:13:35+08:00
rank: 73728
sprint: SPRINT-0007
---

A collapsed lane still shows its `+ New ticket` button, which also stretches the lane past its 46 px width. Reported by the user with a screenshot on 2026-11-05.

### Steps to Reproduce

1. Run `diskette serve` in a project you can write to and open the board.
2. Click the collapse button in a lane's head.
3. Look at the bottom of the collapsed lane.

### Expected Result

A collapsed lane shows its head and nothing under it: no `+ New ticket` button and no `Show all` button, at the 46 px width of `.kcol.collapsed`. Expanding the lane brings both buttons back.

### Actual Result

The lane shows the status dot, the count, the expand button and `+ New ticket`, and the button's text makes the lane wider than 46 px.

### Environment

Diskette web board on main at `b0df26d`.

### Severity / Impact

Cosmetic, on every collapsed lane for a user with write access. A resolved lane with hidden tickets would show its `Show all` button the same way, read-only boards included, since the footer renders for either button. Workaround: none, short of expanding the lane.

### Additional Information

- Where: `web/src/components/board/KanbanColumn.vue:102`, the scoped `.dk-board-wrap .kcol-foot` rule, and `web/src/styles/imago-components.css:751`, the `.kcol.collapsed .kcol-foot` rule that hides the footer.
- Suspected cause: `25fa8a3` added `display: flex` to the scoped rule. Both selectors have the same specificity, so the scoped rule, which loads later, overrides `display: none`. Not yet confirmed in the browser's devtools.
- Expected fix: hide the footer for a collapsed lane again, for example with `.dk-board-wrap .kcol.collapsed .kcol-foot { display: none; }` in the component.
- Related: the `+` icon goes with the text, since the whole footer is hidden. To create a ticket in a collapsed lane, press `c` and pick the lane in the New ticket modal's lane menu.
