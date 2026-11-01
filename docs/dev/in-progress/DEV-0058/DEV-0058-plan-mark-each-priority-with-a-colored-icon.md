# Mark each priority with a colored icon and rename Highest and Lowest: Implementation Plan

**Code:** DEV-0058 · **Date:** 2026-11-02 · **Ticket:** [DEV-0058-ticket-mark-each-priority-with-a-colored-icon.md](DEV-0058-ticket-mark-each-priority-with-a-colored-icon.md) · **Spec:** [DEV-0058-spec-mark-each-priority-with-a-colored-icon.md](DEV-0058-spec-mark-each-priority-with-a-colored-icon.md)

**Estimate:** 5 points: 3 phases and 6 tasks.

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** Rename the Highest and Lowest priorities to Critical and Trivial in every interface, keep files that still say the old names working (read as the new names, reported by `check`, rewritten by `doctor --fix`, refused on write), and draw each priority as a Lucide icon in its own contextual color on the board card, the drawer, the priority menu, the New ticket modal and the board filter.

**Design:** Approved by the user on 2026-11-02 against the mockup at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0058/progress/mockup/index.html`: the "Plain" critical icon, the darker light tokens, Critical and Trivial as the names everywhere. Its icon sizes are the reference: 14 px on the card, 16 px in the drawer field, 15 px in the menu.

**Sequencing:** DEV-0059 changes `DropMenu.vue`'s row layout right after this work. This plan's `DropMenu.vue` change is limited to removing the per-level `.prio` rules, drawing `PriorityMark`, and one `--priority-size` declaration on the leading slot.

**Architecture:** `store.CanonicalPriority` reads the old names as the new ones in the one function every reader gets a ticket from, and `checkPriority` refuses them on write with a hint. A new `priority` problem kind in `internal/health` is reported by `check` and `doctor` and repaired by `doctor --fix`. On the web, a `usePriorityMark` composable maps a level to its icon and tone, `PriorityMark.vue` draws it in the token color (with an optional label), and the card, drawer, menu, New ticket modal and filter menu draw that one component.

**Tech stack:** Go 1.26 (`go test ./...`, testscript `.txtar` files under `cmd/diskette/testdata`), Vue 3.5 `<script setup>`, Vitest (node environment, `// @vitest-environment happy-dom` per file where a DOM is needed), ESLint with the repo's local rules, Prettier, Stylelint, cspell, headless Chrome through `playwright-core` for browser checks.

## Global Constraints

- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind (no `Co-Authored-By`, no generated-with line, no session URL). No ticket code, phase, task, Acceptance Criterion or spec reference in code, comments, test names or commit messages.
- Comments in plain words, with no em dash and no en dash. Vue code uses JSDoc 3 tags: `@typedef Props` plus `/** @type {Props} */` on `defineProps`, `@param` and `@returns` on composable functions, `@type` on refs where the type is not obvious, as in `web/src/components/controls/Button.vue` and `web/src/composables/useTicketActions.js`.
- New CSS classes use whole words (`dk-priority-mark`, `dk-priority-icon`, `dk-priority-label`, `dk-priority-value`; never abbreviations).
- Component scripts are wiring only (`local/no-littering`): imports, macros, composable calls, `computed`/`ref` declarations and data constants. A composable file `useX.js` exports exactly one function, `useX` (`local/composable-shape`). A `dk-*` class is written in one component's template only (`local/no-shared-class`) and is not styled in `src/styles/app.css` outside its reduced-motion block (`local/no-global-component-class`). Icon files are one decorative `<svg aria-hidden="true">` painted with `currentColor` (`local/icon-shape`).
- Composables are tested with Vitest in `web/tests/`. Components have no unit tests in this repo; the browser walkthroughs cover them.
- Go tests: `cd /storage/development/lioneil/diskette && go test ./...` exits 0, and `gofmt -l internal cmd` prints nothing, at the end of every Go task. Web: `cd /storage/development/lioneil/diskette/web && npm run lint && npm test && npm run build` exits 0 at the end of every web task; run `npm run format` first when Prettier reports the edited files.
- Prose in help text, schema descriptions and comments follows the repo's writing rules: no em dash or en dash, and no negative parallelisms.
- `$SCRATCH` below is the executing session's scratchpad directory. Browser checks by an agent use headless Chrome through `playwright-core` installed in `$SCRATCH/pw` (`npm install playwright-core` there once; CommonJS scripts: `const { chromium } = require('playwright-core')`, `chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true })`) against `./diskette serve --port <port>` started in the background, its PID written to a file and stopped with `kill` afterwards. The User Testing Guide for the human runs the server in the foreground and stops it with Ctrl+C.

## Code grounding

Go:

- Create: `internal/store/priority.go`: `RenamedPriorities` and `CanonicalPriority`.
- Modify: `internal/store/ticket.go:44`: `Priority: CanonicalPriority(d.Get("priority"))`.
- Modify: `internal/domain/priority.go:3-12`: the five current names in `ranks`, and `Rank` maps old names through `store.CanonicalPriority`.
- Modify: `internal/domain/validate.go:13,33-38`: the list of five names, and the refusal with the `use <new name>` hint for an old name.
- Modify: `internal/index/query.go:27` and `internal/index/index.go:23`: an old name in a `priority=` term selects the new one; schema version 4 to 5 so each clone rebuilds its index.
- Modify: `internal/cli/new.go:41`, `internal/cli/edit.go:90`, `internal/mcpserver/tools.go:60,76`: help and schema text.
- Modify: `internal/health/health.go:24,267` and `internal/health/fix.go:25-45`: the `priority` kind, `priorities()` scan step, `ticketPaths()` helper, and the `renamePriority` repair.
- Test: `internal/store/store_test.go`, `internal/domain/domain_test.go`, `internal/index/query_test.go`, `internal/fail/fail_test.go:21`, `internal/cli/errors_test.go:37`, `internal/httpserver/writes_test.go:118`, `internal/health/health_test.go:46,81`, `cmd/diskette/testdata/edit.txtar:5,7`, `cmd/diskette/testdata/doctor.txtar`.

Web:

- Create: `web/src/components/icons/IconCriticalAlert.vue`, `IconChevronUp.vue`, `IconEqual.vue`, `IconCircleSmall.vue`; `web/src/composables/usePriorityMark.js`.
- Modify: `web/src/components/ticket/PriorityMark.vue`: draw the icon in the tone's token color, with an optional label.
- Modify: `web/src/composables/useFieldMenus.js:5`, `web/src/composables/useBoardView.js:8`: Critical and Trivial.
- Modify: `web/src/composables/useFilterMenu.js:7-14` and `web/src/composables/useBoardFilters.js:30-34`: the Priority filter rows carry `prio`.
- Modify: `web/src/components/board/KanbanCard.vue:35,64-70`: `PriorityMark` with the label, and the `.highest` and `.lowest` overrides removed.
- Modify: `web/src/components/controls/DropMenu.vue:10-12,95-107`: the per-level `.prio` rules removed, `--priority-size: 15px` on the leading slot.
- Modify: `web/src/components/ticket/TicketMeta.vue:92-95,302-304`: the value in the text color, the `.prio.dk-nosq::before` rule removed.
- Modify: `web/src/components/board/NewTicketModal.vue:51-66`: the priority trigger shows the mark.
- Modify: `web/src/styles/imago-tokens.css:1,31-35`: the four darker light tokens and a comment line.
- Test: `web/tests/useFieldMenus.test.js:14`, `web/tests/usePriorityMark.test.js`, `web/tests/useFilterMenu.test.js`, `web/tests/useBoardViewPriority.test.js`, `web/tests/priorityContrast.test.js`.

