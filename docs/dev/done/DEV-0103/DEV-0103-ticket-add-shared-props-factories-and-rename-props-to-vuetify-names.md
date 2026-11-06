---
title: Add shared props factories and rename props to Vuetify names
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 5
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T13:58:17+08:00
links: {blocks: [DEV-0104, DEV-0106, DEV-0117]}
sprint: SPRINT-0002
resolved: 2026-11-05T01:17:59+08:00
rank: 106496
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Add `props/makeControlProps.js` and clear `local/props-shape`. `props/makeLayoutProps.js` and the `Flex` rename (`as` to `tag`) were done in DEV-0101, with `Flex` and `Grid` as its two consumers.
- Rename the `Button`, `Modal` and `TextField` props to Vuetify's names (for example `error` to `errorMessages`, `dialogClass` to `contentClass`, `iconOnly` to `icon`) and update every caller.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** The reports this ticket names are at zero, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks and behaves as before.

### Outcome

Merged in #28 on 2026-11-05: `makeControlProps`, `TextField` and `TextArea` on it, and the `Button` props. The user approved the button sizes with amendments (the app bar `x-small`, the board header `small`, a text field as tall as a default button). The `Modal` rename and its `jsdoc/require-jsdoc` suppressions moved to DEV-0119.
