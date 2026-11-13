# Dependabot

Dependabot opens version-update pull requests weekly for three ecosystems: npm in `/web`, Go modules in `/`, and GitHub Actions in `/`. Each ecosystem has at most 5 open pull requests, waits 7 days after a release before proposing it (the cooldown), and the ESLint packages in `/web` arrive together as one `eslint` group. The settings are in `.github/dependabot.yml`.

## Patch and minor bumps merge themselves

The `dependabot-merge` workflow (`.github/workflows/dependabot-merge.yml`) runs on every pull request and acts only on those Dependabot opened. When the bump is a patch or a minor, it runs the CI suite on the pull request and squash-merges it once the suite passes. A grouped pull request counts as its largest bump: an `eslint` group with one major bump among its minors is a major.

## Major bumps stay open

A major bump runs the `metadata` job only. The `ci` and `merge` jobs are skipped, so the pull request waits for you:

- Read the release notes for breaking changes.
- Start `ci` by hand on the pull request's branch from the Actions tab.
- Merge the pull request when the suite passes, or close it.

## Failed suites stay open

When the suite fails on a patch or minor bump, the `ci` job fails, the `merge` job is skipped and the pull request stays open:

- Read the failed step in the `ci` job.
- Fix the cause on a branch of your own, or close the bump.

## Pushes during a run

A push to the pull request cancels the run in progress. The merge is refused when the pull request's head moved after the suite started. Dependabot's next rebase pushes a new head and runs the suite again.

## Pull requests opened before the workflow

A pull request opened before the workflow existed has no run. Comment `@dependabot rebase` on it, and the push that follows runs the workflow.
