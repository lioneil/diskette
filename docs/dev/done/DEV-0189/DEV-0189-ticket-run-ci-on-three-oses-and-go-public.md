---
title: Run CI on three OSes and go public
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 8
parent: DEV-0173
created: 2026-11-26T19:20:46+08:00
updated: 2026-12-15T10:39:59+08:00
links: {blocks: [DEV-0190]}
rank: 24366
sprint: SPRINT-0009
resolved: 2026-12-15T10:39:59+08:00
---

### Summary

License the code, run CI on Linux, macOS and Windows for every pull request, require those checks on `main`, and make the repository public. The repository has no `LICENSE` file, and `.github/workflows/ci.yml` runs only on `workflow_dispatch` and `workflow_call`, on `ubuntu-latest`, because the private repository's Actions minutes ran out; public repositories run Actions without that limit. This is item 3 of DEV-0173.

### Impact

- The code becomes readable and usable by anyone, under the license chosen below.
- Every branch push and pull request runs the Go checks on three operating systems, so a Windows-only or macOS-only break shows before the merge instead of in a release.
- `main` refuses a merge until the checks pass, for every contributor and for Dependabot's auto-merge (`.github/workflows/dependabot-merge.yml`).
- DEV-0190's six-platform smoke job needs public-only arm runners, and its archives include `LICENSE`, so this ticket goes first.

### Approach

- License: add `LICENSE` with the unmodified text of the license the user picks before the build (GPL-3.0-or-later is recommended; every Go and npm dependency checked is MIT, BSD or Apache-2.0, which GPL-3.0 accepts), with the copyright line the user gives, and a `License` section to `README.md` with one line naming it. No per-file headers, since the root `LICENSE` covers the repository.
- Third-party check before the flip: confirm every Go dependency in `go.mod` and every npm dependency in `web/package-lock.json` is compatible with the chosen license, and that the fonts, icons and illustrations in `web/` carry licenses that allow redistribution. Record the result as a table in a wiki page, `docs/wiki/work/third-party-licenses.md`. DEV-0070 already cleared the npm audit findings.
- History check before the flip: run a secret scan over all commits (`gitleaks detect` or `trufflehog git file://.`) and read the result. The repository has 541 commits and a `.env` entry in `.gitignore`, and anything found is removed from history or rotated before the repository is public.
- CI workflow: change `ci.yml` to run on `pull_request` and `workflow_dispatch` only, with `concurrency` keyed on the workflow and ref and `cancel-in-progress: true`. Split it into two jobs:
  - `web`, on `ubuntu-latest`: `npm ci`, lint, lint rule specs, unit tests and `npm run build`, then uploads `web/dist` as an artifact. `web/embed.go` embeds `all:dist`, so the Go jobs need it.
  - `test`, a matrix over `ubuntu-latest`, `macos-latest` and `windows-latest`, named `test (${{ matrix.os }})`, with `needs: web`: downloads the `web/dist` artifact, then `gofmt`, `go vet ./...`, `go test ./...` and `go build -o dist/ ./cmd/diskette`. The jobs keep `shell: bash`, so the existing format step runs on Windows through Git Bash. `.gitattributes` has `* text=auto eol=lf`, so checkouts on Windows keep LF endings.
- Expect Windows and macOS to expose failures the Linux run never saw (path separators in tests, file locking in `github.com/gofrs/flock`, the `testscript` scripts). Fix each in this ticket; a test that cannot run on an OS is skipped with a stated reason and a ticket for it.
- Required checks: add a `required_status_checks` rule to `.github/rulesets/main.json` with `strict_required_status_checks_policy` true and the contexts `test (ubuntu-latest)`, `test (macos-latest)` and `test (windows-latest)`, plus `web`, because a matrix job that `needs` a failed job is skipped and a skipped required check counts as passing:

  ```
  {
    "type": "required_status_checks",
    "parameters": {
      "strict_required_status_checks_policy": true,
      "required_status_checks": [
        { "context": "web" },
        { "context": "test (ubuntu-latest)" },
        { "context": "test (macos-latest)" },
        { "context": "test (windows-latest)" }
      ]
    }
  }
  ```

