---
title: Merge patch and minor Dependabot bumps once the CI suite passes
type: task
priority: Medium
reporter: lioneil
points: 3
created: 2026-11-13T10:59:47+08:00
updated: 2026-11-13T23:08:38+08:00
resolved: 2026-11-13T23:08:38+08:00
rank: 150528
---

### Summary

Add a GitHub Actions workflow that runs the full CI suite on each Dependabot pull request with a patch or minor version bump, and squash-merges the pull request when the suite passes. Major bumps, and bumps whose suite fails, stay open for review. `ci.yml` becomes callable from the new workflow and still runs by hand for every other pull request.

### Impact

Seven Dependabot pull requests are open, and each one waits for a hand-started CI run and a manual merge. Every bump to `web/package-lock.json` that waits also conflicts with the next one merged, so routine bumps cost review time out of proportion to their risk.

### Approach

- `ci.yml` gains a `workflow_call` trigger, and its header comment says it runs by hand and from the Dependabot merge workflow.
- A new `.github/workflows/dependabot-merge.yml` runs on `pull_request`, with `permissions: {}` at the top and one concurrency group per pull request that cancels the run in progress.
- Its `metadata` job runs only when the pull request's author and the latest push are both `dependabot[bot]`, and reads the update type with `dependabot/fetch-metadata`.
- Its `ci` job calls `./.github/workflows/ci.yml` when the update type is `version-update:semver-patch` or `version-update:semver-minor`.
- Its `merge` job runs `gh pr merge --squash --match-head-commit` with the head commit the suite tested, so a push during the run makes the merge fail instead of merging untested code.
- The repository's "Allow auto-merge" setting stays off: `main` requires no status check and squash is the only merge method allowed, so the workflow merges directly once the suite passes.
- `docs/wiki/process/dependabot.md` explains which bumps merge themselves and what to do with the rest.
- After the merge, `@dependabot rebase` comments on the open Dependabot pull requests (with the user's go-ahead) run the new workflow on them.
- The npm entry in `.github/dependabot.yml` gains a `tiptap` group (`@tiptap/*`): each Tiptap package requires `@tiptap/core` at its own exact version, so a pull request that bumps one of them alone fails `npm ci`.

### Done when

- [x] `actionlint` reports no problem in `.github/workflows/ci.yml` or `.github/workflows/dependabot-merge.yml`.
- [x] On this branch's own pull request, the Dependabot merge workflow runs and its jobs are skipped, because the author is not Dependabot.
- [x] `ci.yml` still runs from the Actions tab by hand.
- [x] After the merge, a patch bump (#57, `modernc.org/sqlite` 1.61.0 to 1.61.1) merges itself once the suite passes on it.
- [x] After the merge, a major bump (#63, `vue-router` 4.6.4 to 5.4.0) stays open with its `ci` and `merge` jobs skipped.
- [x] `docs/wiki/process/dependabot.md` says which bumps merge themselves and how to handle a major or a failing bump.
- [x] After the `tiptap` group merges, one Tiptap group pull request replaces #60, #61 and #62 and merges itself once the suite passes on it.
