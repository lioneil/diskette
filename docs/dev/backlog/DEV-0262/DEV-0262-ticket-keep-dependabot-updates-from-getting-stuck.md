---
title: Keep Dependabot updates from getting stuck
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 2
created: 2026-12-23T11:21:31+08:00
updated: 2026-12-24T01:13:38+08:00
sprint: SPRINT-0011
rank: 19358
---

### Summary

The weekly minor and patch updates arrive as one pull request for the web packages and one for the Go modules, so they stop falling behind each other. A daily workflow lists every Dependabot pull request that has been open for more than two days in one GitHub issue, with the reason it waits, and closes the issue when none is left.

### Impact

- On 2026-12-17 Dependabot opened nine pull requests. Three Go updates merged, one was closed, and #157, #159, #160 and #161 were still open on 2026-12-23 with every check green and auto-merge on.
- `main` takes a pull request only when it is up to date (`strict_required_status_checks_policy` in `.github/rulesets/main-pull-requests.json`). Each merge puts the other open pull requests behind, and nothing updates them: Dependabot rebases by itself on a conflict, and these had none.
- Those four and #162, a major update of stylelint, fill the npm limit of 5 open pull requests (`open-pull-requests-limit` in `.github/dependabot.yml`), so Dependabot opens no further version update for the web packages. Security updates are exempt from the limit.
- Nothing reports it, because no check fails.

### Approach

- `.github/dependabot.yml`: one group for minor and patch updates in the npm entry and one in the Go entry, with `update-types`. Major updates stay outside these groups, so one major does not hold back the rest. The `@tiptap/*` packages still have to move together on a major update, because each requires `@tiptap/core` at its own exact version. Check in GitHub's documentation how a package that matches two groups is assigned.
- The trade-off of a group: one package that fails the checks holds back its whole group until it is fixed or excluded.
- A new scheduled workflow, daily and startable by hand, with `issues: write` and `pull-requests: read` only. It finds the open Dependabot pull requests older than two days and writes one issue: number, title and what each waits for (behind `main`, a conflict, a failed check, or a review for a major update). It edits the same issue on each run, assigns it to the maintainer so GitHub sends a notification, and closes it when the list is empty.
- A group can still fall behind when another pull request merges first. The issue reports that case, and the fix is a `@dependabot rebase` comment. The workflow does not post the comment itself: whether Dependabot accepts one from the workflow's own token is unproven.
- Documentation:
  - `docs/wiki/work/dependabot.md` describes the older merge job, which ran the CI suite itself. Rewrite it for auto-merge, the up-to-date rule, the groups and the issue.
  - `README.md` offers the Update branch button as a way to bring an update up to date. By the `disable` job's condition in `.github/workflows/dependabot-merge.yml`, a push by anyone but Dependabot turns auto-merge off. Confirm it, and keep only the comment if it holds.

### Done when

- [ ] The next weekly run opens at most one minor and patch pull request for the web packages and one for the Go modules, and each merges by itself when its checks pass and it is up to date.
- [ ] A run of the new workflow started by hand lists the open Dependabot pull requests older than two days in one issue, each with what it waits for.
- [ ] A second run edits that issue and opens no other, and a run with nothing to list closes it.
- [ ] `docs/wiki/work/dependabot.md` and `README.md` describe the groups, the up-to-date rule, the issue and the way to bring an update up to date.
