---
title: Add shared props factories and rename props to Vuetify names
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web]
points: 5
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-03T21:49:29+08:00
links: {blocks: [DEV-0104, DEV-0106]}
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Add `props/makeControlProps.js` and `props/makeLayoutProps.js`, and clear `local/props-shape`.
- Rename the `Button`, `Modal`, `Flex` and `TextField` props to Vuetify's names (for example `error` to `errorMessages`, `dialogClass` to `contentClass`, `iconOnly` to `icon`) and update every caller.
- Remove the files this ticket fixes from the lint baseline, so the rules guard them from then on.

**Done when:** The reports this ticket names are at zero, their files are out of the lint baseline, `npm run lint` and the web tests pass, and the board looks and behaves as before.
