# Team file and opt-in emails: Implementation Plan

**Code:** DEV-0012 · **Date:** 2026-10-28 · **Spec:** [DEV-0012-spec-team-file-and-opt-in-emails.md](DEV-0012-spec-team-file-and-opt-in-emails.md)

**Goal:** Move the team from `.diskette/config.yml` to `.diskette/team.yml`, write emails only on `team add --email`, let `whoami` match by git name, and take this repo's team and its owner's email out of git.

**Architecture:** `config` owns both files: `Load` reads `config.yml` then `team.yml`, `AddMember` edits `team.yml` through the node API, `InitAt` writes `team.yml`. `domain.Me` gains the name match and `checkHandle` the empty-team hint. One review covers the whole change at the end.

## Global constraints

- Repo `/home/user/diskette`, branch `feat/DEV-0011-health-and-import`. Commit as `git -c user.name="John Lioneil Dionisio" -c user.email=<your email> commit -m "<subject>"`, subject line only, Conventional Commits, no body, no trailer, no AI attribution.
- Source, comments, test names and commits that touch source never mention ticket codes, tasks, specs or plans. Fixture key `ABC`, fixture people `ada`/Ada Lovelace. No em or en dashes.
- TDD; real temp directories and git; before every commit `gofmt -l .` prints nothing, `go vet ./...` exits 0, `go test -count=1 ./...` passes.

## Code grounding

- Modify: `internal/config/config.go`: `Config.Team` gets `yaml:"-"`; `TeamFile = ".diskette/team.yml"`; `Load` reads it and refuses `team:` in `config.yml`; `Validate`'s team messages name `team.yml`; `AddMember` (around line 339) edits `team.yml`; `InitAt` writes `team.yml`; `gitUser` drops the email.
- Modify: `internal/config/config_test.go`: the init, `AddMember` and validation tests.
- Modify: `internal/domain/team.go:30-49`: `Me` matches by name; `internal/domain/validate.go:47-60`: empty-team hint.
- Modify: `internal/domain/domain_test.go`, `cmd/diskette/testdata/content.txtar` and any script that greps `config.yml` for the team.
- Modify (this repo): `.diskette/config.yml`, `.git/info/exclude` (untracked), `CLAUDE.md`, the DEV-0001 spec and plan, and the DEV-0008 to DEV-0011 plans' commit commands.

Reuse and confidence: `AddMember`'s node editing (`internal/config/config.go:339`) already appends a member while keeping comments and flow style; it moves from the `team:` value of `config.yml` to the root sequence of `team.yml`. `Me` keeps its shape (`internal/domain/team.go:30`) with one more loop. Rejected: a `team:` fallback read from `config.yml`, which would let the email stay in a committed file without notice.

## Phase 1: Team file and opt-in emails

### Task 1: `team.yml` in config

- [ ] **Step 1: Failing tests** in `internal/config/config_test.go`: `Init` in a repo with `user.email ada@example.com` and `user.name "Ada Lovelace"` writes `.diskette/team.yml` reading exactly `- handle: ada\n  name: Ada Lovelace\n`, `config.yml` without `team:`, and `cfg.Team` with that one member; `Load` with no `team.yml` gives an empty team; `Load` of a `config.yml` holding `team:` fails with `fail.Validation` and a message containing `team.yml`; `AddMember` on a project with no `team.yml` creates it, and a second `AddMember` keeps a `# the people` comment written by hand on the first line. Rewrite the existing `AddMember` and validation tests to use `team.yml` (a list at the root, such as `- {handle: ada, name: Ada Lovelace}\n`).
- [ ] **Step 2: Run, watch them fail:** `go test -count=1 ./internal/config/`.
- [ ] **Step 3: Implement.** `Team []Member \`yaml:"-"\``; `const TeamFile = ".diskette/team.yml"`. In `Load`, before `yaml.Unmarshal` into `Config`, decode into a `map[string]yaml.Node` (or check the root mapping keys) and refuse a `team` key with `fail.New(fail.Validation, "config.yml team: the team lives in .diskette/team.yml", "move the team: list to .diskette/team.yml")`; then read `team.yml` (a missing file leaves the team empty; any other read error is returned; a non-list is `fail.Validation` `team.yml is not a YAML list`) into `c.Team` before `Validate`. In `Validate`, team errors read `team.yml: <handle> is not a valid handle` and `team.yml: <handle> appears twice`. `AddMember` reads `team.yml` (missing means an empty sequence node), appends to the root sequence with the existing style handling, and writes it with `store.Write`. `InitAt` writes `team.yml` from `gitUser(dir)` only when it returns a member, and `gitUser` sets no `Email`.
- [ ] **Step 4: Run, watch them pass.** Commit `feat(config): keep the team in team.yml and write emails only on request`.

### Task 2: Who am I, and the empty team

