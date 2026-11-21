---
title: Add Card, CardHeader, CardBody and CardFooter
type: task
priority: Medium
reporter: lioneil
labels: [web, components]
points: 5
created: 2026-11-20T19:16:41+08:00
updated: 2026-11-21T09:42:47+08:00
sprint: SPRINT-0006
---

### Summary

Add the card family to `web/src/components/containers/`: `Card`, a `Sheet` with a border and the card radius, and `CardHeader`, `CardBody` and `CardFooter` for its parts, named and split as `Modal`, `ModalHeader`, `ModalBody` and `ModalFooter` are. Move every hand-built card onto them, with no visible change: `SettingsCard.vue`, `SprintGroup.vue` (its header is `PlanningGroupHeader.vue`), `BacklogGroup.vue`, `EpicsCard.vue` (its header row is `EpicsHeader.vue`), `KanbanColumn.vue` and the loading skeleton in `PlanningMainWindow.vue`.

### Impact

The structure guide (`docs/wiki/coding/vue/structure.md`, "A component's tier is read as material") names the cards as molecules shaped from `Sheet`, but no card component exists, so each card builds its own header and body with its own padding and classes. DEV-0178's `SearchHeader` goes into a card's header, and DEV-0175 puts it in the Epics card; a shared `CardHeader` gives every card the same header to put it in.

### Approach

Mirror the Modal family: `Card` takes `Sheet`'s surface props it needs (`tag`, `bgColor`, `border`, `rounded`), and `CardHeader` takes a `title` and a default slot, as `ModalHeader` does. Props come from the factories in `web/src/props/` where one declares them. Each moved card keeps its own look, checked by the user in the browser, since the change is meant to look the same.

### Done when

- [ ] `Card.vue`, `CardHeader.vue`, `CardBody.vue` and `CardFooter.vue` exist in `web/src/components/containers/`, each with JSDoc on its props, and unit tests in `web/tests/`.
- [ ] The six cards named in the summary are built from them, and a search of `web/src/components` finds no `Sheet` with `border` and `rounded="default"` outside `Card.vue`.
- [ ] `make web-lint` and `npm test` in `web/` pass.
- [ ] The user confirms in the browser that the Board lanes, the Planning page's sprint groups, backlog, Epics card and loading skeleton, and the Settings cards look as before, at 1440 px and 390 px in both themes.
