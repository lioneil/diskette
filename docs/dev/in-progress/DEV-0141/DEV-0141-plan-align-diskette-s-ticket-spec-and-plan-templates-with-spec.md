# Align Diskette's ticket, spec and plan templates with spec-driven development

Feature plan, two phases. Branch: `feature/DEV-0141-spec-driven-templates`, already checked out. The exact text of every template and skeleton is in `docs/dev/in-progress/DEV-0141/DEV-0141-templates-align-diskette-s-ticket-spec-and-plan-templates-with-spec.md` (the templates document); the approved mockup it follows is `docs/dev/in-progress/DEV-0141/progress/mockup/index.html` (gitignored). Where a step says to copy a block, copy it unchanged from the templates document.

**Goal:** The built-in ticket templates match spec-driven development, `diskette doc` writes a skeleton for a spec and a plan, and this repo's feature template scaffolds the Feature checklist.
**Architecture:** The ticket templates are four embedded files replaced in place. Three new embedded files under `templates/docs/` hold the spec and plan skeleton bodies, and `Doc` adds one lookup, `docSkeleton`, that shares its read order (project file, built-in file, empty body) with the ticket template lookup. This repo's override is a new `.diskette/templates/feature.md`.
**Tech stack:** Go (`embed`, the `internal/domain` service), Vitest for the two editor tests, testscript for the CLI scripts.

## Global constraints

- Commits: a Conventional Commits subject only, no trailers and no AI attribution of any kind. No ticket codes, phase or task labels, or `AC-N` in source files, test names, comments or commit messages. No em dash or en dash anywhere.
- Go has no guide under `docs/wiki/coding/` (its README lists JavaScript, TypeScript, Vue, C++ and Godot): match the surrounding Go style, with a doc comment on each function as the neighbours in `internal/domain/docs.go` have. The JavaScript test edits follow `docs/wiki/coding/javascript/`.
- Never add a lint suppression or a rule exception to make a check pass.
- A server runs in the foreground and is stopped with Ctrl+C before the work ends; none is left running.
- The scratch project for the guide is under `/tmp/claude-1000/-storage-development-lioneil-diskette/018e349f-97da-44e9-869e-e2c80b050230/scratchpad/`, never in this repo.
- A new ticket body, a new document skeleton and a project override each keep the file's trailing newline as the neighbouring code writes it (`WriteDoc` ends content with one newline).

## Code grounding

- Modify: `internal/domain/templates/feature.md`, `bug.md`, `task.md`, `epic.md`: the built-in ticket bodies, replaced with the templates document's Feature (built-in block), Bug, Task and Epic blocks.
- Create: `internal/domain/templates/docs/spec.md`, `plan.md`, `plan-bug.md`: the skeleton bodies, each the templates document's block of that name.
- Modify: `internal/domain/create.go`: the `//go:embed templates/*.md` directive above `var templates embed.FS` also takes `templates/docs/*.md`; `(s *Service) template(typ)` reads through a new shared helper `readTemplate`.
- Modify: `internal/domain/docs.go`: `(s *Service) Doc(code, kind)` writes the skeleton under the title; new `(s *Service) docSkeleton(kind, t)`.
- Modify: `internal/cli/doc.go`: the `Long` text of `docCmd`.
- Modify: `internal/domain/domain_test.go`: new tests, the `### User Story` assertions near the "created: 2026-10-27T14:02:00+08:00" line in the create test and near `Body: "Read the config once."`, and `TestDocAddsAFileOnceAndIgnoresLocalKinds`.
- Modify: `cmd/diskette/testdata/create.txtar` and `edit.txtar`: the `### User Story` greps.
- Modify: `web/tests/fixtures/template-feature.md`, `template-bug.md`, `template-task.md`, and the two tests that read them, `web/tests/useEditorKit.test.js` (`describe('hints')`) and `web/tests/useHints.test.js` (`renders the feature template comments as hint lines and its placeholders as hints`).
- Create: `.diskette/templates/feature.md`: this repo's feature template with the Feature checklist.
- Modify: `CLAUDE.md`: the first sentence of the Feature tickets section, and the pre-pull-request line in Tickets and pull requests.
- Modify: `.github/pull_request_template.md`: the Checks box "Every line of the ticket's Done when is in this branch, or the ticket was split".
- Read only: `internal/httpserver/writes.go` (`(s *Server) doc`) and `internal/httpserver/writes_test.go` (`TestWritesChangeTheFilesAsTheCLIDoes`, whose table posts `{"kind":"spec"}` and compares the route's files with the command's), `internal/mcpserver/tools.go` (no tool calls `Doc`), `web/src/composables/useHints.js` (the hint syntax the skeletons use).

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-5 | VP-1 | Task 1, `TestBuiltInTicketTemplatesHaveTheSpecDrivenSections` in `internal/domain/domain_test.go`; Task 2 for the editor fixtures |
| US-2 | AC-6, AC-7, AC-10, AC-11, AC-12, AC-18 | VP-2, VP-5 | Task 3, `TestDocWritesTheSpecSkeletonUnderTheTitle` and the others in `internal/domain/domain_test.go`; Task 4 for the help text |
| US-3 | AC-8, AC-9, AC-10, AC-11, AC-12, AC-18 | VP-2, VP-5 | Task 3, `TestDocWritesTheFeaturePlanSkeletonForAFeatureAndATask` and `TestDocWritesTheBugfixPlanSkeletonForABug` |
| US-4 | AC-12, AC-13, AC-14 | VP-2, VP-4 | `TestWritesChangeTheFilesAsTheCLIDoes` (read only, run in Task 3), User Testing Guide steps 13 and 14 |
| US-5 | AC-15, AC-18 | VP-3, VP-5 | Task 3, `TestAProjectDocSkeletonOverridesTheBuiltIn` |
| US-6 | AC-16, AC-17 | VP-5 | Task 5, User Testing Guide step 17 |
| US-7 | AC-19 | VP-5 | Task 5, User Testing Guide step 18 |
| US-8 | AC-20, AC-21, AC-22 | VP-6 | Task 2a, Task 2, `web/tests/useEditorKit.test.js`, User Testing Guide step 19 |

