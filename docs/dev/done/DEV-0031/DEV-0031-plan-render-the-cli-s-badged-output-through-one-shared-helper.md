# Render the CLI's badged output through one shared helper

**Code:** DEV-0031 · **Spec:** [DEV-0031-spec-render-the-cli-s-badged-output-through-one-shared-helper.md](DEV-0031-spec-render-the-cli-s-badged-output-through-one-shared-helper.md)

## Code grounding

- Create: `internal/cli/badge.go`: the badge colors, `sentence()`, `writeBadge()` and the `app` methods `info`, `warn`, `fail`.
- Create: `internal/cli/badge_test.go`: table tests on `writeBadge`.
- Modify: `internal/cli/root.go:19-26` (the `app` struct gains `badged bool`), `:58-90` (drop `errorBadge` and `sentence`, `report` calls `a.fail`), `:146` (`s.Warn` calls `a.warn`), `:161-163` (the refresh loop calls `a.warn`).
- Modify: `internal/cli/serve.go:117-126` (open the browser before `announce`, pass the warnings), `:150-154` (drop `infoBadge` and `warnBadge`, keep `yellow`), `:168-190` (`announce` becomes an `app` method taking a warnings slice).
- Test: `internal/cli/serve_test.go`: a new test asserting the order of the serve warnings when piped.

## Confidence

- One pure writer plus thin methods mirrors `writeTable` in `internal/cli/table.go:24`, which takes `w` and decides color with `terminal(w)`; the pure function gets `color` as a parameter so tests reach the terminal branch without a TTY. Rejected: free functions per writer, which cannot share the "first badge" state between stdout and stderr.
- `terminal()` in `internal/cli/table.go:94` stays as it is, and so does `isTerminal`.

## Global Constraints

- Piped output must stay byte for byte: `error: <message>`, `hint: <hint>`, `warning: <message>`, and `serving <name> at <url>`. The existing tests in `internal/cli/serve_test.go`, `internal/cli/mcp_test.go` and `internal/cli/reindex_test.go` pin these and must pass unchanged.
- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind. No ticket code, phase, task or spec reference in code, comments, test names or commit messages.
- Comments explain what the code does and why, in plain words, and never use an em dash or an en dash.

## Phase 1: One helper for every badged line

### Task 1: The block writer

**Files:**
- Create: `internal/cli/badge.go`
- Create: `internal/cli/badge_test.go`
- Modify: `internal/cli/root.go` (remove `errorBadge` and `sentence`, which move)
- Modify: `internal/cli/serve.go` (remove `infoBadge` and `warnBadge`, which move; `yellow` stays)

**Interfaces:**
- Consumes: `bold`, `dim`, `reset` from `internal/cli/table.go:16-20`.
- Produces: `func writeBadge(w io.Writer, color, first bool, kind badgeKind, message, hint string)` and `func sentence(s string) string`.

- [x] **Step 1: Write the failing test** in `internal/cli/badge_test.go`:

```go
package cli

import (
	"bytes"
	"testing"
)

func TestWriteBadge(t *testing.T) {
	const (
		info = "\x1b[97;44;1m"
		warn = "\x1b[30;43;1m"
		fail = "\x1b[97;41;1m"
		dim  = "\x1b[2m"
		rst  = "\x1b[0m"
	)
	cases := []struct {
		name          string
		color, first  bool
		kind          badgeKind
		message, hint string
		want          string
	}{
		{"plain info", false, true, badgeInfo, "serving Shop at http://localhost:7700", "", "serving Shop at http://localhost:7700\n"},
		{"plain warning", false, true, badgeWarn, "links were not rewritten: denied", "", "warning: links were not rewritten: denied\n"},
		{"plain error with hint", false, true, badgeError, "unknown column nowhere", "run diskette list", "error: unknown column nowhere\nhint: run diskette list\n"},
		{"plain error without hint", false, false, badgeError, "boom", "", "error: boom\n"},
		{"first info", true, true, badgeInfo, "serving Shop at http://localhost:7700", "", "\n  " + info + " INFO " + rst + " Serving Shop at http://localhost:7700\n\n"},
		{"later warning", true, false, badgeWarn, "the board has no login", "", "  " + warn + " WARN " + rst + " The board has no login.\n\n"},
		{"first warning keeps its own stop", true, true, badgeWarn, "is it open?", "", "\n  " + warn + " WARN " + rst + " Is it open?\n\n"},
		{"first error with hint", true, true, badgeError, "unknown column nowhere", "run diskette list", "\n  " + fail + " ERROR " + rst + " Unknown column nowhere.\n\n  " + dim + "Run diskette list" + rst + "\n\n"},
		{"later error without hint", true, false, badgeError, "boom", "", "  " + fail + " ERROR " + rst + " Boom.\n\n"},
	}
	for _, c := range cases {
		var b bytes.Buffer
		writeBadge(&b, c.color, c.first, c.kind, c.message, c.hint)
		if b.String() != c.want {
			t.Errorf("%s:\n got %q\nwant %q", c.name, b.String(), c.want)
		}
	}
}
```

