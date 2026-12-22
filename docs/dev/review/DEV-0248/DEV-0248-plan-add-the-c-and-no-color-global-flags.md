# Add the -C and --no-color global flags

**Goal:** `-C <dir>` runs any command in another folder, and `--no-color` prints plain text for one run.

**Architecture:** `-C` is a repeatable persistent flag, and the root's `PersistentPreRunE` changes the working directory before a command runs; completion does the same where it finds its project. `--no-color` is found in the arguments at the start of `Execute` and sets `NO_COLOR` in the process.

**Tech stack:** Go, `github.com/spf13/cobra` v1.10.2, `github.com/spf13/pflag` v1.0.9.

## Global constraints

- Without the two flags, the output of every command is byte for byte what it was, apart from the flags' lines in help.
- `terminal` in `internal/cli/color.go` stays the only place that decides color.
- Completion prints no error.
- Source, comments and commit messages hold no ticket codes, process words, em dashes or en dashes, and use US spelling. Commits are a Conventional Commits subject only, with no attribution of any kind.

## Code grounding

- Create: `internal/cli/global.go`: `enterFolders`, `completionFolders` and `wantsNoColor`.
  - Reuse: `fail.New` with `fail.Internal`, whose exit code is 1, as `config.Find` uses for a folder that is no project. `up.go`'s `startBoard` already sets `PWD` for a child for the same reason.
  - Tests: none, under Testing effort: no bug has been met twice, and VP-1 to VP-5 run the built binary.
  - Layers: CLI only. The API and the MCP tools serve one project; `diskette -C <dir> mcp` picks which.
- Modify: `internal/cli/root.go`, `Execute`: the two flags, the hook, the search for `--no-color` before the first `paintFor`, and the `startup` check for `completion`.
- Modify: `internal/cli/complete.go`, `projectConfig`: takes the command and enters its folders first.
  - Shared defaults: its two callers, `fromConfig` and `fromService`, pass the command they already receive.
  - Reuse: `completeFolder` completes the flag's value, through `completeFlag`.
- Modify: `README.md`, Commands section.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-7, AC-8 | VP-1, VP-5 | Task 1; User Testing Guide |
| US-2 | AC-5 | VP-3 | Task 1; User Testing Guide |
| US-3 | AC-3, AC-4 | VP-2 | Task 1; User Testing Guide |
| US-4 | AC-6, AC-7, AC-8 | VP-4, VP-5 | Task 1; User Testing Guide |

Confidence: high. The order of cobra's checks and its two parses during completion were read in the pinned version's source; Task 1 runs them.

## Phase 1: The two flags

One slice: both are flags of the root command in the same function.

### Task 1: The flags

**Kind:** core (a wrong folder would act on another project)
**Breaking cases:** two relative `-C` flags during completion, which cobra parses twice (targets entering `a/b/a/b`); a project reached through a symbolic link (targets registering the resolved path with `up`).

**Files:**

- Create: `internal/cli/global.go`
- Modify: `internal/cli/root.go`, `internal/cli/complete.go`

**Interfaces:**

- Consumes: `func fail.New(kind fail.Kind, message, hint string) *fail.Error` (check its real signature), `func completeFlag(c *cobra.Command, name string, f cobra.CompletionFunc)`, `func completeFolder(*cobra.Command, []string, string) ([]cobra.Completion, cobra.ShellCompDirective)`
- Produces:

  ```go
  // enterFolders changes the working directory to each of dirs in turn, as cd does. An empty one changes nothing.
  func enterFolders(dirs []string) error
  // completionFolders returns the folders -C names on the command line Tab completes.
  func completionFolders(c *cobra.Command) []string
  // wantsNoColor reports whether args hold --no-color as a flag.
  func wantsNoColor(args []string) bool
  func projectConfig(c *cobra.Command) (*config.Config, error)
  ```

- [x] **Step 1: `enterFolders`.** For each non-empty folder: `os.Stat` it. Not found is `no such folder <dir>` with the hint `check the path given to -C`; a file is `not a folder: <path>` with the same hint; any other failure, or a failed `os.Chdir`, is `cannot open folder <dir>` with the hint `check its permissions`. All are `fail.Internal`, and `<dir>` is the text the user gave. Read the working directory before `os.Chdir`, and after it set `PWD` to the folder when it is absolute, or to the two joined. Clean an absolute folder first: Go's `os.Getwd` ignores a `PWD` that does not name the current folder, but it accepts `link/..` as typed, and a later clean of that path names another folder.
- [x] **Step 2: `wantsNoColor`.** Read the arguments up to `--`. `--no-color` is true, and `--no-color=<value>` is what `strconv.ParseBool` says of the value. The last one counts, as in pflag.
- [x] **Step 3: `Execute`.** Before `paintFor(stdout)` is first called, set `NO_COLOR=1` when `wantsNoColor(args)`. Register the flags, with these usage texts:

  ```go
  root.PersistentFlags().StringArrayP("dir", "C", nil, "run as if started in `dir`")
  root.PersistentFlags().Bool("no-color", false, "print without color, as NO_COLOR=1 does")
  ```

  Complete `dir` with `completeFolder`, and set `PersistentPreRunE` to enter the flag's folders. No command under the root sets a `PersistentPreRun` of its own, which would replace it.