- Dependabot: `dependabot-merge.yml` calls `ci.yml` through `workflow_call` and then runs `gh pr merge`. With CI also on `pull_request`, that call would run the suite twice on each Dependabot pull request, so the `ci` job is dropped and `merge` waits for the required checks with `gh pr merge --auto`.
- Order of the public flip, changed by the user on 2026-12-15: run the secret scan and the third-party check first, and the user then makes the repository public. The three-system CI work follows on the public repository, where Actions minutes are free (a private repository bills macOS at 10x and Windows at 2x), and the ruleset is applied once the four checks pass. Rulesets cannot be read or applied on the free plan while the repository is private (`gh api repos/lioneil/diskette/rulesets` answers 403). The flip and the ruleset need the user's go-ahead and an admin token.
- README badges, added by the user on 2026-12-15: a status badge for `ci.yml` on `main` joins the badge row, and the `local-first | markdown in git` badge is removed.
- Auto-merge is off in the repository settings (`allow_auto_merge` is false), and `gh pr merge --auto` in `dependabot-merge.yml` needs it on: turning it on needs the user's go-ahead.

### Done when

- [x] `LICENSE` exists in the repository root with the license text, the README names it, and GitHub shows the license badge on the repository page.
- [x] `docs/wiki/work/third-party-licenses.md` lists every Go and npm dependency and every font and icon source with its license, and none conflicts with the chosen license.
- [x] A secret scan of the full history reports no findings, or each finding is resolved and noted in the pull request.
- [x] A pull request starts `ci.yml` on all three systems, a second push to the same pull request cancels the first run, and a push to `main` starts nothing.
- [x] The pre-push hook refuses a direct push to `main` that changes anything outside `docs/`, `.diskette/` and the Markdown files at the root, and refuses any push while `diskette check` finds a problem; the ruleset lets admins push to `main` directly.
- [x] On the same commit, `web`, `test (ubuntu-latest)`, `test (macos-latest)` and `test (windows-latest)` all pass: the Actions run shows four green checks.
- [x] `.github/rulesets/main.json` holds the `required_status_checks` rule above, the ruleset is applied, and a pull request with a failing check shows the merge button blocked.
- [ ] A Dependabot patch pull request that is up to date with `main` still merges on its own after the checks pass, and one left behind by its batch merges after Update branch or `@dependabot rebase` (watched once, or shown on the next Dependabot run); the README's Development section records that step.
- [x] The repository's visibility is Public, and a signed-out browser opens `https://github.com/lioneil/diskette` and reads the README and the `LICENSE`.
- [x] The README shows no CI badge, since nothing runs on `main`, and the `local-first | markdown in git` badge is gone.

### Amendments

- 2026-12-15, implementation: Done when item 4 changed from "A push to any branch and a pull request each start `ci.yml`, and a second push to the same branch cancels the first run" to "A pull request and a push to `main` each start `ci.yml`, and a second push to the same pull request cancels the first run". With `push` on every branch, each commit on a pull request ran the whole matrix twice, once per event; the user chose to run `push` on `main` only. `workflow_call` is dropped as well, since the Dependabot workflow no longer calls `ci.yml`.
- 2026-12-15, implementation: Done when item 4 changed again, to "A pull request starts `ci.yml` on all three systems, a second push to the same pull request cancels the first run, and a push to `main` starts nothing", and an item added for the pre-push hook and the ruleset's bypass. The user's rule: the checks run before a merge, so nothing repeats them on `main`; a direct push to `main` is allowed only for documentation, which CI never checks. A ruleset cannot limit a push by path on one branch, so the hook enforces it, and the admin bypass is `always` so the owner's documentation pushes are accepted. Points raised from 5 to 8 for the Windows fixes and the hook.
- 2026-12-15, review: Done when item 7 changed from "A Dependabot patch pull request still merges on its own after the checks pass" to the wording above. The ruleset keeps the strict up-to-date rule, so only the first update of a batch merges with no click; the user chose to keep it. Done when item 9 changed from "The README's badge row shows the `ci.yml` status for `main`" to "The README shows no CI badge, since nothing runs on `main`": with CI on pull requests only, the badge would show a run from 2026-10-28 forever, and the user chose to remove it. DEV-0190 adds a latest-release badge.
