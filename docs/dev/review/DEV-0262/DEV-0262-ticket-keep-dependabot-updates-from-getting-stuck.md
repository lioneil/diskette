---
title: Keep Dependabot updates from getting stuck
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 2
created: 2026-12-23T11:21:31+08:00
updated: 2026-12-28T22:04:18+08:00
sprint: SPRINT-0013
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
- [x] A run of the new workflow started by hand lists the open Dependabot pull requests older than two days in one issue, each with what it waits for.
- [x] A second run edits that issue and opens no other, and a run with nothing to list closes it.
- [x] `docs/wiki/work/dependabot.md` and `README.md` describe the groups, the up-to-date rule, the issue and the way to bring an update up to date.

### Amendments

- 2026-12-26, design: a package that matches two groups goes to both when their `update-types` do not overlap, and the version decides which group takes it (`should_skip_due_to_specificity?` in `updater/lib/dependabot/dependency_group_engine.rb` and `allow_grouping?` in `updater/lib/dependabot/updater/semver_grouping_rules.rb` of `dependabot/dependabot-core`, read at `b6ba589`). GitHub's documentation says only that the first matching group wins. The npm entry therefore has `minor-and-patch` for every package, and `eslint` and `tiptap` keep their patterns for major updates only. ESLint stays a group for its majors, as it is today.
- 2026-12-26, design: a package with a newer major gets the major pull request only, so its minor updates wait until the major is merged or ignored (`allow_grouping?` compares with the latest version). It works this way without groups as well.
- 2026-12-26, design: the new workflow also takes `checks: read`, which it needs to name a failed check.
- 2026-12-26, design: a push by anyone but Dependabot turns auto-merge off, confirmed in the `disable` job's condition (`github.actor != 'dependabot[bot]'`). The Update branch button is such a push, so the documentation offers the comment only.
- 2026-12-26, review: a run comments on the open issue when a pull request joins its list. An open major keeps the issue open, and an edit alone sends no notification, so a minor update that got stuck later would go unnoticed.
- 2026-12-26, review: Dependabot proposes no Go major from v2 up, because the module path changes (dependabot-core issue 2213). An open grouped pull request may also hold back other updates of the packages it covers, depending on a flag GitHub sets (`update_types_may_reject?` in `updater/lib/dependabot/dependency_snapshot.rb`). `docs/wiki/work/dependabot.md` says both.
- 2026-12-26, design: Done when 1 is proven by the first Dependabot run after the merge.
- 2026-12-26, review: Done when 2 and 3 are proven by runs started by hand after the merge, because GitHub starts a workflow by hand only when it is on `main`. The script was run locally first, with its writes to GitHub intercepted: it opened, edited, commented on and closed the issue as described.
- 2026-12-26, first run: Dependabot opened one npm pull request with 17 minor and patch updates (#203) and a separate one for TypeScript 7 (#204). #203 failed the type check, because `vue-tsc` 3.4 misreads a model declared with `default: undefined`, so `ControlSelection.vue` leaves that default out. #204 fails because `vue-tsc` 3.4.4 cannot load TypeScript 7, so the npm entry ignores TypeScript 7 and later.
- 2026-12-27, runs by hand: the first run opened issue #214 with #197 and its two reasons, behind `main` and auto-merge off (run 52065954178). The second updated the same issue (run 52066069506). #197 was then closed in favor of DEV-0293, and the third run closed the issue (run 52066173319). Done when 1 still waits for the next weekly Dependabot run.
