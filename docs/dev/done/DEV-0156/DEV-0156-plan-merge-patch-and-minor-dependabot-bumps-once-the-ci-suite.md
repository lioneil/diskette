# Merge patch and minor Dependabot bumps once the CI suite passes

**Goal:** a GitHub Actions workflow that runs the CI suite on each patch or minor Dependabot pull request and squash-merges it when the suite passes.

**Architecture:** `ci.yml` gains a `workflow_call` trigger. A new `dependabot-merge.yml`, triggered by `pull_request`, reads the update type with `dependabot/fetch-metadata@v3`, calls `ci.yml` for patch and minor bumps, and merges with `gh pr merge --squash --match-head-commit`. A wiki page explains the rule.

**Tech stack:** GitHub Actions, `dependabot/fetch-metadata@v3` (v3.1.0, output `update-type`), the `gh` CLI on the runner, `actionlint` 1.7.12 at `~/go/bin/actionlint`.

## Global constraints

- Commit messages are a Conventional Commits subject only, with no trailer and no AI attribution of any kind.
- Source files, workflow comments and commit subjects never name the ticket code, a phase, a task, an acceptance criterion or a path under `docs/dev/`; they say what the workflow does.
- No em dash or en dash anywhere, comments included.
- Workflow files follow `.github/workflows/ci.yml`: two-space indent, a lowercase `name:`, a one-line comment above `on:` saying when it runs, `permissions` declared explicitly.
- Every value in an `if:` or a `run:` that comes from the event reaches the shell through `env:`, never interpolated into the script.
- The repository's "Allow auto-merge" setting and the `main` ruleset in `.github/rulesets/main.json` stay as they are.

## Code grounding

- Modify: `.github/workflows/ci.yml:3-5`: the header comment (`# Runs only when started by hand from the Actions tab, on Linux.`) and the `on:` block, which gains `workflow_call:` beside `workflow_dispatch:`.
- Create: `.github/workflows/dependabot-merge.yml`: runs on `pull_request`; `metadata`, `ci` and `merge` jobs.
- Create: `docs/wiki/process/dependabot.md`: which Dependabot bumps merge themselves and what to do with the rest.
- Test: `~/go/bin/actionlint .github/workflows/ci.yml .github/workflows/dependabot-merge.yml`; the workflow's runs on GitHub.

Confidence notes:

- The suite is reused through `workflow_call`, mirroring nothing in this repo yet (there is one workflow); copying the steps of `.github/workflows/ci.yml:10-62` was rejected because two copies drift. High confidence: a job with `uses: ./.github/workflows/ci.yml` runs the called workflow's jobs with the caller's event, so `actions/checkout` checks out the pull request's merge commit.
- The merge is a direct `gh pr merge --squash`: `main` has no enforced protection (the ruleset in `.github/rulesets/main.json` needs GitHub Pro on a private repository; the rulesets API answers 403), squash is the only merge method the repository settings allow, and the repo's squash commit title is the PR title with a blank message, which matches past Dependabot merges such as `6c52d05 chore(deps): bump actions/checkout from 4 to 7 (#56)`.
- Untested until GitHub runs it: the merge by the `GITHUB_TOKEN` of a Dependabot-triggered run, with the job's `contents: write` and `pull-requests: write`. The User Testing Guide's patch bump proves it.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2 | VP-1, VP-4 | Task 1, Task 2, `actionlint`, the run on #57 |
| US-2 | AC-3, AC-4, AC-11 | VP-1, VP-5 | Task 2, `actionlint`, the run on #63 |
| US-3 | AC-5, AC-6 | VP-1 | Task 2, `actionlint` and a reading of the file |
| US-4 | AC-7, AC-8 | VP-1, VP-2, VP-3 | Task 1, Task 2, the run on this branch's pull request, a hand-started `ci` run |
| US-5 | AC-9 | VP-4, VP-5 | Phase 2, the `@dependabot rebase` comments |
| US-6 | AC-10 | VP-6 | Task 3, a reading of the page |
| US-1 | AC-12 | VP-7 | Task 5, the `tiptap` group pull request #71 |

## Phase 1: The workflow and its wiki page

The workflow files and the wiki page, checked with `actionlint` and by the workflow's own run on this branch's pull request, where every job is skipped because the author is not Dependabot.

### Task 1: Let other workflows call the CI suite

**Kind:** peripheral (workflow config)
**Breaking cases:** a hand-started run from the Actions tab must still run every step, which targets losing `workflow_dispatch` while adding the new trigger.

**Files:**

