# Default the init key from the folder name

**Goal:** `diskette init` with no `--key` makes the project with a key taken from the folder name, and `DEV` when that gives no valid key.

**Architecture:** A new `config.DefaultKey(folder string) string` holds the rule: split the name into words, take the initials or the first three characters, uppercase, and fall back to `DEV` when the result fails the key rule or is `SPRINT`. The `init` command calls it with the working folder's base name only when the `--key` flag was left out, so `--key ""` still fails as today. `config.InitAt` and `diskette import` are unchanged.

**Tech stack:** Go, cobra (`cmd.Flags().Changed`), the `unicode` package, the Go test table pattern of `TestHandleFrom`.

## Global constraints

- The default applies only when `--key` is left out (`cmd.Flags().Changed("key")` is false). `--key ""` fails with today's message and hint: `invalid key ""` and `use 2 to 10 capital letters or digits, starting with a letter, such as DEV`.
- A valid key matches `^[A-Z][A-Z0-9]{1,9}$` (`keyPattern`, `internal/config/config.go`) and is not `SPRINT` (`sprintKey`). The default's fallback is `DEV`.
- The success line is unchanged: `initialised MP in docs/dev`. The errors are unchanged: an invalid `--key`, the reserved `SPRINT` and `this folder is already a diskette project`.
- No ticket code, phase or criterion number in source, tests or commit messages. Commit subjects are Conventional Commits in the imperative, subject line only, with no trailer or attribution of any kind.
- `gofmt -l` is clean and `go vet ./...` passes.

## Code grounding

- Modify: `internal/config/config.go`: add `func DefaultKey(folder string) string` after `HandleFrom`.
  - Reuse: `keyPattern` and `sprintKey` from the file's `var` block, the same two checks `InitAt` makes before it writes anything. `HandleFrom` (same file) and `store.Slug` (`internal/store/ticket.go`) also turn text into a name, but both lowercase before they split, which loses the lowercase to uppercase change that makes `MyProject` two words; the new function splits with `unicode.IsLetter`, `unicode.IsDigit`, `unicode.IsLower` and `unicode.IsUpper` over runes. Its doc comment follows the style of the comment on `HandleFrom`.
  - Shared defaults: `InitAt` keeps its signature and checks, so its two callers keep their behaviour: `config.Init` from `internal/cli/init.go` and `importer.go` (`config.InitAt(dir, p.key, …)`).
  - Tests: extends `internal/config/config_test.go` with `TestDefaultKey`, a table in the shape of `TestHandleFrom`. Under Testing effort the key is business logic worth a test: it sets the prefix of every ticket code in a new project, and the rule has edge cases (case changes, digits first, empty words, the reserved key).
  - Layers: the server package `internal/config` gains the rule. The API and MCP do not create projects, so neither changes. The web board does not change.
- Modify: `internal/cli/init.go`: `initCmd`.
  - Reuse: the flag-changed check mirrors `edit.go`, whose `RunE` calls `f.Changed("points")` on `cmd.Flags()`.
  - Shared defaults: `Use` becomes `init [--key KEY] [--name NAME]`, and the `args(0, …)` hint becomes `init [--key KEY] [--name NAME]`. No test asserts the old strings (searched `internal/cli/*_test.go` and `cmd/diskette/testdata/*.txtar`; every txtar passes `--key ABC`).
  - Tests: none added. The command wiring is three lines and the Manual below drives it, under Testing effort.
  - Layers: the CLI changes; `diskette import` (`internal/importer/importer.go`) keeps requiring its own key.
- Test: `internal/config/config_test.go`: `TestDefaultKey` proves the rule on 22 folder names: separators, a case change, one word, digits, more than 10 words, non-ASCII letters in both composed and decomposed spellings, and the `DEV` fallbacks.

## Traceability

| Criterion | Task | Proof |
|---|---|---|
| 1, init without `--key` names the key it picked | Task 2 | Manual steps 3 to 4 |
| 2, the rule | Task 1 | `TestDefaultKey`, Manual steps 4 and 6 |
| 3, the `DEV` fallback | Task 1 | `TestDefaultKey`, Manual step 8 |
| 4, `--key` wins, and an invalid one fails as today | Task 2 | Manual steps 10 to 15 |
| 5, the help and the usage line | Task 2 | Manual steps 16 to 17 |

## Phase 1: the default key

The whole ticket is one slice: the rule and the one command that uses it, testable together from the CLI.

### Task 1: the default key rule

