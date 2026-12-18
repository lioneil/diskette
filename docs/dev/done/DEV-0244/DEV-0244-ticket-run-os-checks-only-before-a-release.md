---
title: Run OS checks only before a release
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 3
sprint: SPRINT-0009
created: 2026-12-16T08:43:26+08:00
updated: 2026-12-16T09:20:30+08:00
resolved: 2026-12-16T09:20:30+08:00
rank: 223232
---

### Summary

A pull request runs the tests and linters on Linux only, and the macOS and Windows test jobs run before a release and by hand. The Dependabot workflow runs only on a pull request that changes a dependency file, so the other pull requests show no skipped Dependabot jobs.

### Impact

- PR #147 waited a day on `test (macos-latest)`: GitHub found no macOS arm64 runner, and the job failed twice with "The job was not acquired by Runner of type hosted even after multiple attempts" after about 15 minutes, before any test ran. The job is a required check in `.github/rulesets/main-pull-requests.json`, so every pull request can stall on runner capacity.
- Every pull request lists three skipped jobs from `.github/workflows/dependabot-merge.yml` (`metadata`, `merge`, `disable`), because their job-level `if` is false for anyone but Dependabot.
- The cost, accepted by the user on 2026-12-16: a macOS-only or Windows-only break merges unseen and shows in the release's checks, or in a run started by hand from the Actions tab. No release has been published yet (`gh release list` is empty).

### Approach

- `.github/workflows/ci.yml`:
  - The `test` matrix is `ubuntu-latest` alone for a `pull_request` event, and `ubuntu-latest`, `macos-latest` and `windows-latest` for any other event (`workflow_dispatch`, and the release's call below). The job name stays `test (${{ matrix.os }})`, so the required context `test (ubuntu-latest)` is unchanged.
  - `ci.yml` gains `workflow_call`, so the release workflow can call it.
  - The PSScriptAnalyzer step for `install.ps1` moves from Windows to the Linux job, with `shell: pwsh`, so a pull request still lints both install scripts. When the `ubuntu-latest` image lacks the module, the step installs it first.
  - The comment at the top says when each event runs which systems.
- `.github/workflows/release.yml`: a `checks` job calls `./.github/workflows/ci.yml` (the web checks and the three-system test), and `build` needs it, so a failing system publishes nothing. A failure after the tag is pushed means a fix on `main`, then deleting the tag and pushing it again. The comment at the top says so.
- `.github/rulesets/main-pull-requests.json`: the required checks are `web` and `test (ubuntu-latest)`. The ruleset on GitHub (id 29542460) is updated to match with `gh api`, with the user's go-ahead, before this ticket's pull request can merge, since that pull request reports no macOS or Windows check.
- `.github/workflows/dependabot-merge.yml`: the `pull_request` trigger takes a `paths` filter on the files Dependabot updates: `go.mod`, `go.sum`, `web/package.json`, `web/package-lock.json` and `.github/workflows/**`. GitHub has no workflow-level `if` and no head-branch filter for `pull_request`, so a pull request of the user's that changes one of those files still lists the three skipped jobs. For a pull request, the filter is matched against the whole pull request's changed files, so the `disable` job still runs after a maintainer's push to a Dependabot pull request. The comment at the top names the filter.
- Documentation: `README.md` (the Development section's "which CI checks on Linux, macOS and Windows"), `docs/wiki/work/releases.md` (the new `checks` job, and what a failure there asks for) and `docs/wiki/work/install-script.md` (PSScriptAnalyzer now runs on Linux).

### Done when

- [x] A pull request starts `web` and `test (ubuntu-latest)` only, and `test (ubuntu-latest)` runs ShellCheck on `install.sh` and PSScriptAnalyzer on `install.ps1`.
- [x] A run of `ci.yml` started by hand on `main` runs `test` on `ubuntu-latest`, `macos-latest` and `windows-latest`.
- [x] `release.yml` holds a `checks` job that calls `ci.yml`, and `build` needs it.
- [x] `.github/rulesets/main-pull-requests.json` and the applied ruleset require `web` and `test (ubuntu-latest)` only.
- [ ] A pull request that changes none of the dependency files lists no `dependabot-merge` job in its checks.
- [x] `README.md`, `docs/wiki/work/releases.md` and `docs/wiki/work/install-script.md` describe the checks as above.

### Amendments

- 2026-12-16, implementation: Done when 2 is proven by a run started by hand on this ticket's branch, since `main` holds the old matrix until the merge.
- 2026-12-16, review: Done when 5 is proven on the first pull request after the merge that changes none of the five paths: this ticket's pull request changes `.github/workflows/**`, so it lists the three skipped Dependabot jobs by design. The ruleset file gains the live ruleset's `required_reviewers`, `require_extra_approval_for_unattributed_changes` and `do_not_enforce_on_create` values, so applying it changes only the required checks. `releases.md` sends a failed `checks` job to its "When a run fails" section: a code failure is fixed on `main` and the tag is created again on the fixed commit, and a job GitHub never gave a runner is re-run from the run's page. Its "Cut a release" step 1 starts `ci.yml` by hand on `main` before tagging.
