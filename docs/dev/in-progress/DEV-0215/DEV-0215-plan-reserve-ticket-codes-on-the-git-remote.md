# Reserve ticket codes on the git remote

**Goal:** every new ticket code is reserved on the git remote through `refs/diskette/sequence`, filing falls back with a warning when the remote is out of reach, and a merge driver resolves `.diskette/sequence` to the larger counter of each key.

**Architecture:** a new package, `internal/gitseq`, holds every git call: detecting the remote, reserving a number through a fetch, a commit and a fast-forward push, and installing the merge driver. `mint` in `internal/domain/create.go` calls it and returns a warning that `api.Ticket` carries to the CLI, MCP, API and web board. A hidden CLI command, `diskette sequence`, is the merge driver; `diskette init` and the doctor's fix set it up.

**Tech stack:** Go with `os/exec` running the `git` binary (git 2.54.0 on the dev machine), cobra for the CLI, Vue 3 and Vitest for the web board.

## Global constraints

- Every git call shares one deadline per reservation, 10 s by default, runs with `GIT_TERMINAL_PROMPT=0` and no stdin, and sets `GIT_AUTHOR_NAME`, `GIT_AUTHOR_EMAIL`, `GIT_COMMITTER_NAME` and `GIT_COMMITTER_EMAIL` to `diskette` and `diskette@invalid`.
- Tests use real git against a bare repository in `t.TempDir()`, with no mocks of git.
- A project outside git, with no remote, or with `sequence.remote: off` makes no fetch and no push and returns no warning.
- Nothing writes `.git/config` except `diskette init` and `diskette doctor --fix`.
- Never run `git config --global` or `--system`, in code or in tests.
- Commit subjects follow Conventional Commits and describe the code; no ticket codes, phase or task labels in source, tests or commit messages.
- No em dash or en dash anywhere, code comments included.
- Every Go function added carries a doc comment in the style of the file it joins.

## Code grounding

- Create: `internal/gitseq/gitseq.go`: `Remote`, `Detect`, `Reserve` and the private `git` runner.
  - Reuse: `GitDates` in `internal/store/git.go` runs `git` with `exec.Command` and `cmd.Dir`; the runner follows it, adding `exec.CommandContext` for the deadline. `gitConfig` in `internal/config/config.go` reads one config value the same way. No existing code fetches or pushes, so the package is new.
  - Tests: `internal/gitseq/gitseq_test.go`, new, core.
  - Layers: server only. The CLI, MCP, API and web reach it through `mint`.
- Create: `internal/gitseq/driver.go`: `InstallDriver`, `DriverProblems`, `MergeSequence`.
  - Reuse: `ensureLine` in `internal/config/config.go` adds a line to a file once; `InstallDriver` needs the same for `.gitattributes`. It is private to `config`, so `gitseq` gets its own small copy (two packages, one 15-line helper; exporting it from `config` would make `gitseq` depend on `config` for a file helper).
  - Tests: `internal/gitseq/driver_test.go`, new, core.
  - Layers: server only; reached through `diskette init`, `diskette doctor` and `diskette sequence`.
- Modify: `internal/store/sequence.go`: split `ReadSequence` into `ParseSequence(data []byte, name, defaultKey string)` and the file read, and `WriteSequence` into `FormatSequence(defaultKey string, order []string, counters map[string]int) []byte` and the file write. Behaviour unchanged.
  - Shared defaults: callers of `ReadSequence` and `WriteSequence` (`mint` in `internal/domain/create.go`, `sequence` in `internal/importer/importer.go`, `raise` in `internal/health/fix.go`, `sequence` in `internal/health/health.go`) keep their signatures.
  - Tests: `internal/store/store_test.go`, extended, core.
- Modify: `internal/config/config.go`: `Config` gains `Sequence Sequence` (`yaml:"sequence,omitempty"`); `Validate` checks `sequence.remote`.
  - Reuse: the `bad` helper and the pattern variables in `Validate`.
  - Tests: `internal/config/config_test.go`, extended, core.
- Modify: `internal/domain/create.go`: `mint` reserves through `gitseq` and returns a warning; `Create` puts it on the returned ticket.
  - Reuse: today's local path of `mint` stays as the fallback, unchanged.
  - Composable state (Go equivalent): the detected remote is held on `Service` behind a `sync.Once`, so detection runs once per open service.
  - Tests: `internal/domain/domain_test.go`, extended, core.
- Modify: `internal/domain/service.go`: `Service` gains `remoteOnce sync.Once`, `remote gitseq.Remote` and `hasRemote bool`. Tests reach the remote through a real bare repository, with no hook on `Service`.
- Modify: `internal/domain/renumber.go`: `freeCode` and `renumber` pass the warning to `Renumbered.Ticket.Warning`.
- Modify: `internal/domain/doctor.go`: the fix's renumber callback calls `s.Warn` with a warning, so the CLI prints it through `a.warn`.
- Modify: `internal/api/api.go`: `Ticket` gains `Warning string` with `json:"warning,omitempty"`.
  - Layers: the API's `create` in `internal/httpserver/writes.go` and MCP's `ticketCreate` in `internal/mcpserver/tools.go` return the ticket as they do today; no handler change.
- Modify: `internal/cli/new.go` and `internal/cli/renumber.go`: print `t.Warning` through `a.warn` (`internal/cli/badge.go`) when set.
  - Reuse: `a.warn`, which `root.go` already wires to `Service.Warn`.
- Modify: `web/src/composables/useTicketWrites.js`: `create` shows `toast(..., 'warning')` when `saved.warning` is set.
  - Reuse: `toast(message, kind)` from `useToast`, already used with `'warning'` by `fail` in the same file.
  - Events and docs: the JSDoc of `create` notes the warning toast.
  - Tests: `web/tests/useTicketWrites.test.js`, extended, peripheral.
- Modify: `web/src/api/tickets.js`: the `Ticket` typedef gains `@property {string} [warning]`.
- Create: `internal/cli/sequence.go`: the hidden `diskette sequence BASE OURS THEIRS PATH` command.
  - Reuse: `config.Load` reads the project; `gitseq.MergeSequence` does the merge.
  - Tests: `internal/cli/sequence_test.go`, new, core.
