---
title: Override domutils to its patched release
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [dependencies]
points: 1
sprint: SPRINT-0011
created: 2026-12-24T11:29:10+08:00
updated: 2026-12-24T11:38:43+08:00
resolved: 2026-12-24T11:38:42+08:00
---

### Summary

Add an override to `web/package.json` that moves `domutils` from 3.2.2 to 4.1.2. Versions up to 4.0.2 have six published flaws, two of them high severity, where deeply nested or wide HTML causes excessive CPU use or overflows the call stack. `npm audit` counts each package that depends on it, so it reports 4 high severity vulnerabilities.

### Impact

`domutils` is a development-only dependency of the style linter, and `npm audit --omit=dev` finds 0 vulnerabilities, so the released board is not affected. Dependabot alerts 6, 9 and 10 stay open and `npm audit` fails until it moves. The latest `postcss-html` (2.0.1) requires `htmlparser2` 9, which requires `domutils` 3, so no ordinary update reaches the patched version:

```
stylelint-config-html 2.0.0
  postcss-html 2.0.1
    htmlparser2 9.1.0
      domutils 3.2.2
```

### Approach

Add the override and change only the entries of `web/package-lock.json` that `domutils` 4.1.2 needs:

```json
"overrides": {
  "domutils": "4.1.2"
}
```

`htmlparser2` stays at 9.1.0, because `postcss-html` has code written for that version. The override is an exact version, so it blocks later `domutils` updates. Remove it when `postcss-html` accepts an `htmlparser2` that requires `domutils` 4.1.0 or later.

### Done when

- [x] `npm ls domutils` in `web/` shows 4.1.2 only, and `npm audit` finds 0 vulnerabilities.
- [x] `npm --prefix web run lint` exits 0.
- [x] `stylelint` still reports a forbidden color in a `.vue` file's inline style and in its `<style>` block.
- [x] Dependabot alerts 6, 9 and 10 close after the merge.