## Confidence

- Reading the old names in `store.Ticket.API` (`internal/store/ticket.go:44`) reaches every reader: the index inserts from `api.Ticket` (`internal/index/index.go:299`), and `show`, `list`, `/api/v1` and MCP all return tickets from the index or from `API`. The index keeps what it stored, so the schema version bump (`index.go:23`, rebuilt through `isRebuildable` at `index.go:114`, and exercised by `internal/index/index_test.go:130`) is needed for a clone whose files did not change.
- `doctor --fix` rewrites with `Doc.Set` and `store.Write(path, data, d.Hash)`, the sequence `internal/domain/update.go:96-100` uses; `Doc.Set` edits the scalar in place and keeps a trailing comment (`internal/store/store_test.go:21-33` pins this). Mirrors: the problem record and `add` call follow `references` (`internal/health/health.go:267`); the repair's shape and message follow `raise` (`internal/health/fix.go:182`) and `relink` (`internal/health/fix.go:195`).
- The refusal mirrors `invalid` (`internal/domain/validate.go:15-17`) and the host hint style of `checkHandle` (`validate.go:48-62`), which sets its own hint when `fail.Suggest` has none.
- `PriorityMark.vue` is the one place a level is mapped (`DropMenu.vue:63` and `TicketMeta.vue:92` already draw it); `KanbanCard.vue:35` and the two override blocks are the only other priority drawing code, and `useBoardView.js:8` and `useFieldMenus.js:5` are the only web lists of the names.
- A global `.k-meta .i { width: 13px }` rule (`imago-components.css:776`) has the same specificity as a scoped `.dk-priority-icon` rule, so the plan's icon rule uses `.dk-priority-mark .dk-priority-icon` to win.
- Measured contrast of the approved hex values (relative luminance, WCAG): light 4.58 to 5.68, dark 4.57 to 7.77, all at or above 4.5. This plan was not applied to a scratch copy; each task's run steps are the check.
- Between Task 3 and Task 6 the Critical and Trivial squares on the card and in the menu fall back to Gesso's plain `.prio` color, since the `.highest` and `.lowest` rules match nothing. The three phases land as one change, so the interim look is not shipped.

## Batching