- [x] **Step 2: Run it, watch it fail**: `go test ./internal/cli -run TestWriteBadge` → FAIL to compile (`undefined: badgeKind`, `undefined: writeBadge`).
- [x] **Step 3: Minimal implementation.** Create `internal/cli/badge.go`, and delete `errorBadge` and `sentence` from `internal/cli/root.go` and `infoBadge` and `warnBadge` from the `const` block in `internal/cli/serve.go` (leave `yellow` there):

```go
package cli

import (
	"fmt"
	"io"
	"strings"
)

// badgeKind is the level of a badged line: INFO, WARN or ERROR.
type badgeKind int

const (
	badgeInfo badgeKind = iota
	badgeWarn
	badgeError
)

const (
	infoBadge  = "\x1b[97;44;1m"
	warnBadge  = "\x1b[30;43;1m"
	errorBadge = "\x1b[97;41;1m"
)

// sentence starts s with a capital and ends it with a full stop, for a badged line.
func sentence(s string) string {
	if s == "" {
		return s
	}
	s = strings.ToUpper(s[:1]) + s[1:]
	if !strings.ContainsAny(s[len(s)-1:], ".?!") {
		s += "."
	}
	return s
}

// capital starts s with a capital letter.
func capital(s string) string {
	if s == "" {
		return s
	}
	return strings.ToUpper(s[:1]) + s[1:]
}

// writeBadge writes one INFO, WARN or ERROR message to w. With color it writes a badged block: a blank line above it
// when it is the command's first, the badge and the message, the dimmed hint under a blank line, and a closing blank
// line, so a run of blocks is one blank line apart. Without color it writes the plain lines scripts read: the INFO
// message alone, "warning: " before a warning, and "error: " and "hint: " lines for an error.
func writeBadge(w io.Writer, color, first bool, kind badgeKind, message, hint string) {
	if !color {
		switch kind {
		case badgeInfo:
			fmt.Fprintln(w, message)
		case badgeWarn:
			fmt.Fprintln(w, "warning: "+message)
		case badgeError:
			fmt.Fprintln(w, "error: "+message)
			if hint != "" {
				fmt.Fprintln(w, "hint: "+hint)
			}
		}
		return
	}
	var b strings.Builder
	if first {
		b.WriteString("\n")
	}
	switch kind {
	case badgeInfo:
		// An INFO line ends with an address, which a full stop would run into.
		b.WriteString("  " + infoBadge + " INFO " + reset + " " + capital(message) + "\n")
	case badgeWarn:
		b.WriteString("  " + warnBadge + " WARN " + reset + " " + sentence(message) + "\n")
	case badgeError:
		b.WriteString("  " + errorBadge + " ERROR " + reset + " " + sentence(message) + "\n")
	}
	if hint != "" {
		b.WriteString("\n  " + dim + capital(hint) + reset + "\n")
	}
	b.WriteString("\n")
	_, _ = io.WriteString(w, b.String())
}
```

- [x] **Step 4: Run it, watch it pass**: `go test ./internal/cli -run TestWriteBadge` → PASS. Then `go build ./...` → exit 0 (the old call sites still compile, since the constants and `sentence` kept their names).
- [x] **Step 5: Commit**: `git add internal/cli && git commit -m "refactor(cli): write badged lines through one function"`.

### Task 2: The app methods and every call site

**Files:**
- Modify: `internal/cli/badge.go` (add the methods)
- Modify: `internal/cli/root.go:19-26`, `:72-90`, `:146`, `:161-163`
- Modify: `internal/cli/serve.go:117-126`, `:168-190`
- Test: `internal/cli/serve_test.go`

