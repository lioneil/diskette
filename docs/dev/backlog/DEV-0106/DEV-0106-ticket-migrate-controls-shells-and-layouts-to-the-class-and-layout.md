---
title: Migrate controls, shells and layouts to the class and layout rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web]
points: 8
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-03T21:49:30+08:00
links: {blocks: [DEV-0107, DEV-0108, DEV-0109, DEV-0110, DEV-0113]}
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Class names take the component's name and spell out whole words; layout uses the primitives; styles are scoped.
- Move the vendored Imago rules from `src/styles/imago-components.css` into the controls that use them.
- Document props and emits with JSDoc.
- Remove the files this ticket fixes from the lint baseline, so the rules guard them from then on.

**Done when:** The reports this ticket names are at zero, their files are out of the lint baseline, `npm run lint` and the web tests pass, and the board looks and behaves as before.
