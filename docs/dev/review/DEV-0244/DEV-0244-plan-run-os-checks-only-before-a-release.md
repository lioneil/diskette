# Run OS checks only before a release

**Goal:** A pull request runs the web checks and the Go checks on Linux only; the macOS and Windows test jobs run before a release and by hand; the Dependabot workflow runs only on a pull request that changes a dependency file.

**Architecture:** `ci.yml` picks its `test` matrix from the event: `ubuntu-latest` alone for `pull_request`, all three systems otherwise. It gains `workflow_call`, and `release.yml` calls it from a `checks` job that `build` needs. The ruleset's required checks shrink to `web` and `test (ubuntu-latest)`. `dependabot-merge.yml` takes a `paths` filter on its trigger.

**Tech stack:** GitHub Actions (matrix expressions with `fromJSON`, reusable workflows through `workflow_call`, `paths` filters), GitHub rulesets applied through `gh api`, PSScriptAnalyzer under `pwsh` on `ubuntu-latest`.

## Global constraints

- The `test` job keeps the name `test (${{ matrix.os }})`, so the required context `test (ubuntu-latest)` is unchanged.
- A `pull_request` run starts `web` and `test (ubuntu-latest)` only. Any other event (`workflow_dispatch`, and the release's `workflow_call`, whose `github.event_name` is the caller's `push`) runs `test` on `ubuntu-latest`, `macos-latest` and `windows-latest`.
- `test (ubuntu-latest)` lints both install scripts: ShellCheck on `install.sh`, and PSScriptAnalyzer on `install.ps1` with `-EnableExit`.
- `.github/rulesets/main-pull-requests.json` requires `web` and `test (ubuntu-latest)`, with `strict_required_status_checks_policy` still true. Applying it to GitHub (ruleset id 29542460) needs the user's go-ahead.
- `dependabot-merge.yml` runs on `pull_request` with `paths`: `go.mod`, `go.sum`, `web/package.json`, `web/package-lock.json`, `.github/workflows/**`. Its jobs and their `if` conditions are unchanged.
- Workflow comments state what the code does and why, in full sentences. No ticket code, phase or criterion in workflow files, docs outside `docs/dev/`, or commit messages. No em or en dashes. Conventional Commits subjects, subject line only, with no trailer or attribution.

## Code grounding

- Modify: `.github/workflows/ci.yml`: the `on` block, the top comment, the `test` matrix and the install-script lint steps.
  - Reuse: the matrix keeps its shape; the OS list becomes `${{ github.event_name == 'pull_request' && fromJSON('["ubuntu-latest"]') || fromJSON('["ubuntu-latest", "macos-latest", "windows-latest"]') }}`. The `Lint the Windows install script` step changes its condition from `runner.os == 'Windows'` to `runner.os == 'Linux'`, keeps `shell: pwsh` and `Invoke-ScriptAnalyzer -Path install.ps1 -EnableExit`, and installs the module first when `Get-Module -ListAvailable PSScriptAnalyzer` finds none.
  - Shared defaults: `concurrency` stays `${{ github.workflow }}-${{ github.ref }}`. Under `workflow_call`, `github.workflow` is the caller's name and `github.ref` the tag, so the group holds one release run.
  - Tests: none; the pull request's own run proves the PR matrix and the Linux PSScriptAnalyzer step, and a run started by hand on the branch proves the three-system matrix.
  - Layers: CI only. The server, API, CLI, MCP and web board do not change.
- Modify: `.github/workflows/release.yml`: the top comment, a new `checks` job, and `build`'s `needs`.
  - Reuse: `checks` is `uses: ./.github/workflows/ci.yml` with no inputs; `build` gains `needs: checks`. `release.yml`'s `permissions: contents: read` covers `ci.yml`'s own `contents: read`.
  - Tests: `actionlint` (run through `go run github.com/rhysd/actionlint/cmd/actionlint@latest`) checks the call and the `needs` graph. A real release run is out of reach: a pushed tag publishes a release.