**Kind:** core (it sets every ticket code's prefix in a new project)
**Breaking cases:** `my--project` and `-my-project-` must give `MP` (empty words from repeated or edge separators, targets an initial taken from an empty string); `super-pretty-red-indigo-neon-tool` must give `DEV` (initials that spell the reserved `SPRINT`, targets a fallback that checks only the pattern)

**Files:**

- Modify: `internal/config/config.go`
- Test: `internal/config/config_test.go`

**Interfaces:**

- Consumes: `keyPattern = regexp.MustCompile(`^[A-Z][A-Z0-9]{1,9}$`)` and `sprintKey` (`"SPRINT"`), both in `internal/config/config.go`.
- Produces: `func DefaultKey(folder string) string`.

- [x] **Step 1: Write the test.** `TestDefaultKey` in `internal/config/config_test.go`, after `TestHandleFrom` and in its map shape, failing with `t.Errorf("DefaultKey(%q) = %q, want %q", folder, got, want)`:

  ```
  "my-project"                         -> "MP"
  "my_project"                         -> "MP"
  "MyProject"                          -> "MP"
  "my project"                         -> "MP"
  "big-red-note-app"                   -> "BRNA"
  "diskette"                           -> "DIS"
  "go"                                 -> "GO"
  "v2"                                 -> "V2"
  "web2-app"                           -> "WA"
  "myAPI"                              -> "MA"
  "my--project"                        -> "MP"
  "-my-project-"                       -> "MP"
  "a-b-c-d-e-f-g-h-i-j-k-l"            -> "ABCDEFGHIJ"
  "café-app"                           -> "CA"
  "x"                                  -> "DEV"
  "2026-notes"                         -> "DEV"
  "."                                  -> "DEV"
  "/"                                  -> "DEV"
  ""                                   -> "DEV"
  "über"                               -> "DEV"
  "super-pretty-red-indigo-neon-tool"  -> "DEV"
  ```

- [x] **Step 2: Implement.** `DefaultKey` in `internal/config/config.go`, right after `HandleFrom`, with a doc comment that states the rule in one or two sentences, as the comment on `HandleFrom` does. The rule, over the runes of `folder`:

  ```
  words: start a new word at each rune that is not a letter or a digit (the rune itself is dropped),
         and between a lowercase letter and the uppercase letter after it; drop empty words
  key:   two or more words: the first rune of each word, at most 10
         one word: its first three runes (fewer when the word is shorter)
         no words: ""
  key = strings.ToUpper(key)
  return key when keyPattern matches it and key != sprintKey, else "DEV"
  ```

  A letter is `unicode.IsLetter`, a digit `unicode.IsDigit`. Count and cut in runes, never bytes.
- [x] **Step 3: Run it, watch it pass.**

  ```
  go test ./internal/config/ -run 'TestDefaultKey|TestHandleFrom|TestInit' -count=1
  ```

- [x] **Step 4: Commit.**

  ```
  git commit -m "feat: derive a default project key from a folder name"
  ```

### Task 2: init takes the default when --key is left out

**Kind:** peripheral (command wiring and help text)
**Breaking cases:** `--key ""` must still fail as `invalid key ""` (targets a default applied on an empty value in place of a missing flag); a folder named `x` must init as `DEV` (targets the fallback reaching the command)

**Files:**

- Modify: `internal/cli/init.go`

**Interfaces:**

- Consumes: `func DefaultKey(folder string) string` and `func Init(dir, key, name string) (*Config, error)`, both in `internal/config`.
- Produces: no new signature.

- [x] **Step 1: Apply the default.** In `initCmd`'s `RunE`, take the `*cobra.Command` argument (today `RunE: func(*cobra.Command, []string) error`), and after `os.Getwd()`:

  ```go
  if !cmd.Flags().Changed("key") {
  	key = config.DefaultKey(filepath.Base(wd))
  }
  ```

  Add `path/filepath` to the imports.

- [x] **Step 2: Update the help.**
  - `Use: "init [--key KEY] [--name NAME]"`; cobra appends ` [flags]` to the usage line.
  - `Args: args(0, "init [--key KEY] [--name NAME]")`.
  - `Long` gains one sentence after the first: `Without --key, the key is the first letter of each word of the folder's name, or the first three characters of a one-word name, and DEV when that is not a valid key.`
  - The `--key` flag's description: `the default key that new codes start with, such as DEV (default: taken from the folder name); list more under project.keys in .diskette/config.yml`.
- [x] **Step 3: Check.** `Covered by: Manual steps 3 to 17.`

  ```
  gofmt -l internal
  go vet ./internal/...
  go test ./internal/cli/ ./internal/config/ -count=1
  ```

- [x] **Step 4: Commit.**

  ```
  git commit -m "feat: take the init key from the folder name when --key is left out"
  ```

### Testing

- [x] **Unit** · `internal/config/config_test.go`: `TestDefaultKey`, the 21 cases listed in Task 1, Step 1, and `"über" -> "DEV"`, the decomposed `über` the whole-ticket review added.
- [ ] **Feature** · N/A: no txtar script runs `init` in a folder whose name it controls (each runs in a generated `$WORK` folder), so the Manual drives the command.
- [x] **Verification** · Criteria 1 to 5 of the ticket, through the Manual below. Driven 2026-12-15 on the repo binary at 0e566951: every step's expectation held, and `diskette init extra` printed the hint `usage: diskette init [--key KEY] [--name NAME]`.

##### Manual *(covers criteria 1 to 5)*

1. Build the branch into the scratchpad, from the repository root:

   ```
   S=/tmp/claude-1000/s/755205061312/scratchpad/init-manual
   mkdir -p $S
   go build -o $S/diskette ./cmd/diskette
   ```

2. Make the folders the steps use:

   ```
   mkdir -p $S/my-project $S/MyNotes $S/x $S/given $S/empty $S/bad
   ```

3. Init with no flag:

   ```
   cd $S/my-project
   $S/diskette init
   ```

4. Expect the last line `initialised MP in docs/dev`, and `.diskette/config.yml` holding `key: MP` under `project:`.
5. Init with JSON output in a camel case folder:

   ```
   cd $S/MyNotes
   $S/diskette init --json
   ```

6. Expect `{"key":"MN","root":"docs/dev"}`.
7. Init in a one-letter folder:

   ```
   cd $S/x
   $S/diskette init
   ```

8. Expect the last line `initialised DEV in docs/dev`.
9. File a ticket there and expect the code `DEV-0001`:

   ```
   $S/diskette new "First ticket"
   ```

10. Init with a key given:

    ```
    cd $S/given
    $S/diskette init --key ABC
    ```

11. Expect the last line `initialised ABC in docs/dev`.
12. Init with an empty key:

    ```
    cd $S/empty
    $S/diskette init --key ""
    ```

13. Expect this refusal, and no `.diskette` folder in `$S/empty`:

    ```
    error: invalid key ""
    hint: use 2 to 10 capital letters or digits, starting with a letter, such as DEV
    ```

14. Init with a lowercase key:

    ```
    cd $S/bad
    $S/diskette init --key ab
    ```

15. Expect `error: invalid key "ab"` with the same hint, and no `.diskette` folder in `$S/bad`.
16. Read the help:

    ```
    $S/diskette init --help
    ```

17. Expect the usage line `diskette init [--key KEY] [--name NAME] [flags]`, the sentence about the folder's name in the description, and `(default: taken from the folder name)` in the `--key` line.
18. Cleanup:

    ```
    rm -rf /tmp/claude-1000/s/755205061312/scratchpad/init-manual
    ```

## User Testing Guide

*Rehearsed 2026-12-15: driven once, 1 step corrected and re-driven.*

*Needs you: nothing.*

### Setup

Done for you: the repository's `diskette` binary is rebuilt at the branch head with `make build`, and three empty folders are ready under `/tmp/claude-1000/s/755205061312/scratchpad/init-key`: `my-project`, `x` and `empty`. The steps run that binary by its full path, so an installed `diskette` on your `PATH` plays no part.

### Walkthrough *(covers criteria 1 to 5)*

1. In a terminal, go to the folder named `my-project`:

   ```bash
   cd /tmp/claude-1000/s/755205061312/scratchpad/init-key/my-project
   ```

2. Run `init` with no flag, and expect `initialised MP in docs/dev` as the last line (after the logo, in a wide color terminal):

   ```bash
   /storage/development/lioneil/diskette/diskette init
   ```

3. File a ticket, and expect its code to be `MP-0001`:

   ```bash
   /storage/development/lioneil/diskette/diskette new "First ticket"
   ```

4. Go to the folder named `x`, whose one letter gives no valid key:

   ```bash
   cd /tmp/claude-1000/s/755205061312/scratchpad/init-key/x
   ```

5. Run `init` with no flag, and expect `initialised DEV in docs/dev`:

   ```bash
   /storage/development/lioneil/diskette/diskette init
   ```

6. Go to the folder named `empty`:

   ```bash
   cd /tmp/claude-1000/s/755205061312/scratchpad/init-key/empty
   ```

7. Run `init` with an empty key, and expect the same refusal as before this change:

   ```bash
   /storage/development/lioneil/diskette/diskette init --key ""
   ```

   ```
   error: invalid key ""
   hint: use 2 to 10 capital letters or digits, starting with a letter, such as DEV
   ```

8. Read the help, and expect the usage line `diskette init [--key KEY] [--name NAME] [flags]` and the sentence about the folder's name:

   ```bash
   /storage/development/lioneil/diskette/diskette init --help
   ```

### Cleanup

1. Remove the scratch folder:

   ```bash
   rm -rf /tmp/claude-1000/s/755205061312/scratchpad/init-key
   ```