- Modify: `internal/cli/root.go`: register `a.sequenceCmd()` in `root.AddCommand`.
- Modify: `internal/cli/init.go`: after `config.Init`, call `gitseq.InstallDriver` when the folder is in a git repository; the command's help names the merge driver.
- Modify: `internal/health/health.go`: `Kinds` gains `gitattributes` and `merge-driver` after `sequence`; a scan step reports them from `gitseq.DriverProblems`.
- Modify: `internal/health/fix.go`: `Fix` handles both kinds with `gitseq.InstallDriver`.
  - Tests: `internal/health/health_test.go`, extended, core.
- Modify: `internal/cli/doctor.go`: `checkCmd` drops `merge-driver` problems; the doctor's help names the merge driver.
- Modify: `README.md`: a `## Teams` section after `## Configuration`.
- Test: `internal/httpserver/writes_test.go` and `internal/mcpserver/server_test.go`: the create response holds `warning` when the remote is unreachable.

Confidence notes: the git behaviours the design rests on (glob refspec on an empty remote exits 0, a plain fetch leaves `refs/diskette/*` alone, a stale push reports `[rejected] (fetch first)`, an identical same-second commit reports `=` with exit 0) were run with git 2.54.0 on 2026-12-05. GitHub's acceptance of a push to `refs/diskette/sequence` is untested until the User Testing Guide's GitHub steps.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-6 | VP-1, VP-2, VP-6 | Tasks 2, 5; `gitseq_test.go`, `domain_test.go` |
| US-2 | AC-7 | VP-3 | Task 3; `gitseq_test.go` |
| US-3 | AC-8, AC-9 | VP-4 | Tasks 2, 5, 6, 7, 8 |
| US-4 | AC-10 | VP-5 | Task 2; User Testing Guide |
| US-5 | AC-11, AC-12 | VP-7 | Tasks 9, 10; `driver_test.go`, `sequence_test.go` |
| US-6 | AC-13 to AC-15 | VP-8 | Tasks 10, 11 |
| US-7 | AC-6 | VP-2 | Task 5 (`TestDoctorRenumbersTheLaterDuplicate` path) |
| US-8 | AC-16 | VP-9 | Tasks 2, 5 |
| US-9 | AC-17, AC-18 | VP-9 | Tasks 2, 4 |

## Phase 1: Reserve codes on the remote

After this phase every create, renumber and duplicate fix reserves its code on the remote, or falls back to the local counter with a warning on the returned ticket. It is testable on its own through the Go suite with bare repositories.

### Task 1: Parse and format the sequence from bytes

**Kind:** core (the counter format the remote ref and the file share)
**Breaking cases:** a file with a bare number and a `KEY N` line for a second key must round-trip through `ParseSequence` and `FormatSequence` unchanged (mixed forms, targets the bare-number shortcut); a bad line must still return the counters of the good lines with an error that satisfies `errors.Is(err, ErrBadSequence)` (targets the partial result).

**Files:**

- Modify: `internal/store/sequence.go`
- Test: `internal/store/store_test.go`

**Interfaces:**

- Consumes: `ReadSequence(path, defaultKey string) (map[string]int, error)` and `WriteSequence(path, defaultKey string, order []string, counters map[string]int) error`, both unchanged for callers.
- Produces: `ParseSequence(data []byte, name, defaultKey string) (map[string]int, error)`, where `name` is used in the error message in place of the path; `FormatSequence(defaultKey string, order []string, counters map[string]int) []byte`.

- [x] **Step 1: Write the tests.** `TestParseSequenceMixedForms`: `ParseSequence([]byte("ABC 12\nXYZ 3\n"), "ref", "ABC")` gives `{"ABC": 12, "XYZ": 3}`; `TestFormatSequenceRoundTrip`: `FormatSequence("ABC", []string{"ABC", "XYZ"}, {"ABC": 214, "XYZ": 7})` gives `"ABC 214\nXYZ 7\n"` and parses back to the same map; `FormatSequence("ABC", []string{"ABC"}, {"ABC": 214})` gives `"214\n"`; `TestParseSequenceBadLine`: `"ABC 4\nnope\n"` gives `{"ABC": 4}` and an error matching `ErrBadSequence` whose text names `ref`.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/store/ -run 'Sequence'` fails to compile on the missing functions; add stubs returning `nil` and run again to see the assertions fail.
- [x] **Step 3: Implement.** Move the loop of `ReadSequence` into `ParseSequence` (the error message uses `name`); `ReadSequence` reads the file and calls it with the path. Move the body of `WriteSequence` that builds the text into `FormatSequence`; `WriteSequence` calls `store.Write` with its result.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/store/ ./internal/health/ ./internal/importer/ ./internal/domain/`
- [x] **Step 5: Commit.** `refactor(store): parse and format the sequence from bytes`

### Task 2: Detect the remote and reserve a number

**Kind:** core (the race that keeps codes unique)
**Breaking cases:** clones calling `Reserve` for the same key at the same instant, one goroutine each, must get different numbers (targets the compare-and-swap and the identical same-second commit); a remote whose `GIT_SSH_COMMAND` sleeps 30 s must make `Reserve` return an error within a 1 s deadline plus 1 s of slack (targets the deadline on every call).

**Files:**

- Create: `internal/gitseq/gitseq.go`
- Test: `internal/gitseq/gitseq_test.go`

**Interfaces:**

- Consumes: `store.ParseSequence(data []byte, name, defaultKey string) (map[string]int, error)` and `store.FormatSequence(defaultKey string, order []string, counters map[string]int) []byte`.
- Produces:

  ```go
  const Ref = "refs/diskette/sequence"
  const DefaultDeadline = 10 * time.Second
  const Attempts = 10

  type Remote struct {
      Dir      string        // the repository's working directory
      Name     string        // the remote's name
      Deadline time.Duration // the budget of one Reserve call
  }

  // Detect returns the remote to reserve on. configured is sequence.remote.
  func Detect(dir, configured string) (Remote, bool)

  // Counters is what Reserve needs to format the file.
  type Counters struct {
      DefaultKey string
      Order      []string
  }

  // Reserve takes the next number of key above floor and above seed's
  // result when the remote has no ref yet. seed may be nil.
  func (r Remote) Reserve(key string, floor int, c Counters, seed func(ctx context.Context) (int, error)) (int, error)
  ```

