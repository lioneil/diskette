# Dependabot

Dependabot opens version updates weekly for three ecosystems: npm in `/web`, Go modules in `/`, and GitHub Actions in `/`. It proposes a release 7 days after it is published (the cooldown), and keeps at most 5 version-update pull requests open for each ecosystem. The settings are in `.github/dependabot.yml`.

Security updates ignore the schedule, the cooldown, the limit of 5 and the groups. They follow the same merge rule as version updates.

## Groups

| Ecosystem | Minor and patch updates | Major updates |
|---|---|---|
| npm | One pull request, `minor-and-patch` | One for each package, except the `eslint` and `tiptap` groups |
| Go modules | One pull request, `minor-and-patch` | None from v2 up: check these by hand |
| GitHub Actions | One for each action | One for each action |

- The Tiptap packages move together on a major update, because each `@tiptap/*` package requires `@tiptap/core` at its own exact version. A pull request that updates one of them alone fails `npm ci`.
- Dependabot compares a package with its latest version. A package with a new major gets the major pull request only, and its minor updates wait until that one is merged or the major is ignored.
- TypeScript 7 and later are ignored, because `vue-tsc`, which runs the type check, crashes with them. Remove the `ignore` entry in `.github/dependabot.yml` when a stable `vue-tsc` supports TypeScript 7.
- A Go module changes its path on a major update from v2 up (`github.com/godbus/dbus/v5` becomes `/v6`), and Dependabot looks for versions under the current path only.
- While a grouped pull request is open, Dependabot may hold back the other updates of the packages it covers, majors included. Merge or close a grouped pull request that stays open.
- The trade-off of a group is that one package that fails the checks holds back the rest. Fix the cause, or add the package to the group's `exclude-patterns` so that it gets its own pull request.
- GitHub Actions updates are majors in practice, because the workflows name actions by major tag (`actions/checkout@v7`).

## Minor and patch updates merge themselves

The `dependabot-merge` workflow turns on auto-merge for a minor or patch update, and GitHub squash-merges the pull request when the required checks pass and it is up to date with `main`. A grouped pull request counts as its largest update.

The workflow acts only on Dependabot's own pushes. A commit from anyone else turns auto-merge off, and the pull request then waits for a review.

## Bring a pull request up to date

`main` takes a pull request only when it is up to date, so each merge puts the other open pull requests behind. Dependabot rebases by itself when there is a conflict, and stops doing so once the pull request has been open for 30 days. A pull request that is behind with no conflict can stay open with every check green, until someone comments on it:

```
@dependabot rebase
```

Do not use the Update branch button on a minor or patch update. It pushes a commit under your name, which turns auto-merge off and stops Dependabot from rebasing the pull request. This comment puts the pull request back as Dependabot made it, and auto-merge turns on again:

```
@dependabot recreate
```

## The issue that lists waiting updates

The `dependabot-waiting` workflow runs daily and can be started by hand from the Actions tab. It lists every Dependabot pull request open for more than two days in one issue, "Dependabot pull requests waiting to merge", assigned to the repository's owner. Each run edits that issue, comments on it when a pull request joins the list, and closes it when the list is empty.

| The pull request waits for | What to do |
|---|---|
| A rebase | Comment `@dependabot rebase` on it. |
| A fix for a failed check | Read the failed step. Fix the cause on a branch of your own, then comment `@dependabot rebase`, or close the update. |
| A check that has not finished | Open the check. One that stays queued may need a new run. |
| A review | Read the release notes for breaking changes, then merge the pull request when the checks pass, or close it. This is the normal state of a major update. A minor or patch update waits here when someone else pushed to it: comment `@dependabot recreate` on it. |
