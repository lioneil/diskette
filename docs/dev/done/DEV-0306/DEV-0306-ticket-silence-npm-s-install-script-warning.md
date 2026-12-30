---
title: Silence npm's install script warning
type: bug
priority: Low
assignee: lioneil
reporter: lioneil
labels: [web]
points: 1
sprint: SPRINT-0013
created: 2026-12-30T10:19:19+08:00
updated: 2026-12-30T10:23:03+08:00
resolved: 2026-12-30T10:23:03+08:00
---

### Description

`make install` and `make build` end their npm step with a warning about `fsevents`, a macOS file watcher that Vite brings in. npm 11.21 and later 11 releases warn about each package marked as having an install script until `allowScripts` in `package.json` allows or denies it, and `web/package.json` has no `allowScripts`.

`fsevents` 2.3.3 needs no install script: the package has a prebuilt `fsevents.node`, and its `package.json` lists no script. Only the `hasInstallScript` mark on it in `web/package-lock.json` causes the warning.

### Steps to reproduce

1. On macOS, use Node 26 with npm 11.21.3.
2. In the repository, run:

   ```
   make build
   ```

### Current result

```
npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn install-scripts   fsevents@2.3.3 (install: (install scripts present))
npm warn install-scripts
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
```

### Expected result

The npm step prints no install script warning, and `fsevents` still loads. A new dependency with an install script still brings the warning, so it is reviewed before it is allowed.

### Additional information

- Source: the user's request in the session of 2026-12-30.
- Environment: macOS, npm 11.21.3. npm 10 does not have the check.
- Severity: Low. The build works.
- Fix direction: deny `fsevents` by name in `allowScripts` of `web/package.json`. A denial by name still applies after a version update.
