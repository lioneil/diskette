# Merge patch and minor Dependabot bumps once the CI suite passes

A GitHub Actions workflow, `dependabot-merge.yml`, runs the full CI suite on each Dependabot pull request that bumps a dependency by a patch or a minor version, and squash-merges the pull request into `main` when the suite passes. A major bump, or a bump whose suite fails, stays open for the repo owner to review. The `ci` workflow keeps running by hand for every other pull request, and becomes callable from the new workflow so the suite is defined in one file.

## Decisions

- **The suite runs inside the merge workflow, on Dependabot pull requests only.** Running `ci.yml` on every pull request as a required check, with the repository's "Allow auto-merge" turned on, was rejected: it spends private-repo Actions minutes on every pull request and changes the `main` ruleset. Merging with no test run was rejected because a broken bump would be merged into `main`.
- **Patch and minor bumps merge themselves; majors wait for the owner.** Patch only was rejected for the extra hand work; merging majors too was rejected because a major can change runtime behaviour the tests do not cover.
- **The CI suite runs only for patch and minor bumps.** A major bump keeps the hand-started CI it has today, so minutes go only to bumps that can merge themselves.
- **`ci.yml` gains a `workflow_call` trigger and the new workflow calls it.** Copying the CI steps into the new workflow was rejected because two copies of the suite drift apart.
- **The workflow merges directly with `gh pr merge --squash --match-head-commit`.** The repository's "Allow auto-merge" setting stays off: `main` requires no status check, so `gh pr merge --auto` would merge at once with nothing to wait for. The `main` ruleset in `.github/rulesets/main.json` is not enforced on this private repository's plan (the rulesets API answers 403 and `main` reports `protected: false`), and squash is the only merge method the repository settings allow.
- **A minor bump of a 0.x module counts as a minor.** `golang.org/x/term` v0.47.0 or `github.com/gofrs/flock` v0.13.1 moving a minor merges itself once the suite passes, though semver gives a 0.x minor no compatibility promise; the suite is the gate.
- **A push by anyone other than Dependabot stops the automatic merge.** `fetch-metadata` checks only a pull request's first commit, so the `metadata` job also requires `github.actor` to be `dependabot[bot]`: a commit someone adds to a Dependabot branch makes the pull request wait for the owner, and a later `@dependabot rebase` hands it back to the workflow.
- **`dependabot/fetch-metadata@v3` reads the update type.** v3.1.0 is the latest release; its `update-type` output is the highest semver change in the pull request, which covers grouped pull requests such as the `eslint` group.
- **The `@tiptap/*` packages in `/web` arrive as one `tiptap` group.** Each Tiptap package requires `@tiptap/core` at its own exact version, so a Dependabot pull request that bumps one of them alone fails `npm ci` with `ERESOLVE` and can never merge itself. The group bumps them all in one pull request, whose update type is its largest bump.

## User Stories

**US-1. As the repo owner**, _I want a patch or minor Dependabot pull request to merge itself once the full CI suite passes on it_, **so that** _routine bumps stop waiting on me_. Where: this ticket.

**US-2. As the repo owner**, _I want a major bump, or any bump that fails the suite, to stay open, with the skipped or red run showing on the pull request_, **so that** _I only review the bumps that need judgement_. Where: this ticket.

**US-3. As the repo owner**, _I want only the commit the suite tested to be merged_, **so that** _a Dependabot rebase during the run cannot merge code that was never tested_. Where: this ticket.

**US-4. As the repo owner**, _I want my own pull requests to keep the hand-started CI they have now_, **so that** _the extra Actions minutes go only to Dependabot pull requests_. Where: this ticket.

**US-5. As the repo owner**, _I want the Dependabot pull requests already open to go through the new workflow_, **so that** _I can try it on the current backlog_. Where: this ticket, by commenting `@dependabot rebase` on each one after the merge, with the owner's go-ahead.

**US-6. As a contributor**, _I want a wiki page to explain the rule_, **so that** _I know why a bump merged with no review_. Where: this ticket, as `docs/wiki/process/dependabot.md`.

## Acceptance Criteria

