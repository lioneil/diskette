---
title: Bump Prettier to 3.10.1
type: task
priority: Low
reporter: lioneil
labels: [dependencies]
points: 1
created: 2026-12-06T04:27:48+09:00
updated: 2026-12-06T05:37:52+09:00
resolved: 2026-12-06T05:37:52+09:00
rank: 199680
---

### Summary

Bump `prettier` in `web/` from 3.9.10 to 3.10.1 and reformat the three files it formats differently: `src/components/containers/DropMenuRow.vue`, `src/components/planning/PlanningSortedNote.vue` and `src/components/ticket/ConflictNotice.vue`. The new formatting keeps a closing `>` on the line of its tag and adds no whitespace between elements, so nothing renders differently.

### Impact

Dependabot's pull request #111 makes the same bump and fails `prettier --check` in CI on those three files, so it cannot merge itself. Once this change is on `main`, Dependabot closes #111.

### Approach

Bump the pin in `web/package.json`, refresh `web/package-lock.json` with `npm install`, run `npx prettier --write` on the three files, then run the web lint and tests. The `minimatch` alert is left out: a Dependabot security update for it was retried and may arrive on its own.

### Done when

- [ ] `web/package.json` pins `prettier` at 3.10.1 and `npm ci` installs it.
- [ ] `npm --prefix web run lint` exits 0.
- [ ] `npm --prefix web test` passes, apart from the flaky tests that also fail on `main`.
- [ ] Dependabot closes #111 after the merge.