- Modify: `.github/workflows/ci.yml:3-5`

**Interfaces:**

- Consumes: nothing.
- Produces: a reusable workflow at `./.github/workflows/ci.yml` with no inputs, no secrets and no outputs, callable with `uses: ./.github/workflows/ci.yml`.

- [x] **Step 1: Edit the trigger.** In `.github/workflows/ci.yml`, change line 3 to `# Runs when started by hand from the Actions tab, and from the Dependabot merge workflow, on Linux.` and add `  workflow_call:` on the line after `  workflow_dispatch:`. Change nothing else in the file.
- [x] **Step 2: Lint.** `~/go/bin/actionlint .github/workflows/ci.yml` exits 0 with no output.
- [x] **Step 3: Commit.** `git add .github/workflows/ci.yml && git commit -m "ci: let other workflows call the CI suite"`.

Covered by: `actionlint` in Step 2, and the hand-started run in this phase's Manual step 4.

### Task 2: Merge patch and minor Dependabot bumps once the suite passes

**Kind:** peripheral (workflow config; its behaviour is proven by its runs on GitHub)
**Breaking cases:** a grouped pull request (the `eslint` group) whose bumps mix minor and major must stay open, which targets reading one dependency's update type in place of the highest; a pull request opened by the repo owner must skip every job, which targets a missing author check that would run the suite, and attempt a merge, on every pull request.

**Files:**

- Create: `.github/workflows/dependabot-merge.yml`

**Interfaces:**

- Consumes: `./.github/workflows/ci.yml`, reusable with no inputs, secrets or outputs; `dependabot/fetch-metadata@v3` with output `update-type`, one of `version-update:semver-major`, `version-update:semver-minor`, `version-update:semver-patch`, the highest across a grouped pull request.
- Produces: a workflow named `dependabot-merge` with jobs `metadata`, `ci` and `merge`.

- [x] **Step 1: Write the workflow.** Create `.github/workflows/dependabot-merge.yml` in the style of `.github/workflows/ci.yml`, with exactly these decisions:
  - `name: dependabot-merge`, and a comment above `on:` saying it runs on every pull request and merges a Dependabot patch or minor bump once the CI suite passes on it.
  - `on: pull_request` with no filters.
  - Top-level `permissions: {}`.
  - Top-level `concurrency:` with `group: dependabot-merge-${{ github.event.pull_request.number }}` and `cancel-in-progress: true`.
  - Job `metadata`: `runs-on: ubuntu-latest`, `timeout-minutes: 5`, `if: github.event.pull_request.user.login == 'dependabot[bot]' && github.actor == 'dependabot[bot]'`, `permissions:` `contents: read` and `pull-requests: read`, one step `id: metadata` with `uses: dependabot/fetch-metadata@v3`, and job `outputs:` `update-type: ${{ steps.metadata.outputs.update-type }}`.
  - Job `ci`: `needs: metadata`, `if: needs.metadata.outputs.update-type == 'version-update:semver-patch' || needs.metadata.outputs.update-type == 'version-update:semver-minor'`, `permissions:` `contents: read`, `uses: ./.github/workflows/ci.yml`.
  - Job `merge`: `needs: [metadata, ci]` with no `if:` (a skipped or failed `ci` skips it), `runs-on: ubuntu-latest`, `timeout-minutes: 5`, `permissions:` `contents: write` and `pull-requests: write`, one step named `Merge` with `env:` `GH_TOKEN: ${{ github.token }}`, `PR_URL: ${{ github.event.pull_request.html_url }}`, `HEAD_SHA: ${{ github.event.pull_request.head.sha }}`, and `run: gh pr merge "$PR_URL" --squash --match-head-commit "$HEAD_SHA"`.
  - One short comment on the `merge` step saying `--match-head-commit` refuses the merge when anyone pushed after the suite started.
- [x] **Step 2: Lint.** `~/go/bin/actionlint .github/workflows/ci.yml .github/workflows/dependabot-merge.yml` exits 0 with no output.
- [x] **Step 3: Read it against the decisions.** Each bullet in Step 1 is in the file, and the file has no other job, step or permission.
- [x] **Step 4: Commit.** `git add .github/workflows/dependabot-merge.yml && git commit -m "ci: merge patch and minor Dependabot bumps once the suite passes"`.

Covered by: `actionlint` in Step 2; the run on this branch's pull request in this phase's Manual step 3; User Testing Guide Walkthrough steps 4 to 9 for the patch and major bumps.

### Task 3: Explain the rule in the wiki

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: a documentation page.

**Files:**