- AC-1: When a pull request opened by `dependabot[bot]` has the update type `version-update:semver-patch` or `version-update:semver-minor`, the Dependabot merge workflow shall run the full CI suite from `ci.yml` on it. (US-1)
- AC-2: When the CI suite passes on a patch or minor Dependabot pull request, the Dependabot merge workflow shall squash-merge that pull request into `main`. (US-1)
- AC-3: If a Dependabot pull request has the update type `version-update:semver-major`, then the Dependabot merge workflow shall skip its `ci` and `merge` jobs and leave the pull request open. (US-2)
- AC-4: If the CI suite fails on a Dependabot pull request, then the Dependabot merge workflow shall skip its `merge` job and leave the pull request open with the failed `ci` job showing on it. (US-2)
- AC-5: If a Dependabot pull request's head commit differs from the commit the suite tested when the `merge` job runs, then the Dependabot merge workflow shall refuse the merge. (US-3)
- AC-6: When a new commit is pushed to a pull request while the Dependabot merge workflow runs on it, the Dependabot merge workflow shall cancel the run in progress. (US-3)
- AC-7: When a pull request's author is anyone other than `dependabot[bot]`, the Dependabot merge workflow shall skip all of its jobs. (US-4)
- AC-8: The `ci` workflow shall run when started by hand from the Actions tab. (US-4)
- AC-9: When a Dependabot pull request opened before the workflow existed is rebased onto a `main` that has the workflow, the Dependabot merge workflow shall run on it. (US-5)
- AC-10: The wiki page `docs/wiki/process/dependabot.md` shall state which bumps merge themselves and what to do with a major bump or a bump whose suite fails. (US-6)
- AC-11: If the latest push to a Dependabot pull request came from anyone other than `dependabot[bot]`, then the Dependabot merge workflow shall skip all of its jobs and leave the pull request open. (US-2)
- AC-12: Dependabot shall bump the `@tiptap/*` packages in `/web` together, in one pull request. (US-1)

## Design

### `ci.yml`

The `on:` block gains `workflow_call:` beside `workflow_dispatch:`, and the header comment says the workflow runs by hand from the Actions tab and from the Dependabot merge workflow. Its jobs and its `permissions: contents: read` stay as they are. When called from a `pull_request` run, `actions/checkout` checks out the pull request's merge commit, so the suite tests the bump against `main`.

### `dependabot-merge.yml`

- **Trigger:** `on: pull_request`. A run triggered by Dependabot gets a `GITHUB_TOKEN` limited to the permissions the workflow declares and only Dependabot secrets, which is all it needs.
- **Permissions:** `permissions: {}` at the top; each job grants its own.
- **Concurrency:** one group per pull request number, `cancel-in-progress: true` (AC-6).
- **`metadata` job:** runs only when `github.event.pull_request.user.login == 'dependabot[bot]' && github.actor == 'dependabot[bot]'` (AC-7, AC-11), with `contents: read` and `pull-requests: read`. It runs `dependabot/fetch-metadata@v3` and exposes `update-type` as a job output.
- **`ci` job:** `needs: metadata`, runs when the update type is `version-update:semver-patch` or `version-update:semver-minor` (AC-1, AC-3), with `contents: read`, and is `uses: ./.github/workflows/ci.yml`.
- **`merge` job:** `needs: [metadata, ci]`, with `contents: write` and `pull-requests: write`, runs `gh pr merge "$PR_URL" --squash --match-head-commit "$HEAD_SHA"`, where `HEAD_SHA` is `github.event.pull_request.head.sha`, the commit the run tested (AC-2, AC-5). A failed or skipped `ci` job skips it (AC-3, AC-4).
- **Errors:** a refused merge (the head moved, or the branch conflicts with `main`) fails the `merge` job and leaves the pull request open. Dependabot rebases a conflicting pull request, which starts a fresh run.
- **Known gap:** nothing on GitHub requires a pull request or an up-to-date branch to change `main`, so a commit merged or pushed to `main` during a run, with no conflict, is not tested together with the bump before the merge.

### `.github/dependabot.yml`

The npm entry's `groups` gains `tiptap`, with the pattern `"@tiptap/*"`, beside `eslint` (AC-12).

### `docs/wiki/process/dependabot.md`

A short page in the style of `docs/wiki/process/story-points.md`: what Dependabot updates and how often (from `.github/dependabot.yml`), that the Tiptap packages arrive as one `tiptap` group and why, that security updates arrive outside that schedule and follow the same rule, that GitHub Actions bumps are majors in practice because the workflows reference actions by major tag, which bumps merge themselves and under what test, what stays open, that a push by anyone other than Dependabot stops the automatic merge until `@dependabot rebase`, how to handle a major bump (read the changelog, start `ci` by hand on its branch, merge or close), how to handle a failed run (read the failed step, fix on a branch or close the bump), that a red `merge` job most often means the bump conflicts with `main` after another bump merged and Dependabot's own rebase starts a fresh run, so it needs action only when it repeats, and how to run the workflow on a pull request opened before it existed (`@dependabot rebase`). `docs/wiki/README.md` links it if it lists the process pages.