- Tasks 1 and 2 go to one implementer (both Go, Task 2 builds on Task 1's `store.RenamedPriorities`).
- Tasks 3 and 4 go to one implementer.
- Tasks 5 and 6 go to one implementer after Task 3 (Task 6 needs Task 5).

---

## Phase 1: The new names, old files and refusals in Go

Every Go interface speaks Critical and Trivial, files with the old names read as the new ones, `check` reports them and `doctor --fix` rewrites them. Testable alone with `go test ./...` and the CLI.

### Task 1: The five names, reads, rank, query and refusal

**Files:**
- Create: `internal/store/priority.go`
- Modify: `internal/store/ticket.go`, `internal/domain/priority.go`, `internal/domain/validate.go`, `internal/index/query.go`, `internal/index/index.go`, `internal/cli/new.go`, `internal/cli/edit.go`, `internal/mcpserver/tools.go`
- Test: `internal/store/store_test.go`, `internal/domain/domain_test.go`, `internal/index/query_test.go`, `internal/fail/fail_test.go`, `internal/cli/errors_test.go`, `internal/httpserver/writes_test.go`, `cmd/diskette/testdata/edit.txtar`

**Interfaces:**
- Produces: `store.RenamedPriorities map[string]string` (`"Highest"` to `"Critical"`, `"Lowest"` to `"Trivial"`) and `store.CanonicalPriority(value string) string`.
- Consumes: `fail.New(kind fail.Kind, message, hint string) error`, `fail.Validation`, `fail.Suggest(value string, options []string) string`.

- [x] **Step 1: Write the failing tests.**

Append to `internal/store/store_test.go`:

```go
func TestCanonicalPriorityReadsAnOldNameAsTheNewOne(t *testing.T) {
	for value, want := range map[string]string{"Highest": "Critical", "Lowest": "Trivial", "High": "High", "Critical": "Critical", "": ""} {
		if got := CanonicalPriority(value); got != want {
			t.Errorf("%q: got %q, want %q", value, got, want)
		}
	}
	d, err := Parse([]byte("---\ntitle: A\npriority: Highest\n---\n"))
	if err != nil {
		t.Fatal(err)
	}
	ticket := &Ticket{Code: "ABC-0001", Path: "/p/docs/dev/todo/ABC-0001/ABC-0001-ticket-a.md", Doc: d}
	if got := ticket.API("/p").Priority; got != "Critical" {
		t.Errorf("the API shape says %q, want Critical", got)
	}
	if got := d.Get("priority"); got != "Highest" {
		t.Errorf("the file's own value changed to %q", got)
	}
}
```

Append to `internal/domain/domain_test.go`:

```go
func TestAWriteNamingARenamedPriorityIsRefusedWithTheNewName(t *testing.T) {
	s := setup(t)
	for old, now := range map[string]string{"Highest": "Critical", "Lowest": "Trivial"} {
		_, err := s.Create(NewTicket{Title: "A", Priority: old})
		if f := fail.As(err); f.Kind != fail.Validation || f.Message != `priority "`+old+`" is not valid` || f.Hint != "use "+now {
			t.Errorf("create %s: got %v (hint %q)", old, err, f.Hint)
		}
		ticket, err := s.Create(NewTicket{Title: "B", Priority: now})
		if err != nil || ticket.Priority != now {
			t.Fatalf("create %s: %+v %v", now, ticket, err)
		}
		if _, err := s.Update(ticket.Code, Edit{Priority: &old}); fail.As(err).Hint != "use "+now {
			t.Errorf("update %s: got %v", old, err)
		}
	}
}

func TestAFileWithAnOldPriorityNameReadsAsTheNewOne(t *testing.T) {
	s := setup(t)
	writeFile(t, s, "docs/dev/todo/ABC-0001/ABC-0001-ticket-old-top.md", "---\ntitle: Old top\npriority: Highest\n---\n")
	writeFile(t, s, "docs/dev/todo/ABC-0002/ABC-0002-ticket-old-bottom.md", "---\ntitle: Old bottom\npriority: Lowest\n---\n")
	if _, err := s.ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	for code, want := range map[string]string{"ABC-0001": "Critical", "ABC-0002": "Trivial"} {
		if got, err := s.Get(code); err != nil || got.Priority != want {
			t.Errorf("%s: got %+v %v, want %s", code, got, err, want)
		}
	}
}

func TestRankRunsFromCriticalToTrivial(t *testing.T) {
	for priority, want := range map[string]int{"Critical": 1, "Highest": 1, "High": 2, "Medium": 3, "Low": 4, "Trivial": 5, "Lowest": 5, "": 3} {
		if got := Rank(priority); got != want {
			t.Errorf("%q: got %d, want %d", priority, got, want)
		}
	}
}
```

Append to `internal/index/query_test.go`:

```go
func TestParseQueryReadsAnOldPriorityNameAsTheNewOne(t *testing.T) {
	q, err := ParseQuery([]string{"priority=Highest", "priority=Low", "priority=Lowest"}, false)
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(q.Priorities, []string{"Critical", "Low", "Trivial"}) {
		t.Errorf("got %v", q.Priorities)
	}
}
```

In `internal/fail/fail_test.go:21` change the options to `[]string{"Critical", "High", "Medium", "Low", "Trivial"}`. In `internal/cli/errors_test.go`, after the `Hihg` check (line 40), add:

```go
	code, stdout, _ = run(t, "edit", "ABC-0001", "--priority", "Highest", "--json")
	if code != 2 || !strings.Contains(stdout, `{"error":{"code":"validation","message":"priority \"Highest\" is not valid","hint":"use Critical"}}`) {
		t.Errorf("renamed priority: %d %s", code, stdout)
	}
```

In `internal/httpserver/writes_test.go`, after the `Hihg` row (line 118), add the row:

```go
		{"POST", "/api/v1/tickets", `{"title":"A","priority":"Lowest"}`, 422, `{"error":{"code":"validation","message":"priority \"Lowest\" is not valid","hint":"use Trivial"}}`},
```

In `cmd/diskette/testdata/edit.txtar` change line 5 to `--priority Critical` and line 7 to `grep '^priority: Critical$' ...`, and after line 9 (the `type: feature` grep) add:

```
# an old priority name is refused with the new one
! diskette edit ABC-0001 --priority Highest
stderr 'priority "Highest" is not valid'
stderr 'use Critical'
grep '^priority: Critical$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
```

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette && go test ./internal/store ./internal/domain ./internal/index 2>&1 | head -20` → build FAIL ("undefined: CanonicalPriority"); `go test ./internal/cli ./internal/httpserver ./cmd/diskette 2>&1 | head -20` → FAIL (`priority "Critical" is not valid` for the edit script, hint mismatch in the two JSON cases).

- [x] **Step 3: Minimal implementation.**

Create `internal/store/priority.go`:

```go
package store

// RenamedPriorities maps each priority name an older file may still hold to the name that replaced it.
var RenamedPriorities = map[string]string{"Highest": "Critical", "Lowest": "Trivial"}

// CanonicalPriority returns the current name of a priority: the new name for a renamed one, and value itself for any
// other.
func CanonicalPriority(value string) string {
	if now, ok := RenamedPriorities[value]; ok {
		return now
	}
	return value
}
```

`internal/store/ticket.go:44`: `Priority: CanonicalPriority(d.Get("priority")),`.

`internal/domain/priority.go`:

```go
package domain

import "github.com/lioneil/diskette/internal/store"

var ranks = map[string]int{"Critical": 1, "High": 2, "Medium": 3, "Low": 4, "Trivial": 5}

// Rank is the priority as a number, Critical 1 to Trivial 5, with Medium for a missing or unknown priority. The old
// names Highest and Lowest rank as Critical and Trivial.
func Rank(priority string) int {
	if r, ok := ranks[store.CanonicalPriority(priority)]; ok {
		return r
	}
	return 3
}
```

`internal/domain/validate.go`: add `"github.com/lioneil/diskette/internal/store"` to the imports, change line 13 to `var priorities = []string{"Critical", "High", "Medium", "Low", "Trivial"}`, and replace `checkPriority` with:

```go
// checkPriority refuses a priority that is not one of the five. A renamed one gets a hint naming its new name, since the
// nearest match by spelling would be the wrong level.
func checkPriority(value string) error {
	if slices.Contains(priorities, value) {
		return nil
	}
	if now, renamed := store.RenamedPriorities[value]; renamed {
		return fail.New(fail.Validation, fmt.Sprintf("priority %q is not valid", value), "use "+now)
	}
	return invalid("priority", value, priorities)
}
```

`internal/index/query.go`: add `"github.com/lioneil/diskette/internal/store"` to the imports and change the case to `q.Priorities = append(q.Priorities, store.CanonicalPriority(value))`. `internal/index/index.go:23`: `const schemaVersion = "5"`.

`internal/cli/new.go:41`: help `"Critical, High, Medium, Low or Trivial (default Medium)"`. `internal/cli/edit.go:90`: `"Critical, High, Medium, Low or Trivial"`. `internal/mcpserver/tools.go:60`: `jsonschema:"Critical, High, Medium, Low or Trivial; Medium when left out"`; `:76`: `jsonschema:"Critical, High, Medium, Low or Trivial"`.

- [x] **Step 4: Run them, watch them pass.** `cd /storage/development/lioneil/diskette && go test ./... 2>&1 | tail -20` → every package `ok`, none FAIL. `gofmt -l internal cmd` prints nothing. `go vet ./...` exits 0.

- [x] **Step 5: Check the help text.** `go build -o /tmp/diskette ./cmd/diskette && /tmp/diskette new --help | grep priority` → `--priority string   Critical, High, Medium, Low or Trivial (default Medium)`; `/tmp/diskette edit --help | grep priority` → the same without the default; `grep -rn "Highest\|Lowest" internal cmd --include=*.go` lists only `internal/store/priority.go`, test files and the unrelated `highest(` sequence helper in `internal/health`.

- [x] **Step 6: Commit.** `cd /storage/development/lioneil/diskette && git add internal cmd && git commit -m "feat: rename the Highest and Lowest priorities to Critical and Trivial"`.

### Task 2: Report and repair the old names in check and doctor

**Files:**
- Modify: `internal/health/health.go`, `internal/health/fix.go`
- Test: `internal/health/health_test.go`, `cmd/diskette/testdata/doctor.txtar`

**Interfaces:**
- Consumes: `store.RenamedPriorities`; `store.Read(path string) (*store.Doc, error)`, `(*Doc).Get(key) string`, `(*Doc).Set(key, value string)`, `(*Doc).Bytes() ([]byte, error)`, `store.Write(path string, data []byte, expectedHash string) (string, error)`; the scanner's `add(kind, code, message string, paths ...string) *finding`.
- Produces: the `priority` kind in `health.Kinds` (last), reported by `Scan` as `{Kind: "priority", Code: <ticket code>, Paths: [<file>], Message: "Highest is now Critical"}`, and repaired by `Fix` with the message `Highest rewritten to Critical`.

- [x] **Step 1: Write the failing tests.**

In `internal/health/health_test.go`, in `TestScanFindsEachKind` change the ABC-0002 split ticket's file (the `write` of `docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md`, line 49) to `"---\ntitle: Split\nparent: ABC-0009\npriority: Highest\n---\n\n[gone](../ABC-0009/ABC-0009-ticket-gone.md)\n"`, and append to the `want` list after the `reference` row:

```go
		{Kind: "priority", Code: "ABC-0002", Paths: []string{"docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md"}, Message: "Highest is now Critical"},
```

Append a new test:

```go
func TestFixRewritesARenamedPriorityAndKeepsTheRestOfTheFile(t *testing.T) {
	cfg := setup(t)
	top := write(t, cfg, "docs/dev/todo/ABC-0001/ABC-0001-ticket-top.md", "---\ntitle: Top\npriority: Highest # agreed in planning\nlabels: [perf]\nupdated: 2026-10-20T09:00:00+08:00\n---\n\nBody.\n")
	bottom := write(t, cfg, "docs/dev/todo/ABC-0002/ABC-0002-ticket-bottom.md", "---\ntitle: Bottom\npriority: Lowest\n---\n")
	write(t, cfg, "docs/dev/todo/ABC-0003/ABC-0003-ticket-fine.md", "---\ntitle: Fine\npriority: High\n---\n")
	if err := os.WriteFile(filepath.Join(cfg.StateDir(), "sequence"), []byte("3\n"), 0o644); err != nil {
		t.Fatal(err)
	}

	fixed, err := Fix(cfg, func(string) (string, error) {
		t.Fatal("nothing to renumber")
		return "", nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if got := kinds(fixed); !slices.Equal(got, []string{"priority", "priority"}) {
		t.Fatalf("fixed %+v", fixed)
	}
	if fixed[0].Message != "Highest rewritten to Critical" || fixed[1].Message != "Lowest rewritten to Trivial" || !fixed[0].Fixed {
		t.Errorf("messages %q %q", fixed[0].Message, fixed[1].Message)
	}
	data, _ := os.ReadFile(top)
	if want := "---\ntitle: Top\npriority: Critical # agreed in planning\nlabels: [perf]\nupdated: 2026-10-20T09:00:00+08:00\n---\n\nBody.\n"; string(data) != want {
		t.Errorf("top:\n%s", data)
	}
	if data, _ := os.ReadFile(bottom); !strings.Contains(string(data), "priority: Trivial\n") {
		t.Errorf("bottom:\n%s", data)
	}
	if left, err := Scan(cfg); err != nil || len(left) != 0 {
		t.Errorf("left %+v %v", left, err)
	}
}
```

Append to `cmd/diskette/testdata/doctor.txtar`, in the script part, after the block that ends with the `diskette check` / `stdout '^no problems$'` that follows `doctor --fix` (before the `# a file that fails to parse` block):

```
# a file that still says Highest is read as Critical, reported by check, and rewritten by doctor --fix
mkdir docs/dev/todo/ABC-0005
cp legacy.md docs/dev/todo/ABC-0005/ABC-0005-ticket-legacy.md
cp five-sequence.txt .diskette/sequence
! diskette check
stdout '^priority  ABC-0005  Highest is now Critical$'
diskette show ABC-0005
stdout 'priority +Critical'
diskette list priority=Critical
stdout 'ABC-0005'
diskette doctor --fix
stdout '^fixed priority  ABC-0005  Highest rewritten to Critical$'
grep '^priority: Critical$' docs/dev/todo/ABC-0005/ABC-0005-ticket-legacy.md
diskette check
stdout '^no problems$'
```

and, in the archive section at the end of the file, add:

```
-- legacy.md --
---
title: Legacy
type: task
priority: Highest
created: 2026-10-20T09:00:00+08:00
updated: 2026-10-20T09:00:00+08:00
---

A ticket written before the rename.
-- five-sequence.txt --
5
```

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette && go test ./internal/health ./cmd/diskette 2>&1 | head -30` → FAIL (`kinds [...]` has no `priority`; the txtar `stdout '^priority  ABC-0005 ...'` does not match).

- [x] **Step 3: Minimal implementation.**

`internal/health/health.go`: add `"priority"` at the end of `Kinds` (line 24):

```go
var Kinds = []string{"parse", "split", "duplicate", "orphan", "sprint", "sequence", "link", "reference", "priority"}
```

in `scan` (the lines that follow `s.copies()`), add `s.priorities()` after `s.references()`; and replace the opening of `references` with a shared helper (the lines that build and sort `paths` become a call):

```go
// ticketPaths lists the paths of the ticket files that parsed, sorted.
func (s *scanner) ticketPaths() []string {
	paths := make([]string, 0, len(s.tickets))
	for path := range s.tickets {
		paths = append(paths, path)
	}
	sort.Strings(paths)
	return paths
}

// references finds a parent or a link that names a code with no ticket.
func (s *scanner) references() {
	for _, path := range s.ticketPaths() {
		... unchanged body ...
	}
}

// priorities finds a ticket file that holds a priority name that was renamed, such as Highest for Critical.
func (s *scanner) priorities() {
	for _, path := range s.ticketPaths() {
		old := s.tickets[path].Get("priority")
		if now, renamed := store.RenamedPriorities[old]; renamed {
			s.add("priority", filepath.Base(filepath.Dir(path)), old+" is now "+now, path)
		}
	}
}
```

`internal/health/fix.go`: extend the doc comment of `Fix` ("... and link problems" becomes "... link and priority problems"), change line 25 to `[]string{"split", "sequence", "duplicate", "link", "priority"}`, add to the `switch kind` after the `link` case:

```go
			case "priority":
				message, err = renamePriority(f.abs[0])
```

and add after `relink`:

```go
// renamePriority writes the current name over a renamed priority in a ticket file. Every other field, a comment on the
// priority line and the updated stamp stay as they were, since the repair is no one's edit. It changes nothing and
// returns "" when the file no longer holds a renamed name.
func renamePriority(path string) (string, error) {
	d, err := store.Read(path)
	if err != nil {
		return "", err
	}
	old := d.Get("priority")
	now, renamed := store.RenamedPriorities[old]
	if !renamed {
		return "", nil
	}
	d.Set("priority", now)
	data, err := d.Bytes()
	if err != nil {
		return "", err
	}
	if _, err := store.Write(path, data, d.Hash); err != nil {
		return "", err
	}
	return old + " rewritten to " + now, nil
}
```

- [x] **Step 4: Run them, watch them pass.** `cd /storage/development/lioneil/diskette && go test ./... 2>&1 | tail -20` → every package `ok`. `gofmt -l internal cmd` prints nothing; `go vet ./...` exits 0.

- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add internal cmd && git commit -m "feat: report and repair the old priority names in check and doctor"`.

### Testing

- [x] **Unit** · `internal/store/store_test.go`: the old names read as the new, the file's own value is unchanged. `internal/domain/domain_test.go`: create and update refuse Highest and Lowest with `use Critical` and `use Trivial`; a hand-written file reads as Critical or Trivial through the index; `Rank` runs 1 to 5 and maps the old names. `internal/index/query_test.go`: an old name in `priority=` selects the new one. `internal/health/health_test.go`: the scan reports the `priority` kind, the fix rewrites it and keeps the comment and the `updated` stamp.
- [x] **Feature** · `cmd/diskette/testdata/edit.txtar` and `doctor.txtar` (run by `go test ./cmd/diskette`): the refusal, `check`, `show`, `list priority=Critical`, `doctor --fix`; `internal/cli/errors_test.go` and `internal/httpserver/writes_test.go` for the CLI and `/api/v1` refusals. `cd /storage/development/lioneil/diskette && go test ./... 2>&1 | tail -20` → all `ok`.
- [x] **Verification** · Spec VP-1 (Go part) and VP-2: tick only after their Verified when holds (use the `verification` skill).

##### Manual *(covers VP-1 Go part, VP-2)*

1. Build: `cd /storage/development/lioneil/diskette && go build -o $SCRATCH/diskette ./cmd/diskette`.
2. Make a scratch project: `mkdir -p $SCRATCH/priority && cd $SCRATCH/priority && git init -q && $SCRATCH/diskette init --key ABC && $SCRATCH/diskette new 'Top' --priority Critical && $SCRATCH/diskette new 'Bottom' --priority Trivial`. Expect `priority: Critical` in `docs/dev/backlog/ABC-0001/ABC-0001-ticket-top.md` and `priority: Trivial` in the second.
3. `$SCRATCH/diskette list` → a table whose `P` column reads 1 for ABC-0001 and 5 for ABC-0002. `$SCRATCH/diskette list priority=Critical` → only ABC-0001.
4. `$SCRATCH/diskette new 'A' --priority Highest; echo $?` → `error: priority "Highest" is not valid`, `hint: use Critical`, then `2`.
5. Hand-write an old file: `mkdir docs/dev/todo/ABC-0003 && printf -- '---\ntitle: Old\ntype: task\npriority: Highest # agreed\n---\n\nBody.\n' > docs/dev/todo/ABC-0003/ABC-0003-ticket-old.md && echo 3 > .diskette/sequence`. `$SCRATCH/diskette show ABC-0003` → `priority   Critical`. `$SCRATCH/diskette check; echo $?` → `priority  ABC-0003  Highest is now Critical`, then `1`.
6. `$SCRATCH/diskette doctor --fix` → `fixed priority  ABC-0003  Highest rewritten to Critical`, then `no problems`. `grep priority docs/dev/todo/ABC-0003/ABC-0003-ticket-old.md` → `priority: Critical # agreed`. `$SCRATCH/diskette check` → `no problems`.
7. Cleanup: `rm -rf $SCRATCH/priority`.

---

## Phase 2: The board's names and the darker light colors

The board offers, filters and sorts by Critical and Trivial, and the light theme's contextual colors pass contrast on every surface. Testable alone with `npm test`.

### Task 3: Critical and Trivial in the board's menus, filters and sort

**Files:**
- Modify: `web/src/composables/useFieldMenus.js:5`, `web/src/composables/useBoardView.js:8`
- Test: `web/tests/useFieldMenus.test.js:14`, `web/tests/useBoardViewPriority.test.js`

**Interfaces:**
- Produces: `useFieldMenus().priorityItems(current)` listing `Critical, High, Medium, Low, Trivial`; `useBoardView().PRIORITY_RANK` as `{ Critical: 0, High: 1, Medium: 2, Low: 3, Trivial: 4 }`.

- [x] **Step 1: Write the failing tests.** In `web/tests/useFieldMenus.test.js:14` change the expectation to `['Critical', 'High', 'Medium', 'Low', 'Trivial']`. Create `web/tests/useBoardViewPriority.test.js`:

```js
// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoardView } = await import('@/composables/useBoardView.js');
  useMeta().meta.value = { dir: '/work/a', columns: [{ name: 'backlog' }] };
  await nextTick();
  return useBoardView();
}

describe('the priority ranks', () => {
  it('run from Critical to Trivial', async () => {
    const { PRIORITY_RANK } = await load();
    expect(PRIORITY_RANK).toEqual({ Critical: 0, High: 1, Medium: 2, Low: 3, Trivial: 4 });
  });
});
```

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useFieldMenus.test.js tests/useBoardViewPriority.test.js` → 2 FAIL (`Highest` where `Critical` is expected).

- [x] **Step 3: Minimal implementation.** `useFieldMenus.js:5`: `const PRIORITIES = ['Critical', 'High', 'Medium', 'Low', 'Trivial'];`. `useBoardView.js:8`: `const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3, Trivial: 4 };`.

- [x] **Step 4: Run them, watch them pass.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useFieldMenus.test.js tests/useBoardViewPriority.test.js` → 2 files passed. `npm run lint && npm test` exits 0.

- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web && git commit -m "feat(web): offer Critical and Trivial in the priority menus, filter and sort"`.

### Task 4: Darker light tokens and the contrast test

**Files:**
- Modify: `web/src/styles/imago-tokens.css:1,31-35`
- Test: `web/tests/priorityContrast.test.js`

**Interfaces:**
- Consumes: the declarations of the light block (`:root {`), `:root[data-theme="dark"]` and `:root:not([data-theme="light"])` in `imago-tokens.css`.
- Produces: a test that fails when a priority token drops below 3:1 as an icon or 4.5:1 as label text on `--surface`, `--bg`, `--surface-2` or `--hover` in any theme.

- [x] **Step 1: Write the failing test.** Create `web/tests/priorityContrast.test.js`:

```js
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/styles/imago-tokens.css', import.meta.url), 'utf8');

// The hex custom properties declared in the first block that follows selector.
function tokens(selector) {
  const open = css.indexOf('{', css.indexOf(selector));
  const body = css.slice(open + 1, css.indexOf('}', open));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => [m[1], m[2]]));
}

const THEMES = {
  light: tokens(':root {'),
  dark: tokens(':root[data-theme="dark"]'),
  'dark by the system setting': tokens(':root:not([data-theme="light"])'),
};
const LEVELS = { critical: 'error', high: 'warning', medium: 'success', low: 'info', trivial: 'secondary' };
const SURFACES = ['surface', 'bg', 'surface-2', 'hover'];

// WCAG relative luminance of a #rrggbb color.
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// WCAG contrast ratio of two #rrggbb colors.
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('the priority colors', () => {
  for (const [theme, values] of Object.entries(THEMES)) {
    for (const [level, token] of Object.entries(LEVELS)) {
      for (const surface of SURFACES) {
        it(`${level} (${token}) reads on ${surface} in the ${theme} theme`, () => {
          const ratio = contrast(values[token], values[surface]);
          expect(ratio, 'as label text').toBeGreaterThanOrEqual(4.5);
          expect(ratio, 'as an icon').toBeGreaterThanOrEqual(3);
        });
      }
    }
  }

  it('reads all five tokens and four surfaces from every block', () => {
    for (const values of Object.values(THEMES)) {
      for (const name of [...Object.values(LEVELS), ...SURFACES]) expect(values[name], name).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});
```

- [x] **Step 2: Run it, watch it fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/priorityContrast.test.js` → FAIL for the light theme on `hover`: `error`, `success`, `info` and `secondary` read below 4.5 (for example `error (--error) reads on hover in the light theme`, `expected 4.4… to be greater than or equal to 4.5`), while `warning` and every dark case pass.

- [x] **Step 3: Minimal implementation.** In `web/src/styles/imago-tokens.css` change only the hex values of the four tokens, keeping each line's spacing:

```css
  --secondary: #5d6974; --secondary-soft: #eceff2;
  --success: #0a764f;   --success-soft: #e2f2ea;
  --warning: #8c5e00;   --warning-soft: #f7edda;
  --error: #c12e2e;     --error-soft: #fcf0f0;
  --info: #386a9e;      --info-soft: #e7eef6;
```

and add under line 1 (`/* Copied verbatim from Gesso v13. */`) the line `/* The light --error, --success, --info and --secondary are darker than Gesso's so label text passes 4.5:1 on --hover; tests/priorityContrast.test.js guards them. */`.

- [x] **Step 4: Run it, watch it pass.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/priorityContrast.test.js` → 61 tests passed (60 combinations and the shape check). `npm run lint && npm test && npm run build` exits 0.

- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web && git commit -m "fix(web): darken the light contextual colors that miss contrast on hovered rows"`.

### Testing

- [x] **Unit** · `web/tests/useFieldMenus.test.js` (the five names in order), `web/tests/useBoardViewPriority.test.js` (ranks), `web/tests/priorityContrast.test.js` (all five tokens on all four surfaces in the light theme and both dark blocks). `cd /storage/development/lioneil/diskette/web && npm test` → all files pass.
- [x] **Feature** · `cd /storage/development/lioneil/diskette/web && npm run lint && npm run build` exit 0.
- [x] **Verification** · Spec VP-4 and the names part of VP-1: tick only after their Verified when holds, including the check that `--error` set back to #cd3131 fails the contrast test (use the `verification` skill).

##### Manual *(covers VP-4)*

1. In `web/src/styles/imago-tokens.css` set the light `--error` back to `#cd3131`, run `cd /storage/development/lioneil/diskette/web && npx vitest run tests/priorityContrast.test.js`: it fails on `error (--error) reads on hover in the light theme`. Restore `#c12e2e` and run it again: it passes.

---

## Phase 3: The icons

Each priority is drawn as its own icon in its own token color on the card, the drawer, the priority menu, the New ticket modal and the filter menu, and the old per-level overrides are gone. Testable alone in the browser.

### Task 5: The icons, the level mapping and the mark

**Files:**
- Create: `web/src/components/icons/IconCriticalAlert.vue`, `IconChevronUp.vue`, `IconEqual.vue`, `IconCircleSmall.vue`; `web/src/composables/usePriorityMark.js`
- Modify: `web/src/components/ticket/PriorityMark.vue`
- Test: `web/tests/usePriorityMark.test.js`

**Interfaces:**
- Produces: `usePriorityMark(level: MaybeRefOrGetter<string>) -> { icon: ComputedRef<Component|null>, tone: ComputedRef<string> }`, where `level` is a priority in any letter case and `tone` is `critical`, `high`, `medium`, `low`, `trivial` or `''`. `PriorityMark.vue` props: `level: string` (default `''`) and `label: string` (default `''`).
- Consumes: the existing `IconChevronDown.vue`.

- [x] **Step 1: Write the failing test.** Create `web/tests/usePriorityMark.test.js`:

```js
import { ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { usePriorityMark } from '@/composables/usePriorityMark.js';
import IconCriticalAlert from '@/components/icons/IconCriticalAlert.vue';
import IconChevronUp from '@/components/icons/IconChevronUp.vue';
import IconEqual from '@/components/icons/IconEqual.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconCircleSmall from '@/components/icons/IconCircleSmall.vue';

describe('usePriorityMark', () => {
  it('maps each level to its icon and tone, in any letter case', () => {
    const cases = [
      ['critical', IconCriticalAlert],
      ['High', IconChevronUp],
      ['MEDIUM', IconEqual],
      ['low', IconChevronDown],
      ['Trivial', IconCircleSmall],
    ];
    for (const [level, icon] of cases) {
      const mark = usePriorityMark(() => level);
      expect(mark.icon.value).toBe(icon);
      expect(mark.tone.value).toBe(level.toLowerCase());
    }
  });

  it('draws nothing for a missing or unknown level', () => {
    for (const level of [undefined, '', 'None', 'Highest']) {
      const mark = usePriorityMark(() => level);
      expect(mark.icon.value).toBeNull();
      expect(mark.tone.value).toBe('');
    }
  });

  it('follows a ref', () => {
    const level = ref('low');
    const mark = usePriorityMark(level);
    expect(mark.tone.value).toBe('low');
    level.value = 'critical';
    expect(mark.tone.value).toBe('critical');
  });
});
```

- [x] **Step 2: Run it, watch it fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePriorityMark.test.js` → FAIL (cannot resolve `@/composables/usePriorityMark.js`).

- [x] **Step 3: Minimal implementation.** Create the icons, each in the form of `IconChevronDown.vue`.

`web/src/components/icons/IconCriticalAlert.vue`:

```vue
<!-- Lucide "diamond" (https://lucide.dev/icons/diamond) with the exclamation mark of "circle-alert" (https://lucide.dev/icons/circle-alert) -->
<template>
  <svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    <path
      d="M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41l-7.59-7.59a2.41 2.41 0 0 0-3.41 0Z"
    />
    <path d="M12 8v4" />
    <path d="M12 16h.01" />
  </svg>
</template>
```

`IconChevronUp.vue` (`<!-- Lucide "chevron-up", https://lucide.dev/icons/chevron-up -->`, one `<path d="m18 15-6-6-6 6" />`), `IconEqual.vue` (`"equal"`, `https://lucide.dev/icons/equal`, `<path d="M5 9h14" />` and `<path d="M5 15h14" />`) and `IconCircleSmall.vue` (`"circle-small"`, `https://lucide.dev/icons/circle-small`, `<circle cx="12" cy="12" r="6" />`), each with the same `<template><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">...</svg></template>` wrapper as `IconChevronDown.vue`.

`web/src/composables/usePriorityMark.js`:

```js
import { computed, markRaw, toValue } from 'vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconChevronUp from '@/components/icons/IconChevronUp.vue';
import IconCircleSmall from '@/components/icons/IconCircleSmall.vue';
import IconCriticalAlert from '@/components/icons/IconCriticalAlert.vue';
import IconEqual from '@/components/icons/IconEqual.vue';

// The icon of each priority, keyed by its lowercase name. The color of each is the token named in PriorityMark.vue.
const ICONS = {
  critical: markRaw(IconCriticalAlert),
  high: markRaw(IconChevronUp),
  medium: markRaw(IconEqual),
  low: markRaw(IconChevronDown),
  trivial: markRaw(IconCircleSmall),
};

/**
 * The icon and tone that mark a priority.
 *
 * @param {import('vue').MaybeRefOrGetter<string|undefined>} level - A priority in any letter case.
 * @returns {{
 *   icon: import('vue').ComputedRef<object|null>,
 *   tone: import('vue').ComputedRef<string>,
 * }} The level's icon component and its lowercase name, or null and an empty string for a missing or unknown level.
 */
export function usePriorityMark(level) {
  const tone = computed(() => {
    const name = String(toValue(level) ?? '').toLowerCase();
    return name in ICONS ? name : '';
  });
  const icon = computed(() => ICONS[tone.value] ?? null);
  return { icon, tone };
}
```

`web/src/components/ticket/PriorityMark.vue` (replace the file):

```vue
<script setup>
import { usePriorityMark } from '@/composables/usePriorityMark.js';

/**
 * The icon that marks a priority, in the priority's own color. Its size is the CSS custom property
 * `--priority-size`, 16px unless a parent sets another.
 *
 * @typedef {Object} Props
 * @property {string} [level=''] - A priority in any letter case. A missing or unknown one draws nothing.
 * @property {string} [label=''] - Text to write beside the icon in the same color.
 */

/** @type {Props} */
const props = defineProps({
  level: { type: String, default: '' },
  label: { type: String, default: '' },
});

const { icon, tone } = usePriorityMark(() => props.level);
</script>

<template>
  <span v-if="icon" :class="['dk-priority-mark', `dk-priority-${tone}`]">
    <component :is="icon" class="dk-priority-icon" />
    <span v-if="label" class="dk-priority-label">{{ label }}</span>
  </span>
</template>

<style scoped>
.dk-priority-mark {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.dk-priority-mark .dk-priority-icon {
  width: var(--priority-size, 16px);
  height: var(--priority-size, 16px);
}
.dk-priority-label {
  font-size: var(--fs-xs);
  font-weight: 600;
}
.dk-priority-critical {
  color: var(--error);
}
.dk-priority-high {
  color: var(--warning);
}
.dk-priority-medium {
  color: var(--success);
}
.dk-priority-low {
  color: var(--info);
}
.dk-priority-trivial {
  color: var(--secondary);
}
</style>
```

- [x] **Step 4: Run it, watch it pass.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePriorityMark.test.js` → 3 passed. `npm run lint && npm test && npm run build` exits 0 (the `local/icon-shape` rule accepts the four new icons).

- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web && git commit -m "feat(web): add the priority icons and draw them from one mark"`.

### Task 6: Draw the mark on the card, drawer, menus, New ticket modal and filter

**Files:**
- Modify: `web/src/components/board/KanbanCard.vue`, `web/src/components/controls/DropMenu.vue`, `web/src/components/ticket/TicketMeta.vue`, `web/src/components/board/NewTicketModal.vue`, `web/src/composables/useFilterMenu.js`, `web/src/composables/useBoardFilters.js`
- Test: `web/tests/useFilterMenu.test.js`

**Interfaces:**
- Consumes: `PriorityMark` props `level` and `label`, and `--priority-size`; menu items `{ key, label, prio?, checked }` (DropMenu draws `PriorityMark` for an item with `prio`, `DropMenu.vue:63`).
- Produces: `useFilterMenu(options, selection).items[i].prio` copied from the option's `prio`; the Priority filter options carry `prio` (the lowercase level).

- [x] **Step 1: Write the failing test.** Create `web/tests/useFilterMenu.test.js`:

```js
import { ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { useFilterMenu } from '@/composables/useFilterMenu.js';

describe('useFilterMenu', () => {
  it('carries the priority mark of an option into its menu item', () => {
    const options = [
      { value: 'Critical', label: 'Critical', prio: 'critical' },
      { value: 'bug', label: 'Bug' },
    ];
    const { items } = useFilterMenu(() => options, ref(['Critical']));
    expect(items.value[0]).toMatchObject({ key: 'Critical', prio: 'critical', checked: true });
    expect(items.value[1].prio).toBeUndefined();
  });
});
```

- [x] **Step 2: Run it, watch it fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useFilterMenu.test.js` → FAIL (`expected undefined to be 'critical'`... the item has no `prio`).

- [x] **Step 3: Minimal implementation.**

`useFilterMenu.js`: update the header comment to `{ value, label, prio?, handle?, nobody? }` and add `prio: o.prio,` after `nobody: o.nobody,` in the item. `useBoardFilters.js` (the `priority` menu, lines 30-34): `.map((v) => ({ value: v, label: v, prio: v.toLowerCase() }))`.

`KanbanCard.vue:35`:

```vue
        <PriorityMark :level="ticket.priority" :label="ticket.priority" />
```

with `import PriorityMark from '@/components/ticket/PriorityMark.vue';` in the script's imports (in the order the file uses). In the style block delete the comment and both rules `/* Priorities Gesso has no tint for take the neighboring one */ .kcard .prio.highest {...} .kcard .prio.lowest {...}` and add:

```css
/* The priority icon is 14px on a card */
.k-meta {
  --priority-size: 14px;
}
```

`DropMenu.vue`: delete the four rules `.dk-menu .mi .prio.highest`, `.dk-menu .mi .prio.highest::before`, `.dk-menu .mi .prio.lowest`, `.dk-menu .mi .prio.lowest::before` (lines 95-107), add `--priority-size: 15px;` to the existing `.dk-menu .mi .check` rule (the one commented "A glyph centers in the fixed slot"), and in the header comment (lines 10-12) change "a prio (a lowercase priority) its square" to "a prio (a lowercase priority) its icon".

`TicketMeta.vue:92-95` becomes:

```vue
        <span class="dk-slot"><PriorityMark :level="prio" /></span>
        <span class="dk-val"
          ><span class="dk-priority-value">{{ ticket.priority || 'None' }}</span></span
        >
```

and in the style block replace the `.prio.dk-nosq::before { display: none; }` rule with:

```css
.dk-priority-value {
  font-weight: 600;
}
```

`NewTicketModal.vue`: add `import PriorityMark from '@/components/ticket/PriorityMark.vue';` and in the trigger `Button` change the lane dot to `v-if` followed by a mark:

```vue
                      <span
                        v-if="s.field === 'lane'"
                        class="status-dot"
                        :style="{ '--dot': columnDot(column) }"
                        aria-hidden="true"
                      ></span>
                      <PriorityMark v-else-if="s.field === 'priority'" :level="form.priority" />
```

- [x] **Step 4: Run it, watch it pass.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useFilterMenu.test.js` → 1 passed. `npm run format` (when Prettier reports a file), then `npm run lint && npm test && npm run build` exits 0. `grep -rn "prio\.\(highest\|lowest\)\|dk-nosq" src` prints nothing.

- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web && git commit -m "feat(web): mark each priority with a colored icon"`.

### Testing

- [x] **Unit** · `web/tests/usePriorityMark.test.js` (level to icon and tone), `web/tests/useFilterMenu.test.js` (the filter rows carry the mark). `cd /storage/development/lioneil/diskette/web && npm test` → all files pass.
- [x] **Feature** · `cd /storage/development/lioneil/diskette/web && npm run lint && npm run build` exit 0.
- [x] **Verification** · Spec VP-1 (board part) and VP-3: tick only after their Verified when holds (use the `verification` skill).

##### Manual *(covers VP-1 board part, VP-3)*

1. Build the board and the binary: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o $SCRATCH/diskette ./cmd/diskette`.
2. Make a scratch project with one ticket per level and one without a priority: `mkdir -p $SCRATCH/marks && cd $SCRATCH/marks && git init -q && $SCRATCH/diskette init --key ABC && for p in Critical High Medium Low Trivial; do $SCRATCH/diskette new "A $p ticket" --priority $p; done`, then `mkdir docs/dev/backlog/ABC-0006 && printf -- '---\ntitle: No priority\ntype: task\n---\n' > docs/dev/backlog/ABC-0006/ABC-0006-ticket-no-priority.md && echo 6 > .diskette/sequence`.
3. Start the server in the background: `cd $SCRATCH/marks && $SCRATCH/diskette serve --port 7758 > $SCRATCH/serve.log 2>&1 & echo $! > $SCRATCH/serve.pid`.
4. Write a script in `$SCRATCH/pw/` that launches Chrome headless, opens http://localhost:7758/board at 1440 × 900, and records `pageerror` events and console errors.
5. On the Backlog lane read each card's priority: expect a diamond with an exclamation mark and the label "Critical" for ABC-0001, an up chevron and "High" for ABC-0002, an equals sign and "Medium" for ABC-0003, a down chevron and "Low" for ABC-0004, a small circle and "Trivial" for ABC-0005, and no icon and no label for ABC-0006. Read `getComputedStyle` of each icon's `color` and expect it to equal the computed value of `--error`, `--warning`, `--success`, `--info` and `--secondary` in turn, and each card label's color to match its icon; each icon 14 px wide. Expect no element with class `prio` in any card.
6. Open http://localhost:7758/board/ABC-0001. In the priority field expect the diamond icon (16 px, `--error`) and the value "Critical" in the text color. Click the field: the menu lists Critical, High, Medium, Low, Trivial, each unchosen row with its icon (15 px; the chosen row shows the tick in the icon's place) in its token color and its label in the text color. Pick "Trivial": the field shows the small circle in `--secondary` and "Trivial", `grep priority docs/dev/backlog/ABC-0001/ABC-0001-ticket-a-critical-ticket.md` in `$SCRATCH/marks` reads `priority: Trivial`, and the card's mark follows. Pick "Critical" again.
7. Press Escape, open the New ticket modal (the `c` key on a card, or the lane's plus button). The Priority field shows the Medium icon (equals sign, `--success`) and "Medium"; open it and expect the five rows, each unchosen row with its icon; pick "High" and expect the up chevron in the field.
8. Close the modal, open the Priority filter in the toolbar: five rows with their icons, Critical first. Tick "Critical": only ABC-0001 stays on the board.
9. Open ABC-0006: the priority field shows no icon and "None".
10. Repeat steps 5 and 6 once with the init script `localStorage.setItem('diskette.theme', 'light')` and once with `localStorage.setItem('diskette.theme', 'dark')`, and save screenshots to `$SCRATCH/pw/marks-dark.png` and `$SCRATCH/pw/marks-light.png`; the icons and labels read clearly on the card and in the open menu in both themes.
11. At 390 × 844 repeat step 5: `document.documentElement.scrollWidth` equals `clientWidth` (no sideways scroll), and each card's icon is still 14 px.
12. Expect no page errors and no console errors.
13. Cleanup: `kill $(cat $SCRATCH/serve.pid)` and `rm -rf $SCRATCH/marks`.

---

## User Testing Guide

*Rehearsed 2026-11-02: driven end to end twice, 8 steps corrected.*
*Needs you: nothing.*

### Setup

1. Build the board and the binary: `cd /storage/development/lioneil/diskette && make build`.
2. Make a scratch project: `mkdir -p /tmp/priority-marks && cd /tmp/priority-marks && git init -q && /storage/development/lioneil/diskette/diskette init --key ABC && for p in Critical High Medium Low Trivial; do /storage/development/lioneil/diskette/diskette new "A $p ticket" --priority $p; done`.
3. Add a ticket written the old way: `mkdir docs/dev/backlog/ABC-0006 && printf -- '---\ntitle: Written before the rename\ntype: task\npriority: Highest\n---\n\nBody.\n' > docs/dev/backlog/ABC-0006/ABC-0006-ticket-written-before-the-rename.md && echo 6 > .diskette/sequence`.
4. In one terminal serve it in the foreground: `cd /tmp/priority-marks && /storage/development/lioneil/diskette/diskette serve --port 7758`.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. Open http://localhost:7758/board at your usual window size. On the Backlog lane each card shows its priority as an icon with its label in one color: a diamond with an exclamation mark for Critical (red), an up chevron for High (amber), an equals sign for Medium (green), a down chevron for Low (blue) and a small circle for Trivial (gray). The ticket "Written before the rename" shows as Critical, like the first card.
2. Open the card "A High ticket". In the drawer the priority field shows the up chevron and "High". Click the High chip in the drawer: the menu lists Critical, High, Medium, Low and Trivial, each with its icon in its color, except the current value, which shows a check mark in place of its icon. Choose "Low": the field and the card change to the down chevron in blue.
3. Press Escape to close the drawer, then open the toolbar's Priority filter: it lists the priorities the tickets use, each with its icon, Critical first. High is missing, since step 2 made its only ticket Low. Tick "Critical": the header reads "2 of 6 tickets", and the first card and "Written before the rename" stay. Press the toolbar's "Clear" button, right of the Sprint filter.
4. Open the New ticket modal (hover a card and press `c`): the Priority field shows the Medium icon and "Medium"; the menu shows the five levels with icons, except Medium, the current value, which shows a check mark in place of its icon.
5. Open Settings (the gear at the top right) and set Theme to Dark, then back to Light: every icon and label stays readable on the cards, the drawer and the open menu.
6. In a second terminal: `cd /tmp/priority-marks && /storage/development/lioneil/diskette/diskette check`. It prints `priority  ABC-0006  Highest is now Critical` and exits 1. Run `/storage/development/lioneil/diskette/diskette edit ABC-0006 --priority Highest`: it prints `error: priority "Highest" is not valid` and `hint: use Critical`, and exits 2.
7. Run `/storage/development/lioneil/diskette/diskette doctor --fix`: `fixed priority  ABC-0006  Highest rewritten to Critical`, then `no problems`. `grep priority docs/dev/backlog/ABC-0006/ABC-0006-ticket-written-before-the-rename.md` reads `priority: Critical`.
8. Narrow the window to 390 px (DevTools device mode): the icons keep their place on the cards, the drawer and the menus, with no sideways scroll.

### Cleanup

1. Press Ctrl+C in the server's terminal.
2. `rm -rf /tmp/priority-marks`.