- Create: `docs/wiki/process/dependabot.md`

**Interfaces:**

- Consumes: `.github/dependabot.yml` (npm in `/web`, gomod in `/`, github-actions in `/`, each weekly, at most 5 open pull requests, a 7-day cooldown, the `eslint` group) and `.github/workflows/dependabot-merge.yml` from Task 2.
- Produces: the page.

- [x] **Step 1: Write the page.** Create `docs/wiki/process/dependabot.md` with a `# Dependabot` title, in the voice and layout of `docs/wiki/process/story-points.md` (short paragraphs and lists, one paragraph per source line, no hard wrap). It covers, in this order: what Dependabot updates and how often, from `.github/dependabot.yml`, that security updates arrive outside that schedule and follow the same rule, and that GitHub Actions bumps are majors in practice because the workflows reference actions by major tag; that a patch or minor bump merges itself once the CI suite passes on it, through `.github/workflows/dependabot-merge.yml`, and that a grouped pull request counts as its largest bump; that a major bump stays open with the `ci` and `merge` jobs skipped, and how to handle it (read the release notes, start `ci` by hand on the pull request's branch from the Actions tab, then merge or close it); that a bump whose suite fails stays open with the failed `ci` job, and how to handle it (read the failed step, fix it on a branch of your own or close the bump); that a push by anyone other than Dependabot stops the automatic merge until a `@dependabot rebase`; that a push during a run cancels it and starts a fresh one; that a red `merge` job most often means the bump conflicts with `main` after another bump merged, and Dependabot's own rebase starts a fresh run, so it needs action only when it repeats; and that a pull request opened before the workflow existed runs it after a `@dependabot rebase` comment.
- [x] **Step 2: Commit.** `git add docs/wiki/process/dependabot.md && git commit -m "docs: explain which Dependabot bumps merge themselves"`.

Covered by: this phase's Manual step 5.

### Testing

- [x] **Unit** · N/A: no application code changes; the workflow files are checked by `actionlint`.
- [x] **Feature** · N/A: GitHub runs the workflow; the Manual and the User Testing Guide cover its runs.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and VP-6, ticked through the `verification` skill once each Verified when holds.

##### Manual *(covers VP-1, VP-2, VP-3, VP-6)*

1. On branch `chore/DEV-0156-dependabot-merge`, run `~/go/bin/actionlint .github/workflows/ci.yml .github/workflows/dependabot-merge.yml`.
2. Expect exit 0 and no output, and a reading of `.github/workflows/dependabot-merge.yml` to find the author and actor check, the patch-or-minor check, the concurrency group with `cancel-in-progress: true`, the per-job permissions and the `--match-head-commit` merge (VP-1).
3. With the branch pushed and its pull request open, run `gh run list --workflow dependabot-merge.yml --branch chore/DEV-0156-dependabot-merge --limit 1`, then `gh run view <run id>`; expect `metadata`, `ci` and `merge` all skipped (VP-2).
4. Run `gh workflow run ci.yml --ref chore/DEV-0156-dependabot-merge`, then `gh run watch` on the new `ci` run; expect it to conclude `success` (VP-3).
5. Read `docs/wiki/process/dependabot.md`; expect every item from Task 3 Step 1 (VP-6).
6. Cleanup: nothing to undo; the runs stay in the Actions history.

## Phase 2: Try it on the open Dependabot pull requests

After the pull request is merged into `main`, the open Dependabot pull requests are rebased so the workflow runs on them. This phase needs the merge, which only the repo owner does, and posting the `@dependabot rebase` comments waits for the owner's go-ahead.

### Task 4: Rebase the open Dependabot pull requests

**Kind:** peripheral (an operation on GitHub, no file changes)
**Breaking cases:** the patch bump #57 must merge with no hand action, which targets a token or ruleset refusal of the workflow's merge; the major bump #63 must stay open, which targets the update-type check.

**Files:** none.

**Interfaces:**

- Consumes: `.github/workflows/dependabot-merge.yml` on `main`.
- Produces: nothing in the repository.

- [x] **Step 1: Rebase #57 and #63.** `gh pr comment 57 --body "@dependabot rebase"` and `gh pr comment 63 --body "@dependabot rebase"`. Dependabot answered #57 at once and ignored #63's comment, posted one second later; a second comment rebased #63.
- [x] **Step 2: Watch the runs.** `gh run list --workflow dependabot-merge.yml --limit 5`; expect #57's run to finish with `merge` succeeded and #63's with `ci` and `merge` skipped.
- [x] **Step 3: Rebase the rest.** `@dependabot rebase` on each other open Dependabot pull request listed by `gh pr list --author app/dependabot --state open`. Dependabot acted on about one command in ten minutes, so the comments went one at a time. #58 rebased itself after #57's merge and merged; #59 was replaced by the `eslint` group #69, which merged; #60, #61 and #62 each bumped one Tiptap package and failed `npm ci` with `ERESOLVE`, which Task 5 fixes.

### Task 5: Bump the Tiptap packages together

**Kind:** peripheral (Dependabot config)
**Breaking cases:** a pull request that bumps one `@tiptap/*` package alone fails `npm ci`, because each Tiptap package requires `@tiptap/core` at its own exact version; the group must bump all of them at once.

**Files:**

- Modify: `.github/dependabot.yml`: the npm entry's `groups`.
- Modify: `docs/wiki/process/dependabot.md`: the first paragraph.

- [x] **Step 1: Add the group.** `tiptap`, with the pattern `"@tiptap/*"`, beside `eslint`. The file parses as YAML with both groups.
- [x] **Step 2: Name the group in the wiki,** with the reason.
- [x] **Step 3: Merge.** Pull request #70, merged as `986ed7a`.

### Testing

- [x] **Unit** · N/A: no code.
- [x] **Feature** · N/A: no code.
- [x] **Verification** · Spec VP-4, VP-5 and VP-7, ticked once each Verified when holds.
  - AC-1: pass (VP-4, VP-7)
  - AC-2: pass (VP-4, VP-7)
  - AC-3: pass (VP-5)
  - AC-9: pass (VP-4, VP-5)
  - AC-12: pass (VP-7)

##### Manual *(covers VP-4, VP-5, VP-7)*

1. `gh pr view 57 --json state,mergedBy --jq '.state + " " + .mergedBy.login'`; expect `MERGED github-actions`.
2. `gh pr view 63 --json state --jq .state`; expect `OPEN`, and `gh pr checks 63` to list `ci` and `merge` as skipped.
3. After #70 merges, `gh pr list --author app/dependabot --state all --limit 5`; expect a `tiptap` group pull request (#71, 8 updates) merged by `github-actions` with `metadata`, `ci` and `merge` succeeded, and #60, #61 and #62 closed as superseded by it.
4. Cleanup: nothing to undo.

## User Testing Guide

*Rehearsed 2026-11-13: driven once, 2 steps corrected and re-driven. Walkthrough steps 4 to 9 need the merge and were checked for their pull request numbers, titles and versions only.*

*Needs you: Setup step 2 (merge the pull request), and the go-ahead for the `@dependabot rebase` comments in Walkthrough step 4.*

### Setup

1. The branch `chore/DEV-0156-dependabot-merge` is pushed and its pull request, #67, is open and ready for review; open it with `gh pr view 67 --web`.
2. Review #67 and squash-merge it into `main`.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6)*

1. Before merging, open the pull request's Checks tab: the `dependabot-merge` run shows `metadata`, `ci` and `merge` skipped, because you opened the pull request (US-4, VP-2).
2. In the Actions tab, open the `ci` workflow: the latest run on `chore/DEV-0156-dependabot-merge` was started by hand and passed (US-4, VP-3).
3. Read `docs/wiki/process/dependabot.md` on the pull request's Files tab (US-6, VP-6).
4. After the merge, comment `@dependabot rebase` on #57 (`modernc.org/sqlite` 1.61.0 to 1.61.1) and #63 (`vue-router` 4.6.4 to 5.4.0) (US-5).
5. Open #57's Checks tab: `dependabot-merge` runs `metadata`, then `ci` with the full suite (US-1, VP-4).
6. When `ci` passes, `merge` runs and #57 shows as merged by `github-actions` (US-1, VP-4).
7. Open #63's Checks tab: `metadata` succeeded, `ci` and `merge` are skipped, and #63 is still open (US-2, VP-5).
8. Comment `@dependabot rebase` on the other open Dependabot pull requests (#58 to #62); the patch and minor ones merge one by one as Dependabot rebases each after the previous merge. A `merge` job may show red when its bump conflicted with one merged just before; Dependabot's rebase starts a fresh run that merges it (US-1, US-5).
9. Read the commit subjects on `main`: each merged bump is one squash commit such as `chore(deps): bump modernc.org/sqlite from 1.61.0 to 1.61.1 (#57)`.

### Cleanup

1. Nothing to undo. To stop the automatic merges, delete `.github/workflows/dependabot-merge.yml` on a branch and merge it.