## Verification Plan

### VP-1: The workflow files are valid and say what the design says (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-11)

- **Preconditions:** the branch is checked out; `actionlint` 1.7.12 is at `~/go/bin/actionlint`.
- **Expectations:** both workflow files parse and pass `actionlint`; `dependabot-merge.yml` has the author and actor condition, the update-type condition, the concurrency group with cancel-in-progress, the job permissions and the `--match-head-commit` merge named in the Design.
- **Verified when:** `actionlint` exits 0 on both files, and a reading of `dependabot-merge.yml` finds each item in the Expectations.

### VP-2: A pull request from anyone else runs no job (covers AC-7)

- **Preconditions:** the branch's pull request is open on GitHub.
- **Expectations:** the Dependabot merge workflow runs on the pull request and skips `metadata`, `ci` and `merge`.
- **Verified when:** the workflow's run on the pull request shows all three jobs as skipped.

### VP-3: CI still runs by hand (covers AC-8)

- **Preconditions:** the branch is pushed.
- **Expectations:** `ci` started by hand on the branch runs every step.
- **Verified when:** `gh workflow run ci.yml --ref <branch>` produces a run that concludes `success`.

### VP-4: A patch bump merges itself (covers AC-1, AC-2, AC-9)

- **Preconditions:** the branch is merged into `main`; Dependabot pull request #57 (`modernc.org/sqlite` 1.61.0 to 1.61.1) is open.
- **Expectations:** after `@dependabot rebase`, the workflow runs the suite on #57 and merges it.
- **Verified when:** #57's run shows `metadata`, `ci` and `merge` succeeded, and #57 is merged into `main`.

### VP-5: A major bump stays open (covers AC-3, AC-9)

- **Preconditions:** the branch is merged into `main`; Dependabot pull request #63 (`vue-router` 4.6.4 to 5.4.0) is open.
- **Expectations:** after `@dependabot rebase`, the workflow reads a major update type and runs neither the suite nor the merge.
- **Verified when:** #63's run shows `metadata` succeeded with `ci` and `merge` skipped, and #63 is still open.

### VP-6: The wiki page explains the rule (covers AC-10)

- **Preconditions:** the branch is checked out.
- **Expectations:** `docs/wiki/process/dependabot.md` covers each item listed for it in the Design.
- **Verified when:** a reading of the page finds every item.

### VP-7: Tiptap bumps merge themselves as one group (covers AC-1, AC-2, AC-12)

- **Preconditions:** the `tiptap` group is merged into `main`; Dependabot pull requests #60, #61 and #62, each bumping one Tiptap package to 3.33.0, are open.
- **Expectations:** Dependabot opens one `tiptap` group pull request that bumps every `@tiptap/*` package, and the workflow runs the suite on it and merges it. If no group pull request appears within an hour of the merge, "Check for updates" on the npm entry in the repository's Dependabot tab starts the run.
- **Verified when:** the group pull request's run shows `metadata`, `ci` and `merge` succeeded, it is merged into `main`, and #60, #61 and #62 are closed, by Dependabot as superseded or by hand.

## Amendments

- 2026-11-13, planning: the `metadata` job's grants are `contents: read` and `pull-requests: read`. `dependabot/fetch-metadata` reads the pull request's commits, and the read grant on contents covers that call in a private repository at no risk.
- 2026-11-13, review: AC-11 added. `fetch-metadata` checks only the first commit, so a commit someone else pushed onto a Dependabot branch would have merged under Dependabot's subject with no review.
- 2026-11-13, review: the Decisions and the Known gap no longer rely on the `main` ruleset, which GitHub does not enforce on this private repository's plan; the 0.x minor decision is recorded; the wiki page also covers security updates, GitHub Actions majors, a push by someone else and a merge refused for a conflict.
- 2026-11-13, verification: AC-12, the `tiptap` group and VP-7 added. After the merge, the rebased #62 (`@tiptap/markdown` 3.33.0 alone) failed `npm ci` with `ERESOLVE` against `@tiptap/core` 3.32.0, so a single Tiptap bump could never merge itself.