- Modify: `.github/rulesets/main-pull-requests.json`: the `required_status_checks` list drops `test (macos-latest)` and `test (windows-latest)`.
- Modify: `.github/workflows/dependabot-merge.yml`: the trigger becomes a `pull_request` block with the `paths` list, and the top comment says the workflow runs only for a pull request that changes a file Dependabot updates.
- Modify: `README.md`: the Development paragraph that ends "which CI checks on Linux, macOS and Windows" says a pull request is checked on Linux, and a release on Linux, macOS and Windows.
- Modify: `docs/wiki/work/releases.md`: the paragraph on `build` gains the `checks` job before it, and what a failure there asks for: a fix on `main`, then deleting the tag and pushing it again.
- Modify: `docs/wiki/work/install-script.md`: the line "PSScriptAnalyzer on Windows for `install.ps1`" says Linux.

## Phase 1: the checks

One slice: every file changes together, and the pull request's own CI run is the first proof.

### Task 1: CI, release, ruleset, Dependabot trigger and docs

**Kind:** peripheral (workflow configuration and docs)
**Breaking cases:** the release's call runs the three-system matrix (targets a condition that reads `workflow_call` as a pull request); the Dependabot `disable` job still runs after a maintainer's push to a Dependabot pull request (targets a `paths` filter matched against one push in place of the whole pull request)

**Files:**

- Modify: `.github/workflows/ci.yml`
- Modify: `.github/workflows/release.yml`
- Modify: `.github/workflows/dependabot-merge.yml`
- Modify: `.github/rulesets/main-pull-requests.json`
- Modify: `README.md`
- Modify: `docs/wiki/work/releases.md`
- Modify: `docs/wiki/work/install-script.md`

- [x] **Step 1: Change the workflows and the ruleset file** as Code grounding says.
- [x] **Step 2: Update the three docs.**
- [x] **Step 3: Check.** `Covered by: Manual steps 1 to 6.`

  ```
  go run github.com/rhysd/actionlint/cmd/actionlint@latest
  ```

- [x] **Step 4: Commit.**

  ```
  git commit -m "ci: run the macOS and Windows checks only before a release"
  ```

### Testing

- [x] **Unit** · N/A: workflow configuration has no unit to test.
- [x] **Feature** · N/A: the pull request's own CI run and a run started by hand are the proof.
- [x] **Verification** · Done when items 1 to 6, through the Manual below. Driven 2026-12-16: PR #148 runs `web` and `test (ubuntu-latest)` only, with the PowerShell lint passing on Linux; run 49687782260, started by hand, lists the three test jobs (macOS got no runner); `actionlint` reports nothing; the applied ruleset 29542460 requires `web` and `test (ubuntu-latest)`. Done when 5 waits for the first pull request after the merge, as the ticket's amendment says.

##### Manual *(covers Done when 1 to 6)*

1. List the checks of PR #148:

   ```
   gh pr checks 148 --repo lioneil/diskette
   ```

2. Expect `web` and `test (ubuntu-latest)` passing, with no macOS or Windows job, and the `test (ubuntu-latest)` log showing the `Lint the PowerShell install script` step passed. PR #148 changes `.github/workflows/**`, one of the Dependabot filter's paths, so it also lists the three skipped `dependabot-merge` jobs, as the filter intends.
2a. After the merge, list the checks of the first pull request that changes none of the five paths, and expect no `dependabot-merge` job (Done when 5).
3. Start `ci.yml` by hand on the branch:

   ```
   gh workflow run ci.yml --repo lioneil/diskette --ref chore/DEV-0244-os-checks-before-release
   ```

4. Expect the run to list `test (ubuntu-latest)`, `test (macos-latest)` and `test (windows-latest)`. A macOS job that GitHub never gives a runner still proves the matrix.
5. Read `release.yml` and expect a `checks` job with `uses: ./.github/workflows/ci.yml`, and `needs: checks` on `build`; `actionlint` reports nothing.
6. With the user's go-ahead, apply the ruleset file (it carries the live ruleset's `required_reviewers`, `require_extra_approval_for_unattributed_changes` and `do_not_enforce_on_create` values, so only the required checks change), then read the required checks back and expect `web` and `test (ubuntu-latest)` only:

   ```
   gh api repos/lioneil/diskette/rules/branches/main
   ```

## User Testing Guide

N/A: a CI-only change. The pull request's checks list is the user's view of it, and the Manual above records the runs.