- [x] **Step 4: The release check.** `completion` starts none, with a global flag before it too. `root.Find` gives the root for it, since cobra adds that command only as it runs, so skip the check when `Find` gives the root and the arguments hold `completion`.
- [x] **Step 5: Completion.** `projectConfig` takes the command and enters `completionFolders(c)` before it reads the working directory. `completionFolders` returns the first half of the flag's list, because cobra parses the line twice before it calls a completion function and pflag appends both times.
- [x] **Step 6: Run** `go build -o <scratch>/diskette ./cmd/diskette`, `go vet ./internal/cli`, `gofmt -l internal/cli` and `go test ./internal/cli ./cmd/diskette`. Then run VP-1 to VP-5 with the scratch binary.
- [x] **Step 7: Commit** `feat: add the -C and --no-color global flags`.

### Task 2: The README

**Kind:** peripheral (docs)
**Breaking cases:** N/A: text only.

Covered by: VP-5.

**Files:**

- Modify: `README.md`, Commands section

- [x] **Step 1: Write it.** After the `--help` block, one sentence and a fenced example for `-C`. In the paragraph on color, name `--no-color` beside `NO_COLOR`, with both in the fenced block.
- [x] **Step 2: Commit** `docs: describe -C and --no-color`.

### Testing

- [x] **Unit** · N/A: Testing effort adds no test here. The existing suite covers the commands without the flags.
- [x] **Feature** · N/A: the built binary is run by hand.
- [x] **Verification** · Spec VP-1 to VP-5.

##### Manual *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. Build the branch, and the commit it started from, as two binaries in a scratch folder.
2. Make two scratch projects, a symbolic link to one, an empty folder, a file, and a folder with mode 000. Stay outside all of them.
3. Run VP-1's commands. Set `XDG_STATE_HOME`, `XDG_DATA_HOME`, `XDG_CONFIG_HOME` and `XDG_CACHE_HOME` to scratch folders for `up`, `boards` and `down`, so the real boards are left alone. Expect `boards` to show the link's path.
4. Run VP-2's commands. Expect the messages, exit 1, and no file from `init`.
5. Run `__complete` with VP-3's lines, then Tab in bash on a pseudo-terminal.
6. Run VP-4's commands on a pseudo-terminal, once with the flag and once with the variable, and compare the bytes.
7. Run VP-5's comparison with both binaries, piped.
8. Delete the scratch folders.

## User Testing Guide

*Rehearsed 2026-12-23: driven once, 3 steps corrected to the output the drive showed.*
*Needs you: nothing.*

### Setup

Everything is ready: this branch's build is installed as `diskette`, and the demo folder holds two projects, `work/shop` and `work/blog`, and an empty folder, `work/empty`. To make the demo afresh, from any folder:

```bash
python3 /tmp/claude-1000/s/514520887544/scratchpad/flags-demo-setup.py
```

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. Open a terminal and go to the demo folder, which is no project itself. Every later step runs there:

   ```bash
   cd /tmp/claude-1000/s/514520887544/scratchpad/flags-demo
   ```

2. List the shop's tickets from outside it. Expect `SHOP-0001` to `SHOP-0003`:

   ```bash
   diskette -C work/shop list
   ```

3. Put the flag after the command, in its long form. Expect `BLOG-0001` and `BLOG-0002`:

   ```bash
   diskette list --dir work/blog
   ```

4. Give two folders in a row. Expect the shop's tickets again:

   ```bash
   diskette -C work -C shop list
   ```

5. Set a ticket's body from `notes.md`, which is in the shop's folder. Expect one line with the code and the file's path:

   ```bash
   diskette -C work/shop edit SHOP-0002 --body-file notes.md
   ```

6. Show that ticket. Expect the body `Accept Visa and Mastercard.`:

   ```bash
   diskette -C work/shop show SHOP-0002
   ```

7. Make a project in the empty folder. Expect the diskette logo, then an INFO block that reads `Initialised NEW in docs/dev`:

   ```bash
   diskette -C work/empty init --key NEW --name New
   ```

8. Name a folder that does not exist. Expect an ERROR block that reads `No such folder work/shpo.`, with `Check the path given to -C` dim under it:

   ```bash
   diskette -C work/shpo list
   ```

9. Type this line without pressing Enter, with a space at its end, then press Tab three times. Expect the first press to fill in `SHOP-000`, the part the codes share, and the third to list the shop's three codes with their titles. Press Ctrl+C after it:

   ```bash
   diskette -C work/shop move 
   ```

10. Type this line, press Tab twice, and expect the folders `blog`, `empty` and `shop`. Press Ctrl+C after it:

    ```bash
    diskette -C work/
    ```

11. List the tickets without color. Expect plain text:

    ```bash
    diskette --no-color -C work/shop list
    ```

12. Print the help without color. Expect plain text, with `-C, --dir dir` and `--no-color` under `Flags:`:

    ```bash
    diskette --no-color --help
    ```

13. Mistype a flag before `--no-color`. Expect a plain `error:` line and a `hint:` line, with no red block:

    ```bash
    diskette list --nope --no-color
    ```

### Cleanup

Nothing to undo: the demo folder is separate from every real project. To remove it, from any folder:

```bash
rm -r /tmp/claude-1000/s/514520887544/scratchpad/flags-demo
```
