# Dependabot

Dependabot opens version-update pull requests weekly for three ecosystems: npm in `/web`, Go modules in `/`, and GitHub Actions in `/`. Each ecosystem has at most 5 open pull requests, waits 7 days after a release before proposing it (the cooldown), and the ESLint packages in `/web` arrive together as one `eslint` group. The Tiptap packages in `/web` arrive together as one `tiptap` group: each `@tiptap/*` package requires `@tiptap/core` at its own exact version, so a pull request that bumps one of them alone fails `npm ci`. Security updates arrive outside the weekly schedule, the 7-day cooldown and the 5 pull request limit, and follow the same merge rule as version updates. GitHub Actions bumps are majors in practice, because the workflows reference actions by major tag (`actions/checkout@v7`), so they always wait for review. The settings are in `.github/dependabot.yml`.

## Patch and minor bumps merge themselves

The `dependabot-merge` workflow (`.github/workflows/dependabot-merge.yml`) runs on every pull request and acts only on those Dependabot opened. When the bump is a patch or a minor, it runs the CI suite on the pull request and squash-merges it once the suite passes. A grouped pull request counts as its largest bump: an `eslint` group with one major bump among its minors is a major.

The workflow acts only while Dependabot made the latest push. A commit anyone else pushes onto a Dependabot branch skips every job and the pull request waits for review; a `@dependabot rebase` comment hands it back to the workflow.

## Major bumps stay open

A major bump runs the `metadata` job only. The `ci` and `merge` jobs are skipped, so the pull request waits for you:

- Read the release notes for breaking changes.
- Start `ci` by hand on the pull request's branch from the Actions tab.
- Merge the pull request when the suite passes, or close it.

## Failed suites stay open

When the suite fails on a patch or minor bump, the `ci` job fails, the `merge` job is skipped and the pull request stays open:

- Read the failed step in the `ci` job.
- Fix the cause on a branch of your own, or close the bump.

## Refused merges

A push to the pull request cancels the run in progress and starts a fresh one.

The usual refusal is a conflict: when another bump merges first and both changed `web/package.json` or `web/package-lock.json`, the `merge` job fails red because the pull request no longer merges cleanly. Dependabot rebases the conflicting pull request by itself, and that push starts a fresh run that merges it. A red `merge` job needs action only when it repeats after Dependabot's rebase.

`--match-head-commit` also refuses a merge when the head moved after the suite started, which a push normally prevents by cancelling the run first.

## Pull requests opened before the workflow

A pull request opened before the workflow existed has no run. Comment `@dependabot rebase` on it, and the push that follows runs the workflow.