**Interfaces:**
- Consumes: `func writeBadge(w io.Writer, color, first bool, kind badgeKind, message, hint string)` from `internal/cli/badge.go`; `func terminal(w io.Writer) (bool, int)` from `internal/cli/table.go:94`; `var openBrowser func(url string) error` from `internal/cli/serve.go:35`; `const openWarning string` and `func editWarning(s *domain.Service) string` from `internal/cli/serve.go`.
- Produces: `func (a *app) info(message string)`, `func (a *app) warn(message string)`, `func (a *app) fail(message, hint string)`, `func (a *app) announce(name, url string, warnings []string)`.

- [x] **Step 1: Write the failing test.** Append to `internal/cli/serve_test.go` (it already imports `errors` and `strings`, and has the helpers `run`, `openWith` and `serveHost`):

```go
func TestServeWarningsKeepTheirOrderWhenPiped(t *testing.T) {
	t.Chdir(t.TempDir())
	for _, args := range [][]string{{"init", "--key", "ABC", "--name", "Shop"}, {"team", "add", "ada", "--name", "Ada Lovelace"}, {"whoami", "ada"}} {
		if code, _, stderr := run(t, args...); code != 0 {
			t.Fatalf("%v: %s", args, stderr)
		}
	}
	openWith(t, errors.New("no browser"))
	line, stderr := serveHost(t, "0.0.0.0", "serve", "--http", "--open", "--port", "0")
	want := "warning: " + openWarning + "\n" +
		"warning: devices on your network can edit tickets as ada\n" +
		"warning: could not open a browser: no browser\n"
	if stderr.String() != want || !strings.HasPrefix(line, "serving Shop at http://") {
		t.Errorf("line %q\nstderr %q\nwant   %q", line, stderr, want)
	}
}
```

- [x] **Step 2: Run it, watch it fail**: `go test ./internal/cli -run TestServeWarningsKeepTheirOrderWhenPiped`. Today the browser warning is written after the address, while `serveHost` may already be reading stderr, so the test either fails on the comparison or is racy. If it passes as written, still continue: Step 3 makes the order hold by construction, with the browser opened before anything is printed.
- [x] **Step 3: Implement.**

Add `badged bool` to the `app` struct in `internal/cli/root.go`:

```go
type app struct {
	json bool
	// exit is the exit code when the command succeeds: check sets 1 when it finds a problem.
	exit   int
	stdin  io.Reader
	stdout io.Writer
	stderr io.Writer
	// badged is true once a badged block reached a terminal, so the next block needs no blank line above it.
	badged bool
}
```

Append the methods to `internal/cli/badge.go`:

```go
// badge writes one message to w, badged when w is a terminal.
func (a *app) badge(w io.Writer, kind badgeKind, message, hint string) {
	color, _ := terminal(w)
	writeBadge(w, color, !a.badged, kind, message, hint)
	if color {
		a.badged = true
	}
}

// info prints a status line on stdout.
func (a *app) info(message string) { a.badge(a.stdout, badgeInfo, message, "") }

// warn prints a warning on stderr.
func (a *app) warn(message string) { a.badge(a.stderr, badgeWarn, message, "") }

// fail prints an error and its hint on stderr.
func (a *app) fail(message, hint string) { a.badge(a.stderr, badgeError, message, hint) }
```

Replace `report` in `internal/cli/root.go`:

```go
// report prints err (as the error shape with --json, badged on a terminal) and returns its exit code.
func (a *app) report(err error) int {
	f := fail.As(err)
	if a.json {
		_ = a.encode(api.ErrorEnvelope{Error: api.Error{Code: string(f.Kind), Message: f.Message, Hint: f.Hint}})
	} else {
		a.fail(f.Message, f.Hint)
	}
	return fail.ExitCode(f)
}
```

In `service`, replace the `s.Warn` line with `s.Warn = a.warn`. In `fresh`, replace the loop body: `for _, w := range ch.Warnings { a.warn(w) }`. Remove the `strings` import from `root.go` if the compiler reports it unused.

In `internal/cli/serve.go`, replace the `announce(...)` call and the `if browse { ... }` block after it with:

```go
				var warnings []string
				if open {
					warnings = append(warnings, openWarning)
				}
				if edits != "" {
					warnings = append(warnings, edits)
				}
				if browse {
					if err := openBrowser("http://" + shown); err != nil {
						warnings = append(warnings, "could not open a browser: "+err.Error())
					}
				}
				a.announce(s.Config().Project.Name, "http://"+shown, warnings)
```

Replace the `announce` function with:

```go
// announce prints the board's address and the warnings, then on a terminal how to stop the server.
func (a *app) announce(name, url string, warnings []string) {
	a.info("serving " + name + " at " + url)
	for _, w := range warnings {
		a.warn(w)
	}
	if color, _ := terminal(a.stdout); color {
		fmt.Fprintf(a.stdout, "  %sPress %sCtrl+C%s%s to stop the server.%s\n\n", dim, reset+yellow, reset, dim, reset)
	}
}
```

