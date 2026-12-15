# Run CI on three OSes and go public

**Goal:** Clear the history and the dependencies for a public repository, make it public, then run CI on Linux, macOS and Windows for every pull request, require those checks on `main`, and show the CI status in the README.

**Architecture:** Two phases split by the visibility flip, which the user does. Phase 1, on the private repository, scans the history for secrets and records every third-party license in a wiki page; nothing in it changes code. Phase 2, on the public repository where Actions minutes are free, splits `ci.yml` into a `web` job and a three-system `test` matrix, moves the Dependabot merge onto the required checks, adds the CI badge, fixes whatever macOS and Windows expose, and applies the ruleset once the four checks pass.

**Tech stack:** GitHub Actions (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/setup-go@v7`, `actions/upload-artifact`, `actions/download-artifact`), `actionlint` (in `~/go/bin`), gitleaks v8 installed into the scratchpad, `gh` as the account `lioneil`, Go 1.26, Node 22.

## Global constraints

- The user makes the repository public, applies or approves the ruleset, and approves turning on auto-merge. Each of those steps stops and asks; none is run without the user's go-ahead in the session.
- A secret-scan finding stops the work before the flip: report it with the commit, file and rule, and wait for the user's decision (rotate, rewrite history, or accept a false positive).
- No test is added except where an existing test needs a fix for macOS or Windows (CLAUDE.md, Testing effort). A test that cannot run on an OS is skipped with `t.Skip` and a one-line reason, and a ticket is filed for it.
- `LICENSE` is already the unmodified GPL-3.0-only text, and the README's License section names it (commit `82155e39`). It is not changed.
- Job names are exactly `web`, `test (ubuntu-latest)`, `test (macos-latest)` and `test (windows-latest)`, since the ruleset's required contexts match them by name.
- No ticket code, phase or task label in a workflow, a source file, the README or a commit message touching them. Commits are a Conventional Commits subject only, imperative, with no trailer and no attribution of any kind.
- No em dash or en dash. No negative parallelism. No dead spatial metaphor in a file. US spelling. Never hard-wrap Markdown.

## Code grounding

- Create: `docs/wiki/work/third-party-licenses.md`: every Go module, every npm package, the font and the icon sources, with each license and whether it ships in the binary.
  - Reuse: `go list -m all` (50 lines, the main module included) and each module's license file in the module cache (`go env GOMODCACHE`); `web/package-lock.json`, whose `packages` entries carry `license` and `dev` (626 packages, 272 without `dev`); the font `@fontsource-variable/eb-garamond` 5.3.0, served as `web/public/fonts/eb-garamond-latin-wght-normal.woff2`; the icon components in `web/src/components/icons/`, each starting with a source comment such as `<!-- Lucide "archive", https://lucide.dev/icons/archive -->`.
  - Tests: none, documentation.
  - Layers: none; documentation only.
- Modify: `.github/workflows/ci.yml`: the triggers, a `concurrency` block, and the one `test` job split into `web` and a `test` matrix.
  - Reuse: today's steps in `ci.yml`, kept in their order and wording, split between the two jobs. `web/embed.go` embeds `//go:embed all:dist`, so each `test` job downloads `web/dist`.
  - Tests: the workflow runs are the test.
  - Layers: none of the Go or web code changes for the workflow itself.
- Modify: `.github/workflows/dependabot-merge.yml`: the `ci` job removed, and `merge` waiting on the required checks with `--auto`.
  - Reuse: today's `metadata` job and the update-type condition, moved onto `merge`.
  - Tests: the next Dependabot patch pull request.
  - Layers: none.
- Modify: `.github/rulesets/main.json`: the rules `deletion`, `non_fast_forward` and `required_linear_history` with no bypass actors.
  - Reuse: the rule shape the ticket gives.
  - Tests: a throwaway force push to `main` by an admin, refused.
  - Layers: none.
- Create: `.github/rulesets/main-pull-requests.json`: the admin bypass with the `pull_request` and `required_status_checks` rules.
  - Reuse: the rule shapes of `.github/rulesets/main.json`, split so the bypass covers only the pull request rules.
  - Tests: a throwaway pull request with a failing check.
  - Layers: none.
- Modify: `README.md`: the badge row under the logo.
  - Reuse: the existing shields.io badges; the CI badge is GitHub's own workflow badge.
  - Tests: none, documentation.
  - Layers: none.
- Modify: `internal/httpserver/assets.go`: `init` registers the types of the scripts, stylesheets, JSON and SVG files the board serves.
  - Reuse: `mime.AddExtensionType`, so `http.ServeContent` finds the type by extension.
  - Tests: the existing `TestAssets*` cases in `internal/httpserver/assets_test.go`, which found the missing types on Windows.
  - Layers: the server only.
- Modify: `cmd/diskette/main_test.go`: `TestParallelCreatesMintDistinctCodes` runs six creates on Windows.
  - Reuse: the test's own `run` helper and the `sequence` file check.
  - Tests: the test itself, on the Windows runner.
  - Layers: the CLI only.
- Modify: `cmd/diskette/testdata/mcp.txtar`: `env AppData=$WORK/config` beside the lines that set the other config variables.
  - Reuse: the `env` lines already in the script.
  - Tests: the script itself.
  - Layers: the MCP tools only.
- Modify: `internal/cli/mcp_token_test.go`: sets `AppData` beside the `HOME` and `XDG_CONFIG_HOME` the test already sets.
  - Reuse: the `t.Setenv` lines in the same test.
  - Tests: the test itself.
  - Layers: the CLI only.
- Modify: `internal/cli/sequence_test.go`: `core.autocrlf` set to false in each scratch repository.
  - Reuse: `mustGit` and the `config --local` calls beside the new lines.
  - Tests: the existing sequence tests.
  - Layers: the CLI only.
- Modify: `internal/cli/serve_test.go`: the port-in-use wording comes from the system's error codes.
  - Reuse: `syscall.EADDRINUSE`, and the Winsock code `addressInUse` in `internal/cli/serve.go` matches.
  - Tests: the existing serve tests that name the bind error.
  - Layers: the CLI only.
- Modify: `internal/httpserver/files_test.go`: the FIFO test moves out.
  - Reuse: the test is moved unchanged.
  - Tests: the moved test.
  - Layers: the server only.
- Create: `internal/httpserver/files_unix_test.go`: `TestFilesRefuseAFifoWithoutBlocking` behind `//go:build unix`, since Windows has no `Mkfifo`.
  - Reuse: `openAtProjectRoot` and `get` from `files_test.go`.
  - Tests: the moved test.
  - Layers: the server only.
- Modify: `internal/userdb/userdb_test.go`: the Unix mode checks are skipped on Windows, with a logged reason.
  - Reuse: the `runtime.GOOS` skip of `TestOpenTightensAWiderDatabaseFile` beside it.
  - Tests: the existing userdb tests.
  - Layers: none.
- Modify: `.githooks/pre-push`: refuses a direct push to `main` that is not a fast-forward or changes code, and runs `diskette check` and the web lint.
  - Reuse: the lint commands of the old hook, and `go run ./cmd/diskette check`.
  - Tests: driving the hook with standard input lines for an accepted and a refused push.
  - Layers: none.
- Modify: `CLAUDE.md`: the Commits section says which direct pushes to `main` the hook accepts.
  - Reuse: the section's existing sentences.
  - Tests: none, documentation.
  - Layers: none.
- Modify: the Development section of `README.md`: says what the pre-push hook checks and refuses.
  - Reuse: the section's `make hooks` sentence.
  - Tests: none, documentation.
  - Layers: none.

## Phase 1: Clear the repository to go public

Nothing in this phase changes code. It ends with the user making the repository public.

### Task 1: Scan the history for secrets

**Kind:** peripheral (a one-off check)
**Breaking cases:** a key committed and deleted in a later commit (targets a scan of the working tree only; the scan must cover every commit); a test fixture that looks like a token (targets a false positive reported as a leak)

- [x] **Step 1: Install gitleaks into the scratchpad**, outside the repository:

  ```
  GOBIN=/tmp/claude-1000/s/558495406674/scratchpad/bin go install github.com/zricethezav/gitleaks/v8@latest
  ```

- [x] **Step 2: Scan every commit** (789 on `main` at planning time), with the report in the scratchpad:

  ```
  /tmp/claude-1000/s/558495406674/scratchpad/bin/gitleaks git --log-opts="--all" --report-path /tmp/claude-1000/s/558495406674/scratchpad/gitleaks.json /storage/development/lioneil/diskette
  ```

- [x] **Step 3: Read the result.** No findings: record the gitleaks version, the commit count and "no leaks found" for the pull request. Findings: list each with its commit, file, line and rule, judge each as a real secret or a false positive with the reason, and stop for the user.

Covered by: the scan's output, quoted in the pull request.

Result, 2026-12-15: gitleaks 8 (built from `@latest`) scanned 798 commits of `--all` (800 non-merge commits; one, `11e5569b`, changes only PNG files) and reported no leaks.

### Task 2: Record the third-party licenses

**Kind:** peripheral (documentation)
**Breaking cases:** a package whose `license` field is missing or an SPDX expression such as `(MIT OR CC0-1.0)` (targets a row with no license or a misread one); a dev-only package under a copyleft license (targets marking a build tool as shipped)

- [x] **Step 1: Go modules.** For each line of `go list -m all` after the first (the main module), find the license file in `$(go env GOMODCACHE)/<module>@<version>/` and name its SPDX identifier from its text. Whether it ships: every module the binary imports does (`go list -deps ./cmd/diskette` gives the packages; a module none of them is in is test-only).
- [x] **Step 2: npm packages.** For each entry of `web/package-lock.json` `packages` except the root, take the `license` field, or the package's own `package.json` in `web/node_modules` when the lock has none. Shipped: an entry without `dev: true` is in the production tree; mark the rest build-only.
- [x] **Step 3: Font and icons.** EB Garamond from `@fontsource-variable/eb-garamond` 5.3.0 under the SIL Open Font License 1.1; Lucide icons under ISC; any Tabler icon (a `Tabler` source comment) under MIT. Count the icon components by source from their first lines.
- [x] **Step 4: Write `docs/wiki/work/third-party-licenses.md`:** a sentence that Diskette is GPL-3.0-only and which licenses that accepts, a summary table of licenses with their counts, then one table per group (Go modules, npm packages, font, icons) with columns Name, Version, License, Ships. A license outside MIT, BSD-2-Clause, BSD-3-Clause, ISC, Apache-2.0, 0BSD, MPL-2.0, CC0-1.0, Unlicense, BlueOak-1.0.0, Python-2.0, OFL-1.1 or a dual license offering one of them is a conflict to report to the user before the flip, with the package and why.
- [x] **Step 5: Commit** `docs/wiki/work/third-party-licenses.md`:

  ```
  docs: list the third-party licenses
  ```

Covered by: the page itself, read in the User Testing Guide.

### Testing

- [x] **Unit** · N/A: no code changes in this phase.
- [x] **Feature** · N/A: no code changes in this phase.
- [x] **Verification** · Done when items 2 (the license page with no conflict) and 3 (the secret scan). Tick after Task 1 reports no leak, or each finding is resolved and noted, and Task 2's page has no conflict.
  - Item 2: pass. 49 Go rows and 626 npm rows, matching `go list -m all` and the lockfile; the six licenses outside the accepted list are settled in the page's Licenses outside the list section (elkjs taken under GPL-3.0-or-later; the rest build only or permissive).
  - Item 3: pass. gitleaks reported no leaks (`[]`).

##### Manual *(covers Done when items 2 and 3)*

1. Read `/tmp/claude-1000/s/558495406674/scratchpad/gitleaks.json`: expect `[]`, or each finding resolved with the user.
2. Count the rows of the Go table in `docs/wiki/work/third-party-licenses.md`: expect one per line of `go list -m all` after the first.
3. Count the rows of the npm table: expect the 626 entries of `web/package-lock.json` `packages` except the root, or the number the current lock holds.
4. Search the page for each license outside the accepted list in Task 2 Step 4: expect none, or each reported to the user.

### The flip (needs the user)

After the Verification box above is ticked, stop and ask the user to make the repository public, in Settings, General, Danger Zone, Change visibility, or with:

```
gh repo edit lioneil/diskette --visibility public --accept-visibility-change-consequences
```

Run the command only when the user says so in the session. Then confirm:

```
gh repo view lioneil/diskette --json visibility
```

shows `"visibility":"PUBLIC"`.

## Phase 2: CI on three systems, required on main

Runs on the public repository.

### Task 3: Split the CI workflow

**Kind:** peripheral (CI configuration)
**Breaking cases:** a second push to the same branch while a run is going (targets a missing `concurrency` cancel); a `test` job that runs while `web` failed (targets a skipped required check that counts as passing, which the required `web` context closes)

- [x] **Step 1: Triggers and concurrency.** `on:` takes `pull_request` and `workflow_dispatch`, and the comment above it says it runs on every pull request, and when started by hand, on three systems. Add:

  ```yaml
  concurrency:
    group: ${{ github.workflow }}-${{ github.ref }}
    cancel-in-progress: true
  ```

  Amended 2026-12-15: `push` ran on every branch at first, so each pull request commit ran the matrix twice. The user's rule is that the checks run before a merge, so `push` is dropped, and `workflow_call` with it, since nothing calls `ci.yml`.
- [x] **Step 2: The `web` job** on `ubuntu-latest`, `timeout-minutes: 15`, `defaults.run.shell: bash`: checkout, setup-node with the `.nvmrc` and npm cache as today, then today's steps Web dependencies, Web lint, Lint rule specs, Web unit tests and Web build, then upload `web/dist` as the artifact `web-dist` (`actions/upload-artifact`, `retention-days: 1`).
- [x] **Step 3: The `test` job**, `needs: web`, `name: test (${{ matrix.os }})`, `strategy.fail-fast: false`, `strategy.matrix.os: [ubuntu-latest, macos-latest, windows-latest]`, `runs-on: ${{ matrix.os }}`, `timeout-minutes: 20`, `defaults.run.shell: bash`: checkout, download `web-dist` into `web/dist`, setup-go from `go.mod`, then today's Format, Vet, Test and Build steps as written.
- [x] **Step 4: Lint the workflows:**

  ```
  ~/go/bin/actionlint
  ```

  Expect no output.
- [x] **Step 5: Commit:**

  ```
  ci: run the checks on every push on Linux, macOS and Windows
  ```

Covered by: the first run (Task 6).

### Task 4: Merge Dependabot updates on the required checks

**Kind:** peripheral (CI configuration)
**Breaking cases:** a major-version Dependabot update (targets an auto-merge that should wait for a person); a push to the Dependabot branch after the checks started (targets a merge of an untested head)

- [x] **Step 1:** In `.github/workflows/dependabot-merge.yml`, remove the `ci` job. `merge` takes `needs: metadata` and the update-type condition the `ci` job had (`semver-patch` or `semver-minor`).
- [x] **Step 2:** The merge command becomes:

  ```
  gh pr merge "$PR_URL" --auto --squash --match-head-commit "$HEAD_SHA"
  ```

  and the file's top comment says it turns on auto-merge for a Dependabot patch or minor bump, which GitHub completes once the required checks pass.
- [x] **Step 3: Needs the user.** `--auto` needs auto-merge allowed on the repository, and it is off (`allow_auto_merge` false). Ask the user, and on their go-ahead run:

  ```
  gh api -X PATCH repos/lioneil/diskette -F allow_auto_merge=true
  ```

  Done 2026-12-15: the user turned it on in Settings; the API reports `allow_auto_merge: true`.

- [x] **Step 4:** `~/go/bin/actionlint`, expect no output, then commit:

  ```
  ci: merge Dependabot updates once the required checks pass
  ```

Covered by: the next Dependabot patch pull request (Done when item 7).

### Task 5: Show the CI status in the README

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: one badge line replaced.

- [x] **Step 1:** In the badge row under the logo in `README.md`, remove the line:

  ```
  ![Local first](https://img.shields.io/badge/local--first-markdown%20in%20git-4C994F)
  ```

  and add, first in the row:

  ```
  [![CI](https://github.com/lioneil/diskette/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/lioneil/diskette/actions/workflows/ci.yml?query=branch%3Amain)
  ```

- [x] **Step 2: Commit:**

  ```
  docs: show the CI status in the README
  ```

Covered by: User Testing Guide step 4.

Amended 2026-12-15: the CI badge is removed again, since `ci.yml` no longer runs on `main` and the badge would show the run of 2026-10-28 forever; DEV-0190 adds a latest-release badge. The Development section records the Update branch step for a Dependabot pull request left behind by its batch.

### Task 6: Make the checks pass on three systems

**Kind:** core (fixes to the Go code or tests that the runs expose)
**Breaking cases:** a path built with `/` compared with one from `filepath` (targets Windows separators); a file still open when a test removes its folder (targets Windows file locking, `github.com/gofrs/flock`); a `testscript` script that calls a Unix command (targets `github.com/rogpeppe/go-internal` scripts on Windows)

- [x] **Step 1:** Push the branch and open a draft pull request from `.github/pull_request_template.md`.
- [x] **Step 2:** Watch the run (`gh run watch`, `gh run view --log-failed`). For each failure, use the `debugging` skill: reproduce from the log, find the cause, fix it in the code or the test, one commit per cause with a `fix:` or `test:` subject naming the behavior, and push.
- [x] **Step 3:** Repeat until `web`, `test (ubuntu-latest)`, `test (macos-latest)` and `test (windows-latest)` pass on the same commit. A test that cannot run on an OS gets `t.Skip` with its reason and a filed ticket.

Covered by: the four green checks.

Result, 2026-12-15: seven causes fixed, one commit each. One was a product bug: Windows took the board's JavaScript type from the registry (`application/javascript`), so `internal/httpserver/assets.go` now registers fixed types. The rest were tests that assumed Unix (the FIFO case moved to `files_unix_test.go`, the user config folder under `AppData`, CRLF in the sequence test repos, the port-in-use wording). Two checks are weaker on Windows, each with a ticket: the file mode checks of the user database skip there (DEV-0239), and the parallel creates test runs 6 processes in place of 20 (DEV-0238). The four checks passed on `fa862df1`, run 49442306161.

### Task 7: Require the checks on main

**Kind:** peripheral (repository configuration)
**Breaking cases:** a required check that is skipped because `web` failed (targets a skipped check counting as a pass; requiring `web` closes it); a check name that differs from the job's (targets a required check that never reports)

- [x] **Step 1:** Append to `rules` in `.github/rulesets/main.json`:

  ```json
  {
    "type": "required_status_checks",
    "parameters": {
      "strict_required_status_checks_policy": true,
      "required_status_checks": [
        { "context": "web" },
        { "context": "test (ubuntu-latest)" },
        { "context": "test (macos-latest)" },
        { "context": "test (windows-latest)" }
      ]
    }
  }
  ```

  Commit: `ci: require the CI checks on main`. Amended 2026-12-15: the admin bypass changes from `pull_request` to `always`, so the owner's direct documentation pushes are accepted.
- [x] **Step 2: Needs the user.** Ask, and on their go-ahead apply it. No ruleset exists yet (the API answered 403 while private), so create it:

  ```
  gh api -X POST repos/lioneil/diskette/rulesets --input .github/rulesets/main.json
  ```

  When one named `main` exists by then, update it with `-X PUT repos/lioneil/diskette/rulesets/ID` in place of the POST.
- [x] **Step 3: Prove the block.** Push a throwaway branch with one unformatted Go line, open a draft pull request, wait for `test (ubuntu-latest)` to fail, and expect:

  ```
  gh pr view BRANCH --json mergeStateStatus
  ```

  to show `"mergeStateStatus":"BLOCKED"`. Close the pull request and delete the branch.

Result, 2026-12-15: the review split the rules in two, and both were created on the user's go-ahead: `main` (id 29542458: deletion, non-fast-forward, linear history, no bypass) and `main-pull-requests` (id 29542460: pull request and the four required checks, strict, admin bypass `always`). The throwaway pull request #141, cut from this branch with one unformatted Go line, failed Format on all three systems (run 49448111033) and showed `"mergeStateStatus":"BLOCKED"`; it was closed and its branch deleted. A first throwaway, #140, was cut from `main`, whose `ci.yml` has no `pull_request` trigger yet, so no check ran; it was closed too.

### Task 8: Keep direct pushes to main to documentation

**Kind:** peripheral (a git hook)
**Breaking cases:** a ticket-filing commit pushed to `main` (targets refusing documentation); a commit that changes `web/public/` pushed to `main` (targets letting code past the pull request)

- [x] **Step 1:** In `.githooks/pre-push`, read the pushed refs from standard input; for a push to `refs/heads/main`, list the files that differ between the remote and the local commit, and refuse the push when any is outside `docs/`, `.diskette/` and the Markdown files at the root, naming them.
- [x] **Step 2:** Before the web lint, run `go run ./cmd/diskette check`, and on a failure refuse the push with the hint to run `diskette doctor --fix`, commit and push again.
- [x] **Step 3:** The README's Development section and CLAUDE.md's Commits section say that a direct push to `main` changes only documentation.

Covered by: the hook driven with the favicon commit `79bab08a` (refused, naming `web/public/favicon.ico` and `web/public/favicon.svg`) and the filing commit `aa6efd6d` (accepted after `check` and the lint), 2026-12-15.

### Testing

- [x] **Unit** · N/A: Task 6's fixes run in the existing suites on all three systems.
- [x] **Feature** · N/A: the workflow runs are the check.
- [x] **Verification** · Done when items 1, 4 to 9. Tick when each holds on fresh evidence: the license badge on the repository page, a run started by a push and one by the pull request, a cancelled run after a second push, the four green checks on one commit, the ruleset applied and the blocked pull request, the Dependabot merge (watched, or noted as pending the next Dependabot run), the public repository read signed out, and the CI badge.
  - Item 1: pass. `gh api repos/lioneil/diskette` reports license `GPL-3.0`.
  - Item 4: pass. Only `pull_request` runs start since the trigger change; runs 49443543438 and 49443653747 were cancelled by the next push to the pull request; `ci.yml` has no `push` trigger.
  - Item 5: pass. `web` and the three `test` jobs passed on 09635773 (run 49447165401).
  - Item 6: pass. Both rulesets are active, and #141 showed `BLOCKED` with failing checks.
  - Item 7: pending. The Dependabot workflow and the README step are in the branch; the next Dependabot run shows the merge.
  - Item 8: pass. A signed-out request for https://github.com/lioneil/diskette answers 200, and the raw `LICENSE` and README read.
  - Item 9: pass. The README has no CI badge and no local-first badge.
  - Item 10: pass. The hook refused the favicon commit, a missing remote and a non-fast-forward push, and accepted a filing commit.

##### Manual *(covers Done when items 1, 4 to 9)*

1. `gh api repos/lioneil/diskette --jq .license.spdx_id`: expect `GPL-3.0`.
2. `gh run list --workflow ci.yml --branch chore/DEV-0189-ci-three-oses-and-go-public --limit 5`: expect only `pull_request` runs after the trigger change, and after the merge no run on `main`.
3. Push two commits to the pull request a few seconds apart; expect the first `pull_request` run's conclusion `cancelled`.
4. `gh pr checks`: expect `web`, `test (ubuntu-latest)`, `test (macos-latest)` and `test (windows-latest)` all `pass` on the head commit.
5. `gh api repos/lioneil/diskette/rulesets --jq '.[].name'`: expect `main`, and the blocked throwaway pull request from Task 7 Step 3.
6. The next Dependabot patch pull request: expect it merged by `github-actions` after its checks pass, or record that it is pending.
7. `curl -s -o /dev/null -w '%{http_code}' https://github.com/lioneil/diskette` with no credentials: expect `200`; `curl -s https://raw.githubusercontent.com/lioneil/diskette/main/LICENSE | head -2`: expect the GPL heading.
8. `grep -c 'actions/workflows/ci.yml/badge' README.md`: expect `0`, and `grep -c 'local--first' README.md`: expect `0`.

## User Testing Guide

*Unrehearsed: the user asked to merge once the checks passed, 2026-12-15.*
*Needs you: nothing for Setup, which is done; step 6 of the walkthrough in a signed-out window.*

### Setup

1. Made the repository public: done by the user, 2026-12-15.
2. Allowed auto-merge on the repository: done by the user, 2026-12-15.
3. Applied the rulesets `main` and `main-pull-requests` on the user's go-ahead, 2026-12-15.

### Walkthrough *(covers every Done when item)*

1. Open https://github.com/lioneil/diskette/blob/main/docs/wiki/work/third-party-licenses.md and expect the summary table with no conflict.
2. Read the secret scan line in the pull request description.
3. Open the pull request's Checks tab and expect four green checks: `web`, `test (ubuntu-latest)`, `test (macos-latest)`, `test (windows-latest)`.
4. Open the README on the pull request's branch and expect no CI badge and no `local-first` badge in the row, and the Dependabot step in the Development section.
5. Open Settings, Rules, Rulesets and expect `main` (deletion, force pushes and linear history, with no bypass) and `main-pull-requests` (Require status checks to pass, listing the four checks).
6. In a signed-out window, open https://github.com/lioneil/diskette and expect the README, the GPL-3.0 license badge in the About panel, and `LICENSE`.

### Cleanup

1. Nothing to clean up: the throwaway pull requests #140 and #141 were closed and their branches deleted.