---

## Phase 1: Templates and skeletons

The four ticket templates change, `diskette doc` writes the spec and plan skeletons, and the editor tests follow the new text. It ships and tests without Phase 2, which only adds this repo's own checklist override.

### Task 1: The four built-in ticket templates

**Kind:** peripheral (embedded text with one test over its headings)
**Breaking cases:** N/A: a copy of approved text. A project's own template still wins over the new built-in one, which `TestATemplateInTheProjectOverridesTheBuiltIn` in `internal/domain/domain_test.go` already pins and Step 4 runs.

**Files:**

- Modify: `internal/domain/templates/feature.md`, `bug.md`, `task.md`, `epic.md`
- Modify: `internal/domain/domain_test.go`
- Modify: `cmd/diskette/testdata/create.txtar`, `cmd/diskette/testdata/edit.txtar`

**Interfaces:**

- Consumes: `(s *Service) Create(in NewTicket) (api.Ticket, error)` with `NewTicket{Title: string, Type: string}`, whose `Body` is the type's template; `api.Ticket.Body string`.
- Produces: no new signature.

- [x] **Step 1: Write the failing test.** In `internal/domain/domain_test.go` add `TestBuiltInTicketTemplatesHaveTheSpecDrivenSections`, a table over the four types. For each, `setup(t)`, `Create(NewTicket{Title: "Cache the config", Type: <type>})`, then collect the `### ` headings of the ticket's body with the regexp `(?m)^### (.+)$` and assert they equal, in order: feature `Goal`, `Need / Pain / Gain`, `Business Value`, `Out of Scope`, `Additional information`; bug `Description`, `Steps to reproduce`, `Current result`, `Expected result`, `Additional information`; task `Summary`, `Impact`, `Approach`, `Done when`; epic `Goal`, `Business Value`, `Done when`, `Scope`. Also assert no body contains `Acceptance Criteria` or `User Story`, and the feature body contains no `#### ` line.
- [x] **Step 2: Run it, watch it fail.** `go test ./internal/domain/ -run TestBuiltInTicketTemplatesHaveTheSpecDrivenSections -v` fails on the feature heading list (today's template has `User Story` and `Acceptance Criteria`). Record `Failure seen: TestBuiltInTicketTemplatesHaveTheSpecDrivenSections: <the headings comparison line>`.
- [x] **Step 3: Implement.** Copy the templates document's Feature block (the first, built-in one) into `internal/domain/templates/feature.md`, the Bug block into `bug.md`, the Task block into `task.md` and the Epic block into `epic.md`, each without the surrounding fence. Then update the four assertions on today's text: in `domain_test.go` the `"### User Story"` entry in the create test's `want` list becomes `"### Goal"`, and in the test that creates a ticket with `Body: "Read the config once."` the `strings.Contains(file, "### User Story")` check becomes `strings.Contains(file, "### Goal")`; in `cmd/diskette/testdata/create.txtar` the line `grep '### User Story' ...` becomes `grep '### Goal' ...`, and in `edit.txtar` the line `! grep '### User Story' ...` becomes `! grep '### Goal' ...`.
- [x] **Step 4: Run it, watch it pass.** `go test ./internal/domain/ ./cmd/diskette/` passes, including `TestATemplateInTheProjectOverridesTheBuiltIn`.
- [x] **Step 5: Commit.** `feat: write spec-driven ticket templates for the four types`

### Task 2a: The editor keeps italic delimiters and marks around hints

**Kind:** bug (the editor rewrites `_italic_` as `*italic*` and drops bold and italic around a hint, so the approved story line opens on the Markdown tab)
**Breaking cases:** a body mixing `_one_` and `*two*` in one paragraph (targets one delimiter applied to both); a hint as the whole content of a mark, `_<benefit>_` (targets a mark with no text node inside); typing new italic in the editor still writes `*` (targets a default that changed).

**Files:**

- Modify: `web/src/composables/useEditorKit.js`
- Test: `web/tests/useEditorKit.test.js`

**Interfaces:**

- Consumes: `fidelity(body: string) => { serialized: string, isMarkdownNeeded: boolean }` and `createEditor(text, element?)` from `useEditorKit()`; the Italic extension of `@tiptap/starter-kit` 3.32.0, whose `renderMarkdown` in `node_modules/@tiptap/extension-italic/dist/index.js` always writes `*${children}*` and whose `parseMarkdown` calls `helpers.applyMark("italic", helpers.parseInline(token.tokens || []))` on the `em` token; the `Hint` node in `useEditorKit.js` (inline atom, `renderMarkdown: (node) => node.attrs.raw`).
- Produces: no new export; `useEditorKit()` returns the same three functions.

- [x] **Step 1: Write the failing tests.** In `web/tests/useEditorKit.test.js`, under `describe('fidelity')`, add: `keeps italic written with underscores` over `'**As a team lead**, _I want to export_, **so that** _I can share_.\n'` (expect `isMarkdownNeeded` false and `serialized.trimEnd()` equal to the body trimmed); `keeps italic written with asterisks` over the same line with `*` in place of `_`; `keeps both italic delimiters in one paragraph` over `'_one_ and *two*\n'`; `keeps a hint inside bold and italic` over `'**As a <specific role>**, _I want <capability>_, **so that** _<benefit>_.\n'`. Add `writes italic typed in the editor with asterisks`: create an editor over `'word\n'`, select the word, run `toggleItalic`, and expect `getMarkdown().trimEnd()` to be `'*word*'`.
- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- useEditorKit` fails on the underscore, mixed and hint cases (the serialized text has `*` and `**As a** <specific role>`). Record `Failure seen: <test>: <assertion line>`.
- [x] **Step 3: Fix.** In `web/src/composables/useEditorKit.js`, in place of the starter kit's italic (`StarterKit.configure({ italic: false, ... })`), add an Italic extended with one attribute that holds the delimiter, read from the `em` token's `raw` first character in `parseMarkdown` (default `*`), and a `renderMarkdown` that wraps the children in that delimiter. Then make the hint keep the marks around it: find why `**As a <specific role>**` saves as `**As a** <specific role>` (whether the hint node's schema refuses marks, `applyMark` skips atom nodes, or the Markdown writer closes marks around an atom) and fix it at that point, in `useEditorKit.js` only. Write a comment on each extension saying what it keeps and why, in the file's style. Never patch `node_modules`.
- [x] **Step 4: Run them, watch them pass.** `npm --prefix web test -- useEditorKit useHints` passes, with every existing fidelity case (`plain`, `tasks`, the table case) still passing.
- [x] **Step 5: Commit.** `fix(web): keep italic delimiters and the marks around a hint in the editor`

### Task 2: The editor fixtures follow the new templates

**Kind:** peripheral (test fixtures and two tests; the fixtures are what the editor tests read)
**Breaking cases:** N/A: the tests read the built-in templates and this repo's feature template in place; what they cover is stated in Step 3. A new template that does not round-trip through the editor is a finding for the user, not something to fix here (Step 2).

**Files:**

- Delete: `web/tests/fixtures/template-feature.md`, `template-bug.md`, `template-task.md`; the tests read `internal/domain/templates/*.md` and `.diskette/templates/feature.md` in place
- Modify: `web/tests/useEditorKit.test.js`, `web/tests/useHints.test.js`

**Interfaces:**

- Consumes: `useEditorKit() => { createEditor(body: string), fidelity(body: string) => { serialized: string, isMarkdownNeeded: boolean }, linkAddress }` from `@/composables/useEditorKit.js`; `useHints().markedHints` from `@/composables/useHints.js`.
- Produces: no new signature.

- [x] **Step 1: Replace the fixtures.** The fixtures were first copies of the Task 1 blocks. They are deleted: the fidelity loop in `web/tests/useEditorKit.test.js` and the hint tests read `internal/domain/templates/feature.md`, `bug.md`, `task.md` and `epic.md` and `.diskette/templates/feature.md` in place, so a template cannot drift from what the tests cover.
- [x] **Step 2: Run the round-trip first.** `npm --prefix web test -- useEditorKit` runs `opens template-feature.md visually and gives it back unchanged` and its bug and task twins. If one of the three fails (`isMarkdownNeeded` true), stop and report to the user which template, with the serialized text beside the fixture: it means a ticket filed from that template would open on the Markdown tab. Change neither the template nor the editor, since the template text is approved and the editor is outside this ticket.
- [x] **Step 3: Update the two hint tests to count what the new text holds.** In `web/tests/useEditorKit.test.js`, `holds each comment, placeholder and written checkbox of the feature template as a hint` keeps reading the feature template and asserts the `<!--` hints number as many as the fixture has comments (count them in the fixture and write that number) and that `<specific role>` is a hint; its `expect(hints).toContain('[ ]')` moves to a new test, `holds a written checkbox as a hint`, over the inline body `'1. [ ] <!-- a criterion -->\n'`, because the new feature template has no written checkbox. In `web/tests/useHints.test.js`, `renders the feature template comments as hint lines and its placeholders as hints` changes its expected count of `<p><span class="editor-hint">` to the number of comments that stand on their own line in the fixture (the Need / Pain / Gain and Business Value comments, and the Out of Scope list item comment, which also renders as `<li><p>`, so 3), keeps the `specific role` and no-raw-`<!--` and no-`&lt;` assertions, and adds `expect(html).toContain('<span class="editor-hint">capability</span>')`.
- [x] **Step 4: Run them, watch them pass.** `npm --prefix web test -- useEditorKit useHints` passes.
- [x] **Step 5: Commit.** `test(web): read the new ticket templates in the editor tests`

### Task 3: The skeleton lookup and `Doc`

**Kind:** core (the file `Doc` writes for every new spec and plan, and the order a project override wins in)
**Breaking cases:** a bug's plan on a ticket whose type is `bug` versus a task's and a feature's (targets the type test choosing the wrong skeleton, such as a title containing "bug"); an override ending in several blank lines (targets a doubled blank line or a missing final newline); an empty override file (targets treating an empty file as absent and writing the built-in text); `Doc` run twice for the same kind (targets rewriting a document that exists).

**Files:**

- Create: `internal/domain/templates/docs/spec.md`, `internal/domain/templates/docs/plan.md`, `internal/domain/templates/docs/plan-bug.md`
- Modify: `internal/domain/create.go`, `internal/domain/docs.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**

- Consumes: `(s *Service) docSlot(code, kind string) (api.Ticket, *api.DocFile, string, error)`; `store.Write(path string, data []byte, expectedHash string) (string, error)`; `(c *Config) StateDir() string` (the `.diskette` folder); `api.Ticket{Title string, Type string}`; the embedded `templates embed.FS`.
- Produces: `(s *Service) readTemplate(rel string) (string, error)`, which returns `.diskette/templates/<rel>` when the file exists, else the embedded `templates/<rel>`, else an empty string, and returns a read error other than not-exist; `(s *Service) docSkeleton(kind string, t api.Ticket) (string, error)`, which returns the body for kind `spec` (name `spec`) and kind `plan` (name `plan-bug` when `t.Type == "bug"`, else `plan`), read as `readTemplate("docs/" + name + ".md")`, and an empty string for any other kind. `Doc`'s signature is unchanged: `Doc(code, kind string) (api.DocFile, bool, error)`.

- [x] **Step 1: Write the tests.** In `internal/domain/domain_test.go`, with `setup(t)` and `Create` for each ticket:
  - `TestDocWritesTheSpecSkeletonUnderTheTitle`: for a feature titled "Cache the config", `Doc(code, "spec")`'s file equals `"# Cache the config\n\n"` plus the embedded `templates/docs/spec.md` read with `templates.ReadFile`, trimmed of trailing newlines and ended with one; and the `## ` headings of the file, in order, are `Decisions`, `User Stories`, `Acceptance Criteria`, `Design`, `Verification Plan`, `Amendments`; it contains `Where:` and not `Today`; it ends with `## Amendments\n\nNone yet.\n`.
  - `TestDocWritesTheFeaturePlanSkeletonForAFeatureAndATask`: for a feature and a task, the plan file starts with the ticket's title line, a blank line and `**Goal:**`, and holds `## Phase 1` and `## User Testing Guide`.
  - `TestDocWritesTheBugfixPlanSkeletonForABug`: for a bug titled "Fix the bug in the parser" (a title that contains the word `bug`), the plan file starts with the title line, a blank line and `**Expected.**`, holds `## Root cause` and `## Fix`, and holds no `## Phase`.
  - `TestDocWritesTheSkeletonOnEveryTicketType`: `Doc` kind `spec` on a bug, a task and an epic and kind `plan` on an epic each return created true and a file that holds the skeleton's first section (`## Decisions` for the spec, `**Goal:**` for the plan).
  - `TestDocWritesOnlyTheTitleForOtherKinds`: kind `progress` and kind `notes` give exactly `"# Cache the config\n"`.
  - `TestDocLeavesAnExistingDocumentAlone`: `Doc(code, "spec")` twice returns created true then false with the same path, and the file's bytes are the same after the second call.
  - `TestAProjectDocSkeletonOverridesTheBuiltIn`: write `.diskette/templates/docs/spec.md` under `s.Config().StateDir()` as `"## Our own section\n\nSecond line.\n\n\n"`; `Doc(code, "spec")` gives exactly `"# Ship it\n\n## Our own section\n\nSecond line.\n"`; the same ticket's `Doc(code, "plan")` still starts with `**Goal:**`. A second ticket with an empty `.diskette/templates/docs/plan.md` gives exactly its title line and nothing else.
  - Update `TestDocAddsAFileOnceAndIgnoresLocalKinds`: its check `read(t, s, doc.Path) != "# Cache the config\n"` becomes `!strings.HasPrefix(read(t, s, doc.Path), "# Cache the config\n\n")`; the `notes` document it adds stays title-only.
- [x] **Step 2: Run them, watch them fail.** First copy the three skeleton files from Step 3, so the tests' read of the embedded `templates/docs/spec.md` succeeds. Then `go test ./internal/domain/ -run 'TestDoc|TestAProjectDocSkeleton' -v` fails on the content assertions, because `Doc` still writes only the title; a missing-file error does not count. Record `Failure seen: TestDocWritesTheSpecSkeletonUnderTheTitle: <the content comparison line>`.
- [x] **Step 3: Implement.**
  - Copy the templates document's Document skeletons blocks, each without its `# {{title}}` line and the blank line after it and without the fence, into `internal/domain/templates/docs/spec.md`, `plan.md` and `plan-bug.md`.
  - In `internal/domain/create.go`, extend the directive to `//go:embed templates/*.md templates/docs/*.md`, add `readTemplate` with the body `template` has today (project file with `os.ReadFile(filepath.Join(s.cfg.StateDir(), "templates", filepath.FromSlash(rel)))`, then `templates.ReadFile("templates/" + rel)`, an empty string when the built-in is missing), and make `template(typ)` return `s.readTemplate(typ + ".md")`. Keep the doc comment of `template` and write one for `readTemplate`.
  - In `internal/domain/docs.go`, add `docSkeleton` as described under Interfaces, and change `Doc` so it writes `"# " + t.Title + "\n"` and, when `docSkeleton(kind, t)` is not empty, `"\n" + strings.TrimRight(body, "\n") + "\n"` after it. Return a skeleton read error. Extend `Doc`'s doc comment to say a spec or plan gets its skeleton. `WriteDoc` and `docSlot` stay as they are.
- [x] **Step 4: Run them, watch them pass.** The Step 2 command passes; then `go test ./...` passes, including `TestWritesChangeTheFilesAsTheCLIDoes` in `internal/httpserver` (the route and the command write the same spec file) and the httpserver API tests that call `svc.Doc("ABC-0001", "spec")` in `internal/httpserver/api_test.go`. If an API test compared a document's exact content, update it to the skeleton and say so in the commit's report.
- [x] **Step 5: Commit.** `feat: write a skeleton for a ticket's spec and plan`

### Task 4: The `diskette doc` help text

**Kind:** peripheral (help text)
**Breaking cases:** N/A: help text. Covered by User Testing Guide step 15.

**Files:**

- Modify: `internal/cli/doc.go`

**Interfaces:**

- Consumes: `docCmd() *cobra.Command` with its `Long` string.
- Produces: no new signature.

- [x] **Step 1: Edit the `Long` text.** Keep its first sentence, which says it writes `<CODE>-<KIND>-<slug>.md` beside the ticket file and prints its path, or prints the path of the existing document. Add: a spec or a plan is written from a skeleton (a bug's plan from the bugfix one) under the ticket's title; any other kind is written with its title only; a project overrides a skeleton with `.diskette/templates/docs/spec.md`, `plan.md` or `plan-bug.md`.
- [x] **Step 2: Build and read it.** `go build -o /tmp/diskette-templates ./cmd/diskette`, then `/tmp/diskette-templates doc --help` prints the new text. Covered by: User Testing Guide step 15.
- [x] **Step 3: Commit.** `docs: describe the spec and plan skeletons in the diskette doc help`

### Testing

- [x] **Unit** · `internal/domain/domain_test.go`: the four ticket bodies' headings in order with no Acceptance Criteria or User Story; the spec skeleton under the title; the feature plan for a feature and a task; the bugfix plan for a bug whose title says "bug"; a skeleton on every ticket type; a title-only `progress` and `notes`; an existing document left alone; a project override with trailing blank lines and an empty override.
- [x] **Feature** · `cmd/diskette/testdata/create.txtar` and `edit.txtar` (the new template through `diskette new` and `diskette edit`), `internal/httpserver/writes_test.go` `TestWritesChangeTheFilesAsTheCLIDoes` (the route and the command write the same spec), `web/tests/useEditorKit.test.js` and `web/tests/useHints.test.js` over the new fixtures.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and the route test of VP-4: tick after `go test ./...` and `npm --prefix web test` pass and the Manual below holds (use the `verification` skill). VP-4's drawer check is User Testing Guide steps 13 and 14.
  - Ran 2026-11-12: `go test ./...` ok (domain, httpserver, cli, cmd/diskette rerun with `-count=1`), `npm --prefix web test` 1096 passed, and the Manual in a scratch project.
  - AC-1, AC-2, AC-3, AC-4, AC-5: pass (VP-1)
  - AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12: pass (VP-2)
  - AC-15: pass (VP-3)
  - AC-13: pass (VP-4, `TestWritesChangeTheFilesAsTheCLIDoes`); the drawer half of VP-4 (AC-14) is User Testing Guide steps 13 and 14
  - AC-20, AC-21, AC-22: pass on the fidelity tests (VP-6); the board half of VP-6 is User Testing Guide step 19

##### Manual *(covers VP-1, VP-2, VP-3)*

1. Build: `go build -o /tmp/diskette-templates /storage/development/lioneil/diskette/cmd/diskette`.
2. Make the scratch project: `mkdir -p /tmp/claude-1000/-storage-development-lioneil-diskette/018e349f-97da-44e9-869e-e2c80b050230/scratchpad/templates-project`, then `git -C /tmp/claude-1000/-storage-development-lioneil-diskette/018e349f-97da-44e9-869e-e2c80b050230/scratchpad/templates-project init`, then `env -C /tmp/claude-1000/-storage-development-lioneil-diskette/018e349f-97da-44e9-869e-e2c80b050230/scratchpad/templates-project /tmp/diskette-templates init --key SCR --name Scratch`.
3. Add a person and select them: `env -C /tmp/claude-1000/-storage-development-lioneil-diskette/018e349f-97da-44e9-869e-e2c80b050230/scratchpad/templates-project /tmp/diskette-templates team add scratch --name "Scratch User"`, then the same with `whoami scratch`.
4. File one ticket of each type, with the same `env -C ...` prefix: `new "Export sprint tickets"`, `new "Fix CSV quoting" --type bug`, `new "Raise the Go toolchain" --type task`, `new "Export the board" --type epic`. Expect `SCR-0001` to `SCR-0004`.
5. Expect each ticket file's `grep -c "Acceptance Criteria\|User Story"` to print `0`, and `grep '^### '` over `SCR-0003`'s file to print `### Summary`, `### Impact`, `### Approach`, `### Done when`.
6. Run `doc SCR-0001 spec`, `doc SCR-0001 plan`, `doc SCR-0002 plan`, `doc SCR-0004 spec` and `doc SCR-0001 progress`. Expect `grep '^## '` over the `SCR-0001` spec to print the six headings Decisions, User Stories, Acceptance Criteria, Design, Verification Plan, Amendments; the `SCR-0001` plan to start `# Export sprint tickets`, a blank line, `**Goal:**`; the `SCR-0002` plan to start with `**Expected.**` after its title; the `progress` file to hold only its title; and a second `doc SCR-0001 spec` to print the same path and leave the file as it was.
7. Write `.diskette/templates/docs/spec.md` in the scratch project holding `## Our own section` and a second line, run `doc SCR-0003 spec`, and expect the file to hold the title, a blank line and those two lines only; `doc SCR-0003 plan` still gives the built-in plan skeleton.
8. Cleanup: remove the `templates-project` folder.

---

## Phase 2: This repo's checklist override

This repo's feature tickets are scaffolded with the Feature checklist headings, and `CLAUDE.md` says where. It is independent of Phase 1 because the override only needs the template lookup that already exists.

### Task 5: `.diskette/templates/feature.md`, `CLAUDE.md` and the pull request template

**Kind:** peripheral (a template file and one sentence of project guidance)
**Breaking cases:** N/A: a copy of approved text. The 13 headings and their order are checked against `CLAUDE.md` in Step 3 and by User Testing Guide step 17.

**Files:**

- Create: `.diskette/templates/feature.md`
- Modify: `CLAUDE.md`
- Modify: `.github/pull_request_template.md`

**Interfaces:**

- Consumes: the lookup in `readTemplate`, which `diskette new` reaches through `template(typ)`: `.diskette/templates/feature.md` wins over the built-in one.
- Produces: no signature.

- [x] **Step 1: Create the template.** Copy the templates document's Feature block that includes the `### Feature checklist` (the "This repo" block) into `.diskette/templates/feature.md`. It is the built-in feature body with the checklist before Out of Scope: the hint `<!-- fill each item as this project's CLAUDE.md describes it -->`, then the 13 bare `####` headings.
- [x] **Step 2: Edit `CLAUDE.md`.** In the Feature tickets section, change "after Acceptance Criteria and before Out of Scope" to "before Out of Scope" in the first sentence, and add a sentence: `.diskette/templates/feature.md` scaffolds the headings, and the bullets below say what each item asks for. Leave the 13 bullets as they are. In Tickets and pull requests, the line "Before opening a pull request, check the branch against every line of the ticket's **Done when**." becomes: check the branch against the ticket's bar, which is every Acceptance Criterion of a feature's spec, a bug's **Expected result**, or every line of a task's or an epic's **Done when**; keep its second sentence about saying so and splitting the ticket.
- [x] **Step 2b: Edit the pull request template.** In `.github/pull_request_template.md`, the Checks box "Every line of the ticket's Done when is in this branch, or the ticket was split" becomes "The ticket's bar is in this branch (a feature's spec criteria, a bug's Expected result, a task's or an epic's Done when), or the ticket was split".
- [x] **Step 3: Check the headings against `CLAUDE.md`.** Use the Grep tool with pattern `^#### ` on `.diskette/templates/feature.md` and read the 13 titles against the 13 bold item names in `CLAUDE.md`'s Feature tickets list: Settings entry, Keyboard shortcut, Context menu entry, Keyboard navigation, Accessibility, Components and styling, Responsive layout, Read-only board, Empty, loading and error states, Live updates, CLI, MCP and API parity, Bulk operations, Documentation. Covered by: User Testing Guide step 17 for the filed ticket.
- [x] **Step 4: Check the file is tracked.** `git check-ignore -v .diskette/templates/feature.md` prints nothing and exits 1 (the folder's `.gitignore` lists only `lock`, `*.sqlite*` and `local.yml`).
- [x] **Step 5: Commit.** `docs: scaffold the feature checklist and check pull requests against each type's bar`

### Testing

- [x] **Unit** · N/A: the only test is the heading comparison in Task 5 Step 3, which reads a template file; `go test ./...` and `npm --prefix web test` still pass.
- [x] **Feature** · N/A: nothing here changes behaviour a test can pin; User Testing Guide step 17 files a ticket from the override.
- [x] **Verification** · Spec VP-5: tick after Manual steps 1 to 4 below hold and User Testing Guide step 15 prints the help text (use the `verification` skill).
  - Ran 2026-11-12: Manual steps 1 to 4; `go test -count=1 ./...` ok; `npm --prefix web run lint` exit 0.
  - AC-16: pass (VP-5: `.diskette/templates/feature.md` holds the checklist before Out of Scope with the 13 headings in `CLAUDE.md`'s order); the filed ticket is User Testing Guide step 17
  - AC-17, AC-19: pass (VP-5: `CLAUDE.md` lines for Feature tickets and the pre-pull-request check, and the pull request template's Checks box)
  - AC-18: pass (VP-5: `diskette doc --help` names the skeleton and `.diskette/templates/docs/`)

##### Manual *(covers VP-5)*

1. Use the Grep tool with pattern `before Out of Scope` on `CLAUDE.md`. Expect one line, in the Feature tickets section, that also names `.diskette/templates/feature.md`.
2. Use the Grep tool with pattern `Done when` on `CLAUDE.md` and `.github/pull_request_template.md`. Expect the pre-pull-request line and the Checks box to name a feature's spec criteria, a bug's Expected result and a task's or an epic's Done when.
3. Use the Grep tool with pattern `^#### ` on `.diskette/templates/feature.md`. Expect 13 lines in the order above.
4. Expect `go test ./...` to pass and `npm --prefix web run lint` to exit 0 (a final full run for the branch).

---

## User Testing Guide

*Rehearsed 2026-11-12: driven once, 6 steps corrected and re-driven.*

*Needs you: nothing.*

### Setup

1. Build the web board and the binary from the branch: `make -C /storage/development/lioneil/diskette web`, then `go -C /storage/development/lioneil/diskette build -o /tmp/diskette-templates ./cmd/diskette`.
2. Make the scratch project, written so it can be run again: `rm -rf /tmp/claude-1000/-storage-development-lioneil-diskette/018e349f-97da-44e9-869e-e2c80b050230/scratchpad/templates-project`, then `mkdir -p` the same path, then `git -C` that path `init`, then `env -C` that path `/tmp/diskette-templates init --key SCR --name Scratch`, then `env -C` that path `/tmp/diskette-templates team add scratch --name "Scratch User"`, then `env -C` that path `/tmp/diskette-templates whoami scratch`.

In every step below, `P` is `/tmp/claude-1000/-storage-development-lioneil-diskette/018e349f-97da-44e9-869e-e2c80b050230/scratchpad/templates-project`, and `diskette` is `env -C P /tmp/diskette-templates`.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6)*

1. File a feature: `diskette new "Export sprint tickets"`. Expect `SCR-0001` and the path `docs/dev/backlog/SCR-0001/SCR-0001-ticket-export-sprint-tickets.md`.
2. File a bug, a task and an epic: `diskette new "Fix CSV quoting" --type bug`, `diskette new "Raise the Go toolchain" --type task`, `diskette new "Export the board" --type epic`. Expect `SCR-0002`, `SCR-0003` and `SCR-0004`.
3. Read each ticket's sections: `grep '^### ' P/docs/dev/backlog/SCR-0001/SCR-0001-ticket-export-sprint-tickets.md` prints `### Goal`, `### Need / Pain / Gain`, `### Business Value`, `### Out of Scope`, `### Additional information`; the bug's prints `### Description`, `### Steps to reproduce`, `### Current result`, `### Expected result`, `### Additional information`; the task's prints `### Summary`, `### Impact`, `### Approach`, `### Done when`; the epic's prints `### Goal`, `### Business Value`, `### Done when`, `### Scope`. No file holds `Acceptance Criteria` or `User Story`.
4. Add a spec to the feature: `diskette doc SCR-0001 spec`. Expect `docs/dev/backlog/SCR-0001/SCR-0001-spec-export-sprint-tickets.md`.
5. Read the spec: `grep -n '^#\|None yet\|Where:' P/docs/dev/backlog/SCR-0001/SCR-0001-spec-export-sprint-tickets.md`. Expect `# Export sprint tickets` first, then `## Decisions`, `## User Stories`, `## Acceptance Criteria`, `## Design`, `## Verification Plan`, `### VP-1: ...`, `## Amendments` and `None yet.`, and a `Where:` on the story line with no `Today:` anywhere in the file.
6. Add the plans: `diskette doc SCR-0001 plan` and `diskette doc SCR-0002 plan`. Expect the feature's plan to open `# Export sprint tickets`, a blank line and `**Goal:**` and to hold `## Phase 1: ...` and `## User Testing Guide`, and the bug's to open `# Fix CSV quoting`, a blank line and `**Expected.**` and to hold `## Root cause`, `## Fix` and `## Verification` with no `## Phase`.
7. Add a plan to the task: `diskette doc SCR-0003 plan`. Expect the feature plan skeleton, opening `**Goal:**` after the task's title.
8. Add a spec to the bug and a plan to the epic: `diskette doc SCR-0002 spec` and `diskette doc SCR-0004 plan`. Expect each to be written with its skeleton and no refusal.
9. Add a progress note: `diskette doc SCR-0001 progress`. Expect `docs/dev/backlog/SCR-0001/progress/SCR-0001-progress-export-sprint-tickets.md` to be printed and the file to hold only `# Export sprint tickets`.
10. Run `diskette doc SCR-0001 spec` again. Expect the same path printed and the spec file unchanged (`wc -c` of it before and after is the same).
11. Override a skeleton: write `P/.diskette/templates/docs/spec.md` holding `## Our own section` and, on the next line after a blank one, `Second line.`, then `diskette doc SCR-0003 spec`. Expect the new spec to hold `# Raise the Go toolchain`, a blank line, `## Our own section`, a blank line and `Second line.` and nothing else; the plan added to `SCR-0003` in step 7 already holds the built-in skeleton. Then remove the override, `rm P/.diskette/templates/docs/spec.md`, so the next steps write the built-in spec again.
12. Start the board in the foreground: `diskette serve --port 7794`, and open http://127.0.0.1:7794.
13. In a second terminal, file a feature with the same title as `SCR-0001`: `diskette new "Export sprint tickets"`. Expect `SCR-0005`. In the board, open `SCR-0005`, open the drawer's Add a document modal, and add a `spec`. Expect it to be added without an error and listed under Documents; click its Read the spec button to open it in the drawer.
14. Expect the opened spec to show `Overview: one paragraph on what the feature does for its user once built` and the other hint texts in grey italic with no raw `<!--` or `-->`, and the story line `US-1. As a` with `specific role`, `capability` and `benefit` greyed. In the terminal, `cmp P/docs/dev/backlog/SCR-0001/SCR-0001-spec-export-sprint-tickets.md P/docs/dev/backlog/SCR-0005/SCR-0005-spec-export-sprint-tickets.md` prints nothing: the board wrote the same file the command line did.
15. Stop the board with Ctrl+C. Run `diskette doc --help`. Expect it to say a spec or plan is written from a skeleton, a bug's plan from the bugfix one, that other kinds hold only the title, and that a skeleton is overridden in `.diskette/templates/docs/`.
16. Copy this repo's template into the scratch project: `mkdir -p P/.diskette/templates` and `cp /storage/development/lioneil/diskette/.diskette/templates/feature.md P/.diskette/templates/feature.md`.
17. File a feature: `diskette new "Share a board link"`. Expect `grep '^###' ` over its file to print Goal, Need / Pain / Gain, Business Value, Feature checklist, Out of Scope, Additional information in that order with `#### ` headings between Feature checklist and Out of Scope, 13 of them, from Settings entry to Documentation in the order of `CLAUDE.md`'s list, and the hint `fill each item as this project's CLAUDE.md describes it` under Feature checklist.
18. In `CLAUDE.md` of this repo, confirm the Feature tickets section reads "before Out of Scope" and names `.diskette/templates/feature.md`, and the pre-pull-request line under Tickets and pull requests names a feature's spec criteria, a bug's Expected result and a task's or an epic's Done when; the Checks box in `.github/pull_request_template.md` says the same.

19. Back in the board (`diskette serve --port 7794` in the foreground again), open `SCR-0001`'s body in the editor. Expect it to open on the visual tab with `specific role`, `capability` and `benefit` greyed inside bold and italic. Type `Exports take 20 minutes.` into the Need / Pain / Gain paragraph and save. Before the edit, stage the scratch project with `git -C P add -A`, so that `git -C P diff` shows only what the editor changes. Click the body to open the editor. Expect `git -C P diff` after the save to change only the `updated:` line and that paragraph's line, which keeps its `<!-- ... -->` hint and ends with `Exports take 20 minutes.` after it, with the Goal line unchanged. Stop the board with Ctrl+C.

### Cleanup

1. Stop the board if it is running: Ctrl+C in its terminal.
2. `rm -rf /tmp/claude-1000/-storage-development-lioneil-diskette/018e349f-97da-44e9-869e-e2c80b050230/scratchpad/templates-project`
3. `rm /tmp/diskette-templates`
