---
title: Make the scrim behind the ticket drawer transparent
type: task
priority: Medium
reporter: lioneil
points: 1
sprint: SPRINT-0002
created: 2026-11-02T01:04:11+08:00
updated: 2026-11-02T01:44:06+08:00
resolved: 2026-11-02T01:44:06+08:00
rank: 94208
---

Make the scrim behind an open ticket drawer transparent: the board stays at full brightness while a ticket is open, and the scrim still catches the click that closes the drawer.

### Acceptance Criteria

1. [ ] `.dk-drawer-scrim` in `web/src/components/board/KanbanBoard.vue` has a transparent background at every width, in both themes; its fade in and fade out animations go with the color.
2. [ ] Clicking the board beside an open drawer still closes it, and the board stays inert while the drawer is open, as today.
3. [ ] The other scrims are unchanged: the phone sheets' scrim (`Scrim.vue`, for the sidebar and the sprint chip) and the modal backdrop (Gesso's `.backdrop`) keep `--scrim`.
4. [ ] The `--scrim` token is unchanged.

### Additional Information

- Requested on 2026-11-02. Decided with the user: the ticket drawer's scrim only.
- On a phone the drawer is a bottom sheet over this scrim (`ItemDetail.vue`), so the board behind the sheet is no longer dimmed there either; the sheet's shadow marks its edge.