- [x] **Step 1: Write the tests.** A helper `bare(t) (remote string)` runs `git init --bare` in `t.TempDir()`, and `clone(t, remote) (dir string)` runs `git clone`; both set the four identity variables in the test's env through `t.Setenv`. Tests:
  - `TestDetect`: not a repo gives false; a repo with no remote gives false; `configured "off"` gives false; a repo with remotes `origin` and `upstream` and a branch tracking `upstream/main` gives `upstream`; with no upstream gives `origin`; a repo whose only remote is `mirror` gives `mirror`; `configured "nowhere"` gives `Remote{Name: "nowhere"}` and true.
  - `TestReserveCreatesTheRef`: on an empty bare remote, `Reserve("ABC", 214, ...)` returns 215, and `git cat-file -p refs/diskette/sequence:sequence` in the bare repo reads `215`.
  - `TestReserveIncrementsFromTheRef`: a second clone's `Reserve("ABC", 0, ...)` returns 216.
  - `TestReserveKeepsOtherKeys`: a ref holding `ABC 5\nXYZ 9\n`, `Reserve("XYZ", 0, Counters{"ABC", []string{"ABC","XYZ"}}, nil)` returns 10 and the ref then reads `ABC 5\nXYZ 10\n`.
  - `TestReserveConcurrent`: five clones, one goroutine each, each calling `Reserve("ABC", 0, ...)` twice in a row; all 10 results distinct, and the ref ends at 10. One goroutine per clone, since `mint` holds the project lock and never reserves twice at once in one clone.
  - `TestReserveRetriesARefusal`: clone A fetches the ref, clone B then reserves, A's next `Reserve` returns B's number plus 1 (its first push is refused and its second attempt succeeds).
  - `TestReserveUnreachable`: `Remote{Name: "nowhere"}` in a clone returns an error whose text holds `could not reach nowhere`.
  - `TestReserveDeadline`: a remote added as `ssh://example.invalid/x.git` with `GIT_SSH_COMMAND` set to `sleep 30` and `Deadline: time.Second` returns an error in under 2 s.
  - `TestReserveUnreadableCounter`: a ref whose `sequence` holds `garbage` returns an error holding `the counter on origin is unreadable`, and the ref is unchanged.
  - `TestReserveHookRefusal`: a bare remote with a `pre-receive` hook that exits 1 returns an error after one attempt (`[remote rejected]` is not retried).
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/gitseq/` with `Detect` returning false and `Reserve` returning `0, nil`: every test fails on its assertion.
- [x] **Step 3: Implement.** `Detect`: `configured == "off"` is false; `git rev-parse --show-toplevel` failing is false; a configured name is returned as is; else the upstream remote from `git rev-parse --abbrev-ref --symbolic-full-name @{u}` (the part before the first `/`, kept only when `git remote` lists it), then `origin` when listed, then the single listed remote. `Reserve` follows this loop exactly:

  ```
  ctx = context with timeout r.Deadline
  for attempt in 1..Attempts:
      git fetch --no-tags <name> +refs/diskette/*:refs/diskette/*     error: "could not reach <name>"
      parent = git rev-parse --verify --quiet refs/diskette/sequence   (exit 1 with no output: no parent)
      counters = {} when no parent, else ParseSequence(git cat-file -p <parent>:sequence)
                                                                      parse error: "the counter on <name> is unreadable"
      base = max(counters[key], floor)
      if no parent and seed != nil: base = max(base, seed(ctx))
      n = base + 1; counters[key] = n
      blob = git hash-object -w --stdin   (stdin: FormatSequence(c.DefaultKey, c.Order, counters))
      tree = git mktree                   (stdin: "100644 blob <blob>\tsequence\n")
      commit = git commit-tree <tree> [-p <parent>] -m "reserve <key>-<n as %04d> <16 random hex>"
      out = git push --porcelain <name> <commit>:refs/diskette/sequence
      the status line is the line of out that ends with refs/diskette/sequence after a tab-separated field;
      its first character is the flag:
          '*' or ' ': git update-ref refs/diskette/sequence <commit>; return n
          '!' and the line holds "[rejected]": continue
          anything else, or no status line: return error "<name> refused the push"
  return error "<name> refused the push <Attempts> times"
  ```

  The runner is `exec.CommandContext(ctx, "git", args...)` with `cmd.Dir = r.Dir`, `cmd.Stdin` nil unless given, and `cmd.Env = append(os.Environ(), "GIT_TERMINAL_PROMPT=0", "GIT_AUTHOR_NAME=diskette", "GIT_AUTHOR_EMAIL=diskette@invalid", "GIT_COMMITTER_NAME=diskette", "GIT_COMMITTER_EMAIL=diskette@invalid")`. `git push` exits 1 on a refusal, so the porcelain output is read whatever the exit code; a context error wins over every other error and reads `could not reach <name> within <deadline>`. The nonce comes from `crypto/rand` (8 bytes, hex).
- [x] **Step 4: Run them, watch them pass.** `go test -race ./internal/gitseq/`
- [x] **Step 5: Commit.** `feat(gitseq): reserve sequence numbers on the git remote`

### Task 3: Seed the counter from the remote's branches

**Kind:** core (a wrong seed reissues codes on the first reservation)
**Breaking cases:** a remote branch holding `docs/dev/todo/ABC-0300/ABC-0300-ticket-x.md` while the local counter is 214 must make the first reservation 301 (targets a seed that ignores branches); a branch holding `XYZ-0900` must not raise an `ABC` reservation (targets a key-blind regex).

**Files:**

- Modify: `internal/gitseq/gitseq.go`
- Test: `internal/gitseq/gitseq_test.go`

**Interfaces:**

- Consumes: `Remote` and `Reserve` from Task 2: `func (r Remote) Reserve(key string, floor int, c Counters, seed func(ctx context.Context) (int, error)) (int, error)`.
- Produces: `func (r Remote) Seed(ctx context.Context, key, root string) (int, error)`, where `root` is the ticket root relative to the repository's top level, with forward slashes (for this repository, `docs/dev`).

- [x] **Step 1: Write the tests.** `TestSeedReadsRemoteBranches`: clone A pushes a branch `feature/x` holding the ABC-0300 file; clone B with local counter 214 calls `Reserve("ABC", 214, c, func(ctx) { return B.Seed(ctx, "ABC", "docs/dev") })` and gets 301. `TestSeedIgnoresOtherKeys`: a branch holding only `XYZ-0900` leaves the result at 215. `TestSeedOnlyWhenTheRefIsAbsent`: with the ref already at 5, a seed returning 900 is never called (the seed function fails the test when called).
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/gitseq/ -run Seed` with `Seed` returning `0, nil`: the first test gets 215 and fails.
- [x] **Step 3: Implement.** `Seed` runs `git fetch --no-tags <name>` (the remote's default refspec), then `git for-each-ref --format=%(refname) refs/remotes/<name>/`, then for each ref `git ls-tree -r --name-only <ref> -- <root>`, and matches each path's folder name against `^<key>-([0-9]{4,})$` (key quoted with `regexp.QuoteMeta`), returning the largest number. A ref that `ls-tree` cannot read is skipped.
- [x] **Step 4: Run them, watch them pass.** `go test -race ./internal/gitseq/`
- [x] **Step 5: Commit.** `feat(gitseq): seed the remote counter from the codes on its branches`

### Task 4: The `sequence.remote` setting

**Kind:** core (config validation)
**Breaking cases:** `remote: "origin; rm -rf"` must fail validation naming `sequence.remote` (targets an unchecked value that reaches a git argument); a config with no `sequence` key must load and write back with no `sequence` key (targets a zero value that serializes).

**Files:**

- Modify: `internal/config/config.go`
- Test: `internal/config/config_test.go`

**Interfaces:**

- Produces:

  ```go
  // Sequence holds how new codes are minted.
  type Sequence struct {
      // Remote is the git remote that reserves codes, "off", or empty to detect one.
      Remote string `yaml:"remote,omitempty"`
  }
  ```

  and `Config.Sequence Sequence` with `yaml:"sequence,omitempty"`.

- [x] **Step 1: Write the tests.** `TestValidateSequenceRemote`: `""`, `"off"`, `"origin"`, `"my.remote_2-x"` pass; `"origin; rm"`, `"-x"` and `"a/b"` fail with a message holding `config.yml sequence.remote`. `TestLoadWithoutSequence`: a config with no key loads with `Sequence.Remote == ""`.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/config/ -run Sequence` (compile error first; then with the field added and no check, the bad values pass and the test fails).
- [x] **Step 3: Implement.** Add the type and field. In `Validate`, a non-empty value other than `off` must match `^[A-Za-z0-9][A-Za-z0-9._-]*$`, else `bad("sequence.remote", "must be a git remote name or off")`.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/config/`
- [x] **Step 5: Commit.** `feat(config): add the sequence.remote setting`

### Task 5: Mint through the remote

**Kind:** core (the code every ticket gets)
**Breaking cases:** a reserved number already used by a ticket in the local index must lead to a second reservation, and the ticket gets the second number (targets a skip done locally only, which would leave the remote behind); `Renumber` on a duplicate must reserve too (targets the second caller of `mint`).

**Files:**

- Modify: `internal/domain/create.go`, `internal/domain/service.go`, `internal/domain/renumber.go`, `internal/domain/doctor.go`, `internal/api/api.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**

- Consumes: `gitseq.Detect(dir, configured string) (gitseq.Remote, bool)`; `func (r gitseq.Remote) Reserve(key string, floor int, c gitseq.Counters, seed func(ctx context.Context) (int, error)) (int, error)`; `func (r gitseq.Remote) Seed(ctx context.Context, key, root string) (int, error)`.
- Produces: `func (s *Service) mint(key string) (code, warning string, err error)`; `api.Ticket.Warning string` with `json:"warning,omitempty"`.

- [x] **Step 1: Write the tests.** A helper `gitSetup(t) (s *Service, remote string)` makes a bare remote and a clone, runs `config.Init` in the clone, and opens the service. Tests:
  - `TestCreateReservesOnTheRemote`: `Create` gives `ABC-0001`, the bare repo's ref reads `1`, `.diskette/sequence` reads `1`, `Warning` is empty.
  - `TestCreateSkipsALocallyUsedCode`: a ticket file `ABC-0002` written by hand, the ref at 1; `Create` gives `ABC-0003` and the ref reads `3`.
  - `TestCreateFallsBackWithAWarning`: `sequence.remote: nowhere` in the clone; `Create` gives `ABC-0001` and `Warning` reads `ABC-0001 is not reserved on nowhere (could not reach nowhere); diskette doctor finds a clash after a merge`.
  - `TestCreateWithoutGitHasNoWarning`: today's `setup(t)` (a temp folder outside git) gives `ABC-0001` with an empty `Warning`.
  - `TestCreateOffMakesNoPush`: `sequence.remote: off` in a clone; after `Create` the bare repo has no `refs/diskette/sequence`.
  - `TestRenumberReserves`: a duplicate `ABC-0001` renumbered through `Renumber` gets `ABC-0002` and the ref reads `2`.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/domain/ -run 'Reserve|FallsBack|Without|OffMakes|Renumber'`: the ref assertions fail against today's local `mint`.
- [x] **Step 3: Implement.** `Service` gains `remoteOnce sync.Once`, `remote gitseq.Remote` and `hasRemote bool`, filled on first use from `gitseq.Detect(s.cfg.Dir, s.cfg.Sequence.Remote)`. `mint` reads the local counters as today; with a remote, it loops: `n, err := remote.Reserve(key, floor, gitseq.Counters{DefaultKey: s.cfg.Project.Key, Order: s.cfg.Keys()}, seed)` where `floor` starts at the local counter and `seed` calls `remote.Seed(ctx, key, root)` with `root` the ticket root relative to the repository top level (`filepath.Rel` of `s.cfg.TicketsDir()` against the top level, with `filepath.ToSlash`); when the code is used in the index, `floor = n` and reserve again. On a `Reserve` error, the local path runs as today and the warning is `fmt.Sprintf("%s is not reserved on %s (%s); diskette doctor finds a clash after a merge", code, remote.Name, err)`. The counter of `key` is written to `.diskette/sequence` in both paths. `Create` sets `t.Warning` on the ticket it returns from `s.Get(code)`. `freeCode` returns the warning of its last `mint`, and `Renumber` sets `out.Ticket.Warning`. In `doctor.go` the fix callback calls `s.Warn(r.Ticket.Warning)` when it is set.
- [x] **Step 4: Run them, watch them pass.** `go test -race ./internal/domain/ ./internal/health/`
- [x] **Step 5: Commit.** `feat(domain): reserve each new code on the git remote`

### Testing

- [x] **Unit** · `internal/store/store_test.go` (parse and format), `internal/gitseq/gitseq_test.go` (detect, reserve, concurrency, refusal, deadline, unreadable counter, hook refusal, seed), `internal/config/config_test.go` (the setting).
- [x] **Feature** · `internal/domain/domain_test.go`: create, fallback, no git, off, locally used code, renumber, all against a bare remote.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-9 (use the `verification` skill). 2026-12-06: `go test ./...` green apart from `TestScripts/mcp`, which fails at the branch base too; `-race` on gitseq and domain green; Manual driven with the built binary: ST-0001 from b, ST-0002 from a, remote and local counters 2; seeding from an unmerged ST-0300 gave ST-0301; `off` minted ST-0302 with the ref left at 301.

##### Manual *(covers VP-1, VP-3)*

1. Build the binary:

   ```
   go build -o /tmp/diskette ./cmd/diskette
   ```

2. Make a bare remote and two clones in a scratch folder:

   ```
   mkdir -p /tmp/seq && cd /tmp/seq
   git init -q --bare remote.git
   git clone -q remote.git a
   git clone -q remote.git b
   ```

3. Initialise a project in clone `a` and push it:

   ```
   cd /tmp/seq/a
   /tmp/diskette init --key ST --name Seq
   git add -A
   git commit -qm init
   git push -q origin HEAD
   ```

4. Pull it into clone `b` and file one ticket from each clone:

   ```
   cd /tmp/seq/b && git pull -q
   /tmp/diskette new "From b"
   cd /tmp/seq/a
   /tmp/diskette new "From a"
   ```

5. Expect `ST-0001` from `b` and `ST-0002` from `a`, and the remote's counter at 2:

   ```
   git --git-dir /tmp/seq/remote.git cat-file -p refs/diskette/sequence:sequence
   2
   ```

6. Cleanup:

   ```
   rm -rf /tmp/seq
   ```

## Phase 2: The warning on every surface

After this phase a fallback is reported by the CLI on stderr, by MCP and the API in the `warning` field, and by the web board as a warning toast.

### Task 6: Print the warning in the CLI

**Kind:** peripheral (output wiring)
**Breaking cases:** `diskette new --json` must keep stdout valid JSON holding `warning`, with the badge on stderr only (targets a warning written to stdout).

**Files:**

- Modify: `internal/cli/new.go`, `internal/cli/renumber.go`
- Test: `internal/cli/errors_test.go` (its `run(t, args...) (int, string, string)` helper returns the exit code, stdout and stderr)

**Interfaces:**

- Consumes: `api.Ticket.Warning string`; `func (a *app) warn(message string)` in `internal/cli/badge.go`.

- [x] **Step 1: Implement.** After `s.Create(in)` in `new.go` and after `s.Renumber(ref)` in `renumber.go`, call `a.warn(t.Warning)` when it is not empty, before printing stdout.
- [x] **Step 2: Test.** `TestNewPrintsTheWarning`: in a clone whose config sets `sequence.remote: nowhere`, `run(t, "new", "X")` exits 0, stdout starts with `ST-0001\t`, stderr holds `is not reserved on nowhere`; with `--json`, stdout parses as JSON with a `warning` key.
- [x] **Step 3: Run it.** `go test ./internal/cli/ -run Warning`
- [x] **Step 4: Commit.** `feat(cli): print the unreserved-code warning`

### Task 7: The warning over the API and MCP

**Kind:** peripheral (no handler change; the tests pin the field)
**Breaking cases:** N/A: the handlers return the ticket unchanged; the tests prove the field reaches the response.

**Files:**

- Test: `internal/httpserver/writes_test.go`, `internal/mcpserver/server_test.go`

- [x] **Step 1: Test.** `TestCreateReturnsTheWarning` in each: a server over a project in a clone with `sequence.remote: nowhere`; the API's POST to the create route returns 201 with `warning` holding `is not reserved on nowhere`; the MCP `ticket_create` result's JSON holds the same.
- [x] **Step 2: Run it.** `go test ./internal/httpserver/ ./internal/mcpserver/ -run Warning`
- [x] **Step 3: Commit.** `test: cover the unreserved-code warning over the API and MCP`

### Task 8: The warning toast on the web board

**Kind:** peripheral (UI wiring)
**Breaking cases:** a create with a `message` callback (as the quick add passes) and a warning must still show the warning toast (targets a branch that lets `message` win).

**Files:**

- Modify: `web/src/composables/useTicketWrites.js`, `web/src/api/tickets.js`
- Test: `web/tests/useTicketWrites.test.js`

**Interfaces:**

- Consumes: `toast(message, kind = 'success', options = {})` from `useToast`.

- [x] **Step 1: Implement.** In `create`, when `saved.warning` is set, call `toast(\`Created ${saved.code}, but its code isn't reserved on the remote, so a teammate's ticket may share it.\`, 'warning')` in place of the success toast; the `Ticket` typedef gains `@property {string} [warning] - Set when the code could not be reserved on the git remote.`.
- [x] **Step 2: Test.** In `useTicketWrites.test.js`, a create whose response holds `warning` shows one toast of kind `warning` with that copy for `DEV-0215`, with and without a `message` callback; a create without it shows the success toast as before.
- [x] **Step 3: Run it.** `npm --prefix web test -- useTicketWrites` and `npm --prefix web run lint`
- [x] **Step 4: Commit.** `feat(web): warn when a new ticket's code is not reserved`

### Testing

- [x] **Unit** · `web/tests/useTicketWrites.test.js`: warning toast with and without `message`, success toast without a warning.
- [x] **Feature** · `internal/cli/errors_test.go`, `internal/httpserver/writes_test.go`, `internal/mcpserver/server_test.go`: the warning on stderr, in the API body and in the MCP result.
- [x] **Verification** · Spec VP-4 (use the `verification` skill). 2026-12-06: `go test ./...` green apart from `TestScripts/mcp` (fails at the branch base too); web suite green apart from `SearchHeader` closing-flight tests (fail at the base too) and an intermittent `KanbanCard` right-click test (passes 2 runs in 3; untouched); lint green. Manual driven with the built binary: `diskette new` printed the warning naming ST-0001, origin and could not reach origin; the board's New ticket showed the warning toast with the approved copy 93 ms after Enter, at 1440 px light and 390 px dark.

##### Manual *(covers VP-4)*

1. Build the binary and make a project in a repository with an unreachable remote:

   ```
   go build -o /tmp/diskette ./cmd/diskette
   mkdir -p /tmp/seqoff && cd /tmp/seqoff
   git init -q
   git remote add origin /tmp/seqoff/missing.git
   /tmp/diskette init --key ST --name Off
   ```

2. File a ticket from the CLI and expect the code on stdout and the warning on stderr naming `ST-0001`, `origin` and `could not reach origin`:

   ```
   /tmp/diskette new "Offline"
   ```

3. Serve the board in the foreground on port 7790:

   ```
   /tmp/diskette serve --port 7790
   ```

4. Open http://127.0.0.1:7790, add a ticket titled "Offline two" from the board, and expect a warning toast reading "Created ST-0002, but its code isn't reserved on the remote, so a teammate's ticket may share it."
5. Stop the server with Ctrl+C.
6. Cleanup:

   ```
   rm -rf /tmp/seqoff
   ```

## Phase 3: The merge driver

After this phase `.diskette/sequence` merges itself in any clone set up by `diskette init` or `diskette doctor --fix`.

### Task 9: Merge two sequence files

**Kind:** core (the merge rule)
**Breaking cases:** ours `214` (bare, default key ABC) and theirs `ABC 210\nXYZ 4\n` must give `ABC 214\nXYZ 4\n` (targets mixed forms and a key only one side has); an unreadable theirs must return an error and leave ours untouched (targets a half-written result).

**Files:**

- Create: `internal/gitseq/driver.go`
- Test: `internal/gitseq/driver_test.go`

**Interfaces:**

- Consumes: `store.ParseSequence(data []byte, name, defaultKey string) (map[string]int, error)`; `store.WriteSequence(path, defaultKey string, order []string, counters map[string]int) error`.
- Produces: `func MergeSequence(ours, theirs, defaultKey string, order []string) error`, which reads both files and writes the larger counter of each key to `ours`.

- [x] **Step 1: Write the tests.** `TestMergeSequenceTakesTheLarger` with the mixed case above; `TestMergeSequenceBothBare`: `215` and `216` give `216`; `TestMergeSequenceUnreadable`: theirs `nope` returns an error and ours keeps its bytes.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/gitseq/ -run MergeSequence` with a stub returning nil.
- [x] **Step 3: Implement.** Read and parse both with `ParseSequence` (any error returns before writing), take the max per key over the union of keys, write with `store.WriteSequence(ours, defaultKey, order, merged)`.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/gitseq/`
- [x] **Step 5: Commit.** `feat(gitseq): merge two sequence files to the larger counters`

### Task 10: Install the driver, the hidden command and init

**Kind:** core (a real git merge depends on every part)
**Breaking cases:** a `git rebase` of a branch that raised the counter onto a main that raised it further must finish without a conflict (targets a driver that only works for `merge`); `InstallDriver` run twice must leave one `.gitattributes` line (targets a repeated append).

**Files:**

- Modify: `internal/gitseq/driver.go`, `internal/cli/root.go`, `internal/cli/init.go`
- Create: `internal/cli/sequence.go`
- Test: `internal/gitseq/driver_test.go`, `internal/cli/sequence_test.go`

**Interfaces:**

- Consumes: `func MergeSequence(ours, theirs, defaultKey string, order []string) error`; `config.Load(dir string) (*config.Config, error)`; `config.Init(dir, key, name string) (*config.Config, error)`.
- Produces:

  ```go
  const Attribute = ".diskette/sequence merge=diskette-sequence"

  // InstallDriver adds the attribute line to dir's .gitattributes and the
  // driver entry to the clone's .git/config. dir is the project folder.
  func InstallDriver(dir string) error

  // DriverProblems reports what is missing: attributes is true when the
  // .gitattributes line is missing, entry when the .git/config entry is.
  // Both are false outside a git repository.
  func DriverProblems(dir string) (attributes, entry bool, err error)
  ```

  and the hidden command `diskette sequence BASE OURS THEIRS PATH`.

- [x] **Step 1: Write the tests.** In `driver_test.go`: `TestInstallDriverIsIdempotent` (twice, one line, and `git config --local --get merge.diskette-sequence.driver` reads `diskette sequence %O %A %B %P`); `TestDriverProblems` (fresh repo: both true; after install: both false; outside git: both false). In `sequence_test.go` (the package has no `TestMain` today), a new `TestMain` builds the binary once with `go build -o <tmp>/diskette ./cmd/diskette` and prepends `<tmp>` to `PATH`; `TestGitMergeUsesTheDriver`: a repo with a project at key ABC, `InstallDriver`, a commit with `214`, a branch setting `216`, main setting `215`; `git merge` exits 0 and the file reads `216`. `TestGitRebaseUsesTheDriver` and `TestGitCherryPickUsesTheDriver` do the same through `git rebase main` and `git cherry-pick`. `TestUnreadableSideLeavesAConflict`: theirs `nope`, `git merge` exits 1 and `git diff --name-only --diff-filter=U` lists `.diskette/sequence`. `TestInitInstallsTheDriver`: `run(t, "init", ...)` inside a fresh `git init` folder leaves both parts; outside git it writes no `.gitattributes`.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/gitseq/ ./internal/cli/ -run 'Driver|Git|Init'` against stubs.
- [x] **Step 3: Implement.** `InstallDriver`: return nil outside a git repository (`git rev-parse --show-toplevel` fails); add `Attribute` to `<dir>/.gitattributes` once (a line-equal check, creating the file when missing, a newline added before it when the file does not end in one); run `git config --local merge.diskette-sequence.name "diskette sequence counters"` and `git config --local merge.diskette-sequence.driver "diskette sequence %O %A %B %P"` with `cmd.Dir = dir`. `DriverProblems` checks the line and `git config --local --get merge.diskette-sequence.driver`. `sequence.go`: a cobra command with `Hidden: true`, `Use: "sequence BASE OURS THEIRS PATH"`, exactly 4 args; it loads the project with `config.Load(filepath.Dir(filepath.Dir(PATH)))` (git runs the driver at the top level and `PATH` is relative to it) and calls `gitseq.MergeSequence(OURS, THEIRS, cfg.Project.Key, cfg.Keys())`; an error goes to stderr and exits 1. Register it in `root.AddCommand`. In `init.go`, after `config.Init`, call `gitseq.InstallDriver(wd)` and return its error; the command's `Long` gains: "In a git repository it also sets up the merge driver that resolves .diskette/sequence to the larger counter of each key."
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/gitseq/ ./internal/cli/`
- [x] **Step 5: Commit.** `feat(cli): merge the sequence file with a git merge driver`

### Task 11: Doctor and check

**Kind:** core (health rules)
**Breaking cases:** `diskette check` in a fresh clone that has the `.gitattributes` line but no driver entry must exit 0 (targets CI clones); `doctor --fix` must fix both kinds in one run (targets fixing one kind then rescanning before the other).

**Files:**

- Modify: `internal/health/health.go`, `internal/health/fix.go`, `internal/cli/doctor.go`
- Test: `internal/health/health_test.go`, `internal/cli/sequence_test.go`

**Interfaces:**

- Consumes: `func DriverProblems(dir string) (attributes, entry bool, err error)`; `func InstallDriver(dir string) error`.
- Produces: kinds `gitattributes` and `merge-driver` in `health.Kinds`, after `sequence`.

- [x] **Step 1: Write the tests.** `TestScanReportsTheMergeDriver`: a project in a fresh `git init` repository reports both kinds, messages "`.gitattributes` has no merge driver line for .diskette/sequence" and "this clone has no diskette-sequence merge driver; diskette doctor --fix adds it"; outside git neither. `TestFixInstallsTheMergeDriver`: `Fix` returns both fixed and a rescan finds neither. `TestCheckIgnoresTheDriverEntry` in `sequence_test.go`: `run(t, "check")` in a repo with the line and no entry exits 0.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/health/ ./internal/cli/ -run 'MergeDriver|DriverEntry'`
- [x] **Step 3: Implement.** Add the kinds to `Kinds` after `sequence`, a scan step after `s.sequence` calling `gitseq.DriverProblems(s.cfg.Dir)` that adds `gitattributes` with path `.gitattributes` and `merge-driver` with path `.git/config`; in `Fix`, both kinds call `gitseq.InstallDriver(cfg.Dir)` and return the message "set up the sequence merge driver" (the second finds nothing left and is skipped by the rescan before each kind). In `checkCmd`, drop problems of kind `merge-driver` before counting. The doctor's `Long` gains: "--fix also sets up the merge driver for .diskette/sequence in this clone."
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/health/ ./internal/cli/ ./internal/domain/`
- [x] **Step 5: Commit.** `feat(health): report and fix a missing sequence merge driver`

### Task 12: Document it

**Kind:** peripheral (docs)
**Breaking cases:** N/A: prose only.

**Files:**

- Modify: `README.md`

- [x] **Step 1: Write.** A `## Teams` section after `## Configuration`: in a git repository with a remote, each new code is reserved on the remote's hidden ref `refs/diskette/sequence`, so two clones never mint the same code; `sequence.remote` in `.diskette/config.yml` names the remote or turns it `off`; offline, filing uses the local counter and warns, and `diskette doctor` finds a clash after a merge and `--fix` renumbers it; run `diskette doctor --fix` once per clone to set up the merge driver for `.diskette/sequence`. One paragraph per point, no hard wrap.
- [x] **Step 2: Run the spelling lint.** `npm --prefix web run lint:spelling` (cspell covers the repository's Markdown).
- [x] **Step 3: Commit.** `docs: explain reserved codes and the sequence merge driver`

### Testing

- [x] **Unit** · `internal/gitseq/driver_test.go`: merge rule, idempotent install, problems.
- [x] **Feature** · `internal/cli/sequence_test.go`: real `git merge`, `git rebase`, `git cherry-pick` through the built binary, the conflict on an unreadable side, `init`, `check`; `internal/health/health_test.go`: report and fix.
- [x] **Verification** · Spec VP-7, VP-8 (use the `verification` skill). 2026-12-06: `go test -count=1 ./...` green apart from `TestScripts/mcp` (fails at the branch base too); gofmt and vet clean. Manual driven with the built binary on PATH: `diskette init` wrote `.diskette/sequence merge=diskette-sequence`; merging 7 into 5 gave 7 with no conflict; with the driver entry removed, `diskette check` printed no problems and exited 0, `diskette doctor` reported `merge-driver`, and `--fix` printed `fixed merge-driver  .git/config  set up the sequence merge driver`.

##### Manual *(covers VP-7, VP-8)*

1. Build the binary onto `PATH` for this shell:

   ```
   go build -o /tmp/seqbin/diskette ./cmd/diskette
   export PATH=/tmp/seqbin:$PATH
   ```

2. Make a repository with a project and expect `diskette init` to write the attribute line:

   ```
   mkdir -p /tmp/seqmerge && cd /tmp/seqmerge
   git init -q -b main
   diskette init --key ST --name Merge
   cat .gitattributes
   .diskette/sequence merge=diskette-sequence
   ```

3. Commit, then raise the counter on a branch and on main:

   ```
   git add -A && git commit -qm init
   git switch -qc side
   printf '7\n' > .diskette/sequence && git commit -qam side
   git switch -q main
   printf '5\n' > .diskette/sequence && git commit -qam main
   ```

4. Merge and expect no conflict and `7` in the file:

   ```
   git merge -q side -m merge
   cat .diskette/sequence
   7
   ```

5. Remove the driver entry, and expect `diskette check` to exit 0 and `diskette doctor` to report `merge-driver`; then `diskette doctor --fix` reports it fixed:

   ```
   git config --local --remove-section merge.diskette-sequence
   diskette check; echo "exit $?"
   diskette doctor
   diskette doctor --fix
   ```

6. Cleanup:

   ```
   rm -rf /tmp/seqmerge /tmp/seqbin
   ```

## User Testing Guide

*Rehearsed 2026-12-06: driven once with a local bare repository standing in for GitHub, 7 steps corrected and re-driven.*
*Needs you: Setup step 2 (a private GitHub repository you own, reachable over ssh with your agent loaded), and the GitHub-only checks in Walkthrough steps 1, 3, 4 and 5.*

### Setup

1. Build the web board and the binary onto `PATH` for this shell. The binary embeds the board's built files, so build the board first:

   ```
   cd web
   npm ci
   npm run build
   cd ..
   go build -o /tmp/seqbin/diskette ./cmd/diskette
   export PATH=/tmp/seqbin:$PATH
   ```

2. Create an empty private GitHub repository, such as `<you>/diskette-seq-scratch`, and note its ssh address.
3. Make two clones of it:

   ```
   mkdir -p /tmp/sequt
   cd /tmp/sequt
   git clone -q git@github.com:<you>/diskette-seq-scratch.git a
   git clone -q git@github.com:<you>/diskette-seq-scratch.git b
   ```

   Git warns that you appear to have cloned an empty repository, once per clone. That is expected.

### Walkthrough *(covers VP-1, VP-3, VP-4, VP-5, VP-6, VP-7, VP-8, VP-9)*

1. In clone `a`, initialise a project and push it (US-6: init sets up the driver). GitHub accepting the push is a check only you can make:

   ```
   cd /tmp/sequt/a
   diskette init --key ST --name Scratch
   git add -A
   git commit -qm init
   git push -q origin HEAD
   ```

   Expect `initialised ST in docs/dev`.

2. In clone `b`, pull, and expect `diskette doctor` to report `merge-driver` only; run the fix:

   ```
   cd /tmp/sequt/b
   git pull -q
   diskette doctor
   diskette doctor --fix
   ```

   Expect:

   ```
   merge-driver  .git/config  this clone has no diskette-sequence merge driver; diskette doctor --fix adds it
   fixed merge-driver  .git/config  set up the sequence merge driver
   no problems
   ```

3. On a branch in `b`, file a ticket and time it (US-1, US-4). Expect `ST-0001` and a real time under 3 s against GitHub:

   ```
   git switch -qc feature/one
   time diskette new "From b"
   ```

   Expect `ST-0001	docs/dev/backlog/ST-0001/ST-0001-ticket-from-b.md` followed by the `time` line.

4. In `a`, on another branch, file a ticket and time it. Expect `ST-0002` and under 3 s against GitHub:

   ```
   cd /tmp/sequt/a
   git switch -qc feature/two
   time diskette new "From a"
   ```

   Expect `ST-0002	docs/dev/backlog/ST-0002/ST-0002-ticket-from-a.md`.

5. Expect the ref on GitHub, and a plain fetch in `b` to leave the local copy of it alone (VP-6):

   ```
   git ls-remote origin refs/diskette/sequence
   cd /tmp/sequt/b
   git fetch -q
   git ls-remote origin refs/diskette/sequence
   git for-each-ref refs/diskette
   ```

   Expect one line from each `ls-remote`, the same hash both times (`refs/diskette/sequence`). `for-each-ref` shows `commit	refs/diskette/sequence` with a different, older hash: the fetch did not move it.

6. Go offline by naming a remote that does not exist, file a ticket and expect `ST-0003` with a warning naming `nowhere` (US-3, US-9):

   ```
   cd /tmp/sequt/a
   printf 'sequence:\n  remote: nowhere\n' >> .diskette/config.yml
   diskette new "Offline"
   ```

   Expect on stderr:

   ```
   warning: ST-0003 is not reserved on nowhere (could not reach nowhere); diskette doctor finds a clash after a merge
   ```

   and on stdout `ST-0003	docs/dev/backlog/ST-0003/ST-0003-ticket-offline.md`.

7. Still offline in `a`, serve the board in the foreground (US-3: the web board shows the warning too):

   ```
   diskette serve --port 7791
   ```

   Open http://127.0.0.1:7791, press the Backlog lane's New ticket button, type `From the board` and press Enter. Expect a warning toast with this copy, which stays about 8 seconds and then fades:

   ```
   Created ST-0004, but its code isn't reserved on the remote, so a teammate's ticket may share it.
   ```

   Stop the server with Ctrl+C.

8. Put the config back with `git checkout .diskette/config.yml`, commit both branches' tickets, merge `feature/one` and `feature/two` into `main` in clone `a`, and expect no conflict in `.diskette/sequence` (US-5):

   ```
   git checkout .diskette/config.yml
   git add -A
   git commit -qm two
   cd /tmp/sequt/b
   git add -A
   git commit -qm one
   git push -q origin feature/one
   cd /tmp/sequt/a
   git fetch -q
   git switch -q main
   git merge -q feature/two -m two
   git merge -q origin/feature/one -m one
   cat .diskette/sequence
   ```

   Expect `Auto-merging .diskette/sequence` from the second merge, no conflict, and `4` from `cat`.

9. Expect `diskette doctor` to report no duplicate (US-1, US-7):

   ```
   diskette doctor
   ```

   Expect `no problems`.

### Cleanup

1. Delete the scratch GitHub repository from its Settings page.
2. Remove the local folders:

   ```
   rm -rf /tmp/sequt /tmp/seqbin
   ```
