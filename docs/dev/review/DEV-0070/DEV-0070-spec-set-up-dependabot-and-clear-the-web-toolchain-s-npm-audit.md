# Set up Dependabot and clear the web toolchain's npm audit findings

The Acceptance Criteria are in DEV-0070's ticket. This spec records the state found on 2026-11-12 and the Verification Plan.

## State on 2026-11-12

`npm audit` in `web/` on `ccef488` reports 8 vulnerabilities (7 moderate, 1 high), one fewer than the ticket's count from 2026-11-02, with the same two root causes:

- `happy-dom` 21.0.1 (high, GHSA-834v-8h66-3h79). 21.0.4 is the newest 21.x release and the fix.
- `minimatch` 10.2.6 (moderate, GHSA-g3hv-75wg-m249), fixed in 11.0.1; 11.0.8 is the latest. It is reached through `eslint` 10.14.0 (`minimatch ^10.2.6`), `@eslint/config-array` 0.23.5 (`^10.2.4`) and, new since the ticket, `eslint-plugin-jsdoc` 65.4.2 through `@typescript-eslint/typescript-estree` 8.72.1 (`^10.2.2`). The latest releases of all three (`eslint` 10.14.0, `@eslint/config-array` 0.23.5, `@typescript-eslint/typescript-estree` 8.72.2) still require `minimatch` 10, so an `overrides` entry is needed. `npm ls minimatch --all` shows no other `minimatch` in the tree, so a top-level override changes only these three paths.

`npm audit fix --force` now proposes `eslint` 9.39.5, a major downgrade, which criterion 5 rules out.

`minimatch` 11 requires Node `20 || >=22`; CI runs Node 22.

## Verification Plan

### VP-1: Dependabot configuration (covers AC 1)
- **Preconditions:** the branch is checked out.
- **Expectations:** `.github/dependabot.yml` is valid version 2 configuration with three weekly entries (`npm` in `/web`, `gomod` in `/`, `github-actions` in `/`), each with `open-pull-requests-limit: 5` and `cooldown: default-days: 7`, and an npm group that matches every ESLint package in `web/package.json`.
- **Verified when:** the file parses as YAML, its three `package-ecosystem`/`directory` pairs and limits read as listed, and the group's patterns match `eslint`, `@eslint/js`, `eslint-config-prettier`, `eslint-plugin-jsdoc`, `eslint-plugin-vue` and `vue-eslint-parser`.

### VP-2: Audit is clean (covers AC 2, 3, 4)
- **Preconditions:** `npm ci` in `web/` from the branch's lockfile.
- **Expectations:** `happy-dom` resolves to 21.0.4 and every `minimatch` to 11.0.1 or later.
- **Verified when:** `npm audit` in `web/` prints `found 0 vulnerabilities`, `npm ls happy-dom` shows 21.0.4 and `npm ls minimatch --all` shows only 11.x.

### VP-3: Toolchain still works on its current majors (covers AC 5)
- **Preconditions:** VP-2 holds.
- **Expectations:** `eslint` 10, `@eslint/js` 10, `eslint-config-prettier` 10, `eslint-plugin-vue` 10 and `vue-eslint-parser` 10 are unchanged in `web/package.json`.
- **Verified when:** `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` in `web/` all exit 0, and the build prints `initial JavaScript: N KB gzipped (budget 150 KB)` with N at most 150.

### VP-4: Repository security settings (covers AC 6)
- **Preconditions:** the repository owner is signed in to GitHub.
- **Expectations:** Dependabot alerts are on and Dependabot security updates are off, because the 7-day cooldown cannot delay security update pull requests.
- **Verified when:** `gh api repos/lioneil/diskette/vulnerability-alerts --include` returns `204`, `gh api repos/lioneil/diskette/automated-security-fixes` returns `"enabled":false`, and the ticket records the date and the decision.

### VP-5: Node version is stated (covers AC 7)
- **Preconditions:** a Node that satisfies `^22.22.2 || >=24.15.0`, installed from `.nvmrc` with `nvm install`.
- **Expectations:** `.nvmrc` reads `22`, `web/package.json` declares `engines.node` as `^22.22.2 || >=24.15.0`, and CI's `actions/setup-node` step reads `node-version-file: .nvmrc`.
- **Verified when:** the three files read as listed, and `npm ci` in `web/` on that Node prints no `EBADENGINE` line.
