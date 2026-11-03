---
title: Build the control atoms and rebuild the form controls
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web]
points: 8
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-03T22:29:20+08:00
links: {blocks: [DEV-0105, DEV-0106]}
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Add `ControlLabel`, `ControlField`, `ControlErrorMessages` and `ControlGroup`, with their composables.
- Rebuild `TextField`, `TextArea`, `SearchInput`, `RadioOption` and `RadioGroup` on the atoms, with slots, `useRadioGroup` and a shared selection base.
- Any visual change gets a mockup the user approves before it is built.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** The reports this ticket names are at zero, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks and behaves as before.