- [ ] **Step 1: Failing tests** in `internal/domain/domain_test.go`: with a team holding `ada`/Ada Lovelace and no email, git `user.name` `Ada Lovelace` and no `local.yml`, `Me` returns `ada` with source `git`; with an empty team (`team.yml` removed), `Create` with `Assignee: "ada"` fails with the hint `run diskette team add HANDLE`, and `List` still works. Use the existing `setup` helper and its `GitEmail` hook; add a `GitName func() string` field on `Service` beside `GitEmail` (set in `Open` from `git config user.name`), so tests can set it.
- [ ] **Step 2: Run, watch them fail:** `go test -count=1 ./internal/domain/`.
- [ ] **Step 3: Implement.** In `Me`, after the email loop (which skips members with no email), loop the team for `strings.EqualFold(m.Name, s.GitName())` when the git name is not empty. In `checkHandle`, when `len(s.cfg.Team) == 0`, the hint is `run diskette team add HANDLE`.
- [ ] **Step 4: Run, watch them pass,** then update every testscript in `cmd/diskette/testdata/` that reads the team from `config.yml` (for example `grep 'kind: agent' .diskette/config.yml` in `content.txtar` becomes `.diskette/team.yml`) and check that `whoami` still prints `ada (Ada Lovelace)` with source `git` in `content.txtar` (the scripts set `user.name 'Ada Lovelace'`). Run `go test -count=1 ./...`. Commit `feat(domain): find the clone's handle by git name and point an empty team at team add`.

### Task 3: This repo

- [ ] **Step 1:** `printf '.diskette/team.yml\n' >> .git/info/exclude`; remove the `team:` block from `.diskette/config.yml`; write `.diskette/team.yml` as `- handle: lioneil\n  name: John Lioneil Dionisio\n`; `diskette whoami lioneil`.
- [ ] **Step 2:** add to `CLAUDE.md` a `## Team` section: this repo keeps `.diskette/team.yml` out of git; in a fresh clone run `printf '.diskette/team.yml\n' >> .git/info/exclude`, `diskette team add lioneil --name "John Lioneil Dionisio"` and `diskette whoami lioneil`.
- [ ] **Step 3:** replace the owner's email in the tracked docs: the DEV-0001 spec's config example and team paragraph describe `.diskette/team.yml` with `lioneil` and no email; every plan's commit command reads `-c user.email=<your email>`. `git grep -c 'john.dionisio1@gmail.com'` prints nothing.
- [ ] **Step 4:** `diskette check` prints `no problems`. Commit `docs: keep this repo's team out of git and drop the owner's email`.

### Testing

- [ ] **Unit** · `internal/config/config_test.go`: `team.yml` written by init without an email, missing file, `team:` refused, `AddMember` creating the file and keeping a comment. `internal/domain/domain_test.go`: `Me` by git name, empty-team hint.
- [ ] **Feature** · `cmd/diskette/testdata/content.txtar`: `team add` and `team list` on `team.yml`, `whoami` from git.
- [ ] **Verification** · Spec VP-1 to VP-4. Tick only after Verified when holds.

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

1. Build: `cd /home/user/diskette && go build -o /tmp/team-manual/diskette ./cmd/diskette && D=/tmp/team-manual/diskette`.
2. `rm -rf /tmp/team-try && mkdir /tmp/team-try && cd /tmp/team-try && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && $D init --key ABC && cat .diskette/team.yml && grep -c team .diskette/config.yml; $D whoami --json`. Expect `- handle: ada` and `  name: Ada Lovelace` with no `email`, `0`, and `"handle":"ada"` with `"source":"git"`.
3. `rm .diskette/team.yml && $D new 'Cache the config' && $D list && $D new 'Fix it' --assignee ada; echo "exit $?"`. Expect the ticket listed, then `hint: run diskette team add HANDLE` and `exit 2`.
4. `printf 'team:\n  - {handle: ada, name: Ada}\n' >> .diskette/config.yml && $D list; echo "exit $?"`. Expect an error naming `team.yml` and `exit 2`.
5. `cd /home/user/diskette && git ls-files .diskette && git check-ignore -q .diskette/team.yml && echo excluded && $D whoami && git grep -c 'john.dionisio1@gmail.com'; echo "grep exit $?"`. Expect no `team.yml` in the list, `excluded`, `lioneil (John Lioneil Dionisio)`, and `grep exit 1`.
6. `test -z "$(gofmt -l .)" && go vet ./... && go test -count=1 ./... 2>&1 | grep -v '^ok'`. Expect only the `internal/api [no test files]` line.
7. Cleanup: `rm -rf /tmp/team-try /tmp/team-manual`.

## User Testing Guide

The Manual above is the guide: steps 2 to 5 run the feature end to end on a new project and on this repo.
