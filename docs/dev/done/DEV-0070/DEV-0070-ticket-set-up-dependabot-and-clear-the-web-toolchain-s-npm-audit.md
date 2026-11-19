---
title: Set up Dependabot and clear the web toolchain's npm audit findings
type: task
priority: High
reporter: lioneil
labels: [web, security, v1]
points: 2
created: 2026-11-02T13:18:11+08:00
updated: 2026-11-18T17:27:17+08:00
links: {relates: [DEV-0038]}
sprint: SPRINT-0004
rank: 17600
resolved: 2026-11-12T15:05:05+08:00
---

Set up Dependabot for the repository and clear the 9 vulnerabilities `npm audit` reports in `web/` (8 moderate, 1 high), so dependency fixes arrive as pull requests without anyone running the audit by hand. Requested by the user on 2026-11-02.

### Need / Pain / Gain

`npm audit` in `web/` on main (`bc014ef`, 2026-11-02) reports 9 vulnerabilities. Every one is a development dependency, so none of them is in the binary's embedded board, but they run on every contributor's machine and in CI:

- `happy-dom` 21.0.1 (high): "Incomplete fix for CVE-2026-33943: unsanitized import alias leads to host code execution". The fix is `happy-dom` 21.0.4, a patch release; npm calls it "outside the stated dependency range" only because `package.json` pins `21.0.1` exactly.
- `minimatch` below 11.0.1 (moderate): "potential denial of service via globparts amplification", reached through `@eslint/config-array`. The other 7 moderate entries (`eslint`, `@eslint/js`, `@eslint-community/eslint-utils`, `@eslint/config-array`, `eslint-config-prettier`, `eslint-plugin-vue`, `vue-eslint-parser`) are listed only because they depend on that `minimatch`.

`npm audit fix --force` is the wrong tool for the second group: it resolves the `minimatch` chain by installing `eslint` 4.0.0, `eslint-plugin-vue` 4.7.1, `eslint-config-prettier` 6.15.0 and `vue-eslint-parser` 2.0.3, years-old majors that cannot read the flat `eslint.config.js` this project uses, so `npm run lint` and the pre-push hook would break. Run it once to see its plan, then fix the two root causes directly.

The repository has no `.github/dependabot.yml`, so nothing proposes updates for the npm packages in `web/`, the Go modules in `go.mod` or the actions in `.github/workflows/ci.yml`.

### Business Value

Security fixes for the toolchain arrive as reviewable pull requests, and a contributor's `npm ci` stops installing a test DOM with a known code execution flaw.

### Acceptance Criteria

1. [ ] `.github/dependabot.yml` checks three ecosystems weekly: `npm` in `/web`, `gomod` in `/` and `github-actions` in `/`. npm updates are grouped so the ESLint packages arrive as one pull request, and the open pull request limit keeps the queue reviewable (5 per ecosystem). Every ecosystem has `cooldown: default-days: 7`, so Dependabot proposes a release only once it is 7 days old, which leaves time for a malicious or broken release to be found and pulled before it reaches a pull request (added 2026-11-12 at the user's request).
2. [ ] `happy-dom` is updated to 21.0.4 or later in `web/package.json` and `web/package-lock.json`.
3. [ ] `minimatch` resolves to 11.0.1 or later everywhere in the tree, through an `overrides` entry in `web/package.json` if `@eslint/config-array` has no release that requires it yet. The ticket's Additional Information names the release that lets the override go.
4. [ ] `npm audit` in `web/` reports 0 vulnerabilities.
5. [ ] `eslint`, `eslint-plugin-vue`, `eslint-config-prettier`, `vue-eslint-parser` and `@eslint/js` stay on their current majors, and `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` pass, with the build's `initial JavaScript` line within its 150 KB budget.
6. [ ] Dependabot's alerts and security updates are enabled in the repository's settings (Settings, Code security). GitHub's cooldown applies only to version updates, never to security updates, so a security update pull request can propose a release of any age; check its release date before merging. Turned on with `gh api -X PUT repos/lioneil/diskette/vulnerability-alerts` and `gh api -X PUT repos/lioneil/diskette/automated-security-fixes` on 2026-11-12, after the user chose security updates over a 7-day delay on every pull request.
7. [ ] The repository states the Node version the web toolchain needs: `.nvmrc` at the root reads `22`, `web/package.json` declares `engines.node` as `^22.22.2 || >=24.15.0` (the range `eslint-plugin-jsdoc` 65 requires), and CI's `actions/setup-node` reads `.nvmrc`. On a matching Node, `npm ci` in `web/` prints no `EBADENGINE` warning. Added on 2026-11-12 at the user's request, after `npm ci` warned on Node 22.19.0.

### Out of Scope

- Splitting the web build's large chunks: that is DEV-0038, which the Mermaid and TipTap updates Dependabot proposes will touch.
- Running CI on pull requests. `.github/workflows/ci.yml` runs only when started by hand, so Dependabot's pull requests are checked locally or by starting the workflow; changing its trigger is a separate decision.

### Additional Information

- Related: DEV-0038 (the web build's chunk sizes, which dependency updates change).
- Audit taken with `npm audit` and `npm audit --json` in `web/` on 2026-11-02.
- The `minimatch` override in `web/package.json` can go once `eslint`, `@eslint/config-array` and `@typescript-eslint/typescript-estree` all release a version that requires `minimatch` 11.0.1 or later; on 2026-11-12 their latest (10.14.0, 0.23.5 and 8.72.2) required `^10.2.6`, `^10.2.4` and `^10.2.2`. Dependabot does not update `overrides`, so the pin is kept by hand: on each ESLint group pull request, run `npm ls minimatch --all` in `web/` and check that every package that requires `minimatch` accepts the pinned version, and raise the pin when a `minimatch` 11.x security fix is released.