Remove imports the compiler reports unused in `serve.go` (`io` may still be used elsewhere in the file; let `go build` decide).

- [x] **Step 4: Run it, watch it pass**: `go test ./internal/cli` → PASS, including `TestServeWarningsKeepTheirOrderWhenPiped`, `TestServeKeepsServingWhenTheBrowserDoesNotOpen`, `TestServeAllowWritesWarnsThatDevicesCanEdit`, and the `hint:` checks in `mcp_test.go` and `reindex_test.go`. Then `go vet ./internal/cli` → no output.
- [x] **Step 5: Commit**: `git add internal/cli && git commit -m "refactor(cli): badge every info, warning and error line through the app"`.

### Testing

- [x] **Unit** · `internal/cli/badge_test.go`: `TestWriteBadge` covers each kind with color on and off, the first block and later ones, and a hint present and absent, against exact strings.
- [x] **Feature** · `internal/cli/serve_test.go`: `TestServeWarningsKeepTheirOrderWhenPiped` pins the three piped warnings in order and the `serving Shop at http://` line; the existing serve, mcp and reindex tests pin the other plain lines. `go test ./...` → 0 failures.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4: tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-2, VP-4)*

1. Build the binary: `cd /storage/development/lioneil/diskette && go build -o /tmp/diskette ./cmd/diskette`.
2. Search for stray writers: `grep -n 'warning: \|error: \|hint: \|INFO\|WARN\|ERROR\|\\x1b\[97\|\\x1b\[30' internal/cli/*.go | grep -v _test.go`. Expect hits only in `internal/cli/badge.go`.
3. Run the error on a pseudo terminal: `script -qc "/tmp/diskette move DEV-9999 todo" /dev/null | cat -A`. Expect a first line that is empty (`$`), then `  ^[[97;41;1m ERROR ^[[0m ...` ending in a full stop, an empty line, the dimmed hint, and one empty line at the end.
4. Run the same piped: `/tmp/diskette move DEV-9999 todo 2>&1 | cat -A`. Expect `error: ...$` and, when the error has a hint, `hint: ...$`, with no escape codes and no empty lines.
5. Run serve on a pseudo terminal, in a scratch project (the browser failure is covered by `TestServeWarningsKeepTheirOrderWhenPiped`): `cd "$(mktemp -d)" && /tmp/diskette init --key ABC --name Shop && script -qc "timeout 2 /tmp/diskette serve --http --port 0" /dev/null | cat -A`. Expect an empty line, the INFO block (`Serving Shop at http://...` with no full stop), an empty line, each WARN block one empty line apart, then `  ^[[2mPress ...Ctrl+C...` and one empty line.
6. Cleanup: `rm /tmp/diskette` and remove the scratch folder made in step 5.

## User Testing Guide

*Rehearsed 2026-11-01: driven end to end, 1 step corrected.*
*Needs you: Setup step 2 (a real terminal; the rehearsal used a pseudo terminal).*

### Setup

1. Build the binary: `cd /storage/development/lioneil/diskette && go build -o /tmp/diskette ./cmd/diskette`.
2. Open a real terminal (needs you: the badges only show on an interactive terminal).

### Walkthrough *(covers VP-4)*

1. In the repo, run `/tmp/diskette move DEV-9999 todo`. Expect a blank line, a red `ERROR` badge with a sentence ending in a full stop, a blank line, the dimmed hint, and a blank line before the prompt.
2. Run `/tmp/diskette move DEV-9999 todo 2>&1 | cat`. Expect the plain `error:` line, and a `hint:` line when there is a hint, with no colors and no blank lines.
3. Run `/tmp/diskette serve --http --port 0`. Expect a blank line, a blue `INFO` badge reading `Serving diskette at http://...` with no full stop, a blank line, a yellow `WARN` badge about the board having no login, a blank line, a second `WARN` about devices editing tickets, a blank line, then `Press Ctrl+C to stop the server.` Press Ctrl+C.
4. Run `/tmp/diskette serve --http --port 0 2>&1 | cat`, read the lines, then press Ctrl+C. Expect `serving diskette at http://...`, then `warning: the board has no login, ...`, then `warning: devices on your network can edit tickets as ...`, with no colors and no Ctrl+C line.

### Cleanup

1. `rm /tmp/diskette`.
