# Align Diskette's ticket, spec and plan templates with spec-driven development

Each ticket type's template holds only what tracks the work, and `diskette doc` writes a ready skeleton for a spec and for a plan. A user filing a feature, bug, task or epic gets sections with hints that say what to write, and a feature ticket carries one Goal story and no acceptance criteria, because its spec holds the numbered stories and the criteria. Adding a spec or a plan, from the command line or the board, gives a document with the sections the spec-driven workflow expects, in the project's own words when the project overrides a skeleton. This repo's feature tickets also get the Feature checklist headings from its own template, and its pre-pull-request check names each type's bar.

## Decisions

- **The four built-in ticket templates change to the text in the templates document.** Feature, bug, task and epic bodies follow the approved mockup, and none has Acceptance Criteria. A feature's criteria are in its spec, a bug's bar is its Expected result, and a task's and an epic's is their `### Done when` list. Rejected: keeping a short criteria list on the ticket, which is how a ticket and its spec came to hold two versions (DEV-0085 in Tekton had nine criteria on the ticket and eleven in its spec).
- **The types stay `feature`, `task`, `bug` and `epic`.** There is no `spike` type (the user, 2026-11-12) and no story type: a feature is the sprint unit and its spec holds its stories.
- **The Feature checklist is this repo's own override, not part of the built-in feature template.** `.diskette/templates/feature.md` holds the built-in feature template plus a `### Feature checklist` before `### Out of Scope`, as the 13 bare `####` headings under the one hint `<!-- fill each item as this project's CLAUDE.md describes it -->`. What each item asks for is written only in `CLAUDE.md`. Rejected: moving the checklist into the spec's Design, where it would repeat the ticket's sizing facts, and writing each item's question into the template, which would give `CLAUDE.md` and the template two copies to keep in step.
- **`Doc` writes a skeleton for the kinds `spec` and `plan`.** `diskette doc` and the board's add-document route both call `Doc`, so both get it. A spec gets `spec.md`. A plan gets `plan-bug.md` when the ticket's type is `bug`, else `plan.md`, so a task's optional plan uses `plan.md`. Any other kind keeps today's title-only document. Rejected: a skeleton for every kind, because `progress` and the project's own kinds are free-form notes.
- **Nothing is refused.** A spec on a bug, task or epic, or a plan on an epic, gets the skeleton a feature's would. Rejected: refusing by type, because a bug that amends its feature's spec, or a task with an optional plan, is a real case and the ticket types already say which documents they use.
- **A skeleton file holds the body after the title, and `Doc` writes `# <ticket title>`, a blank line, then the body.** This needs no placeholder syntax for the title. Rejected: a `{{title}}` marker in the skeleton, which ticket templates use but which is a second substitution to keep in step with the title line `Doc` already writes.
- **Built-in skeletons are `internal/domain/templates/docs/spec.md`, `plan.md` and `plan-bug.md`.** A project overrides any of them in `.diskette/templates/docs/`, with the same lookup `template(typ)` uses for ticket bodies: the project file when present, else the built-in one, else an empty body.
- **Specs and plans use `##` sections and tickets keep `###`.** The skeleton placeholders are hints (HTML comments and `<placeholder>` words), which the board greys, as it does in a ticket.
- **The spec skeleton follows agent-kit's spec template, and a story carries `Where:` and no `Today:`.** Planning, delegating and verification read Where, and nothing reads Today (agent-kit dropped it on 2026-11-12). The skeleton keeps `## Amendments` reading `None yet.`
- **The plan skeleton follows agent-kit's feature plan without its "For agentic workers" line, the rehearsal line and any Confidence section.** The first names agent-kit's skills, the second is written by the rehearsal, and rejected alternatives are in the spec's Decisions. The bugfix plan leaves out Env, Exception, Trigger, First seen and Steps to reproduce, which the bug ticket holds, and keeps Expected, Where, Code grounding, Root cause, Fix and Verification.
- **This repo's pre-pull-request check names each type's bar.** `CLAUDE.md`'s Tickets and pull requests section and the Checks list in `.github/pull_request_template.md` check the branch against "the ticket's Done when", which a feature ticket no longer has. Both name the bar by type: a feature's spec criteria, a bug's Expected result, and a task's or an epic's Done when.
- **The board's editor keeps a story's formatting as written.** The editor saves `_italic_` as `*italic*` and drops bold and italic around a hint, so the feature template's Goal line, and any story filled in with `_italic_`, opens on the Markdown tab. The editor keeps the italic delimiter the source used and keeps a hint inside the marks around it (the user, 2026-11-12). Rejected: a Goal line with no marks, which leaves filled-in stories on the Markdown tab, and marks on the fixed words only, which formats the wrong half of the story.
- **No new MCP tool.** `write_doc` writes the agent's own content, and an agent can create the skeleton with `diskette doc` first. Existing tickets and documents are not rewritten.

## User Stories

**US-1. As a Diskette user filing a ticket**, _I want `diskette new` to give a feature, bug, task or epic the sections that type needs_, **so that** _I fill in what tracks the work and write no criteria that its spec holds_. Where: this ticket.

**US-2. As a Diskette user starting a spec**, _I want `diskette doc CODE spec` to write the spec skeleton_, **so that** _I start from the sections, the numbered story form and the criteria form the spec-driven workflow expects_. Where: this ticket.

**US-3. As a Diskette user starting a plan**, _I want `diskette doc CODE plan` to write the feature plan skeleton, or the bugfix plan skeleton on a bug_, **so that** _I start from the sections the type of work needs_. Where: this ticket.

**US-4. As a Diskette user in the board**, _I want the drawer's add-document action to write the same skeleton, with its hints greyed_, **so that** _a spec or plan added from the board is the same document the command line writes_. Where: this ticket.

**US-5. As a project maintainer**, _I want to override a skeleton in `.diskette/templates/docs/`_, **so that** _my team's specs and plans start from our own sections_. Where: this ticket.

**US-6. As a Diskette contributor filing a feature ticket in this repo**, _I want the Feature checklist headings scaffolded by the feature template_, **so that** _I answer each item `CLAUDE.md` describes and leave none for a later ticket to discover_. Where: this ticket.

**US-7. As a Diskette contributor opening a pull request**, _I want the pre-pull-request check to name the bar of the ticket's type_, **so that** _a feature is checked against its spec's criteria and a bug against its Expected result_. Where: this ticket.

**US-8. As someone editing a ticket in the board**, _I want a story written as `**As a <role>**, _I want <capability>_` to open in the visual editor and save back as written_, **so that** _the editor never rewrites my formatting or sends me to the Markdown tab_. Where: this ticket.

## Acceptance Criteria

- AC-1: When the user runs `diskette new` for a feature with no project template, the CLI shall write a body with the sections Goal, Need / Pain / Gain, Business Value, Out of Scope and Additional information, in that order. (US-1)
- AC-2: When the user runs `diskette new` for a bug with no project template, the CLI shall write a body with the sections Description, Steps to reproduce, Current result, Expected result and Additional information, in that order. (US-1)
- AC-3: When the user runs `diskette new` for a task with no project template, the CLI shall write a body with the sections Summary, Impact, Approach and Done when, in that order. (US-1)
- AC-4: When the user runs `diskette new` for an epic with no project template, the CLI shall write a body with the sections Goal, Business Value, Done when and Scope, in that order. (US-1)
- AC-5: The built-in ticket templates shall have no Acceptance Criteria or User Story section. (US-1)
- AC-6: When the user runs `diskette doc CODE spec` on a ticket with no spec, the CLI shall write a document that opens with `# <ticket title>` and a blank line, followed by the text of the spec skeleton. (US-2)
- AC-7: The spec skeleton shall have the sections Decisions, User Stories, Acceptance Criteria, Design, Verification Plan and Amendments, in that order, each as a `##` heading, with the story form carrying `Where:` and no `Today:`, and Amendments reading `None yet.` (US-2)
- AC-8: When the user runs `diskette doc CODE plan` on a ticket whose type is not `bug`, the CLI shall write a document that opens with `# <ticket title>` and a blank line, followed by the text of the feature plan skeleton. (US-3)
- AC-9: When the user runs `diskette doc CODE plan` on a bug, the CLI shall write a document that opens with `# <ticket title>` and a blank line, followed by the text of the bugfix plan skeleton. (US-3)
- AC-10: When the user runs `diskette doc CODE KIND` with a kind other than `spec` and `plan`, the CLI shall write a document holding only `# <ticket title>`. (US-2, US-3)
- AC-11: When the user runs `diskette doc CODE spec` on a bug, task or epic, or `diskette doc CODE plan` on an epic, the CLI shall write the skeleton for that kind and refuse nothing. (US-2, US-3)
- AC-12: When the ticket has a document of the kind already, the CLI shall print that document's path and leave its content unchanged. (US-2, US-3, US-4)
- AC-13: When the board's add-document route receives the kind `spec` or `plan`, the server shall write the same document that `diskette doc` writes for that ticket. (US-4)
- AC-14: When the drawer shows a document written from a skeleton, the board shall grey each hint of it. (US-4)
- AC-15: Where the project has `.diskette/templates/docs/<name>.md`, `Doc` shall write its text, under the title line, in place of the built-in skeleton `<name>.md`. (US-5)
- AC-16: This repo's `.diskette/templates/feature.md` shall hold the built-in feature template with a `### Feature checklist` section before `### Out of Scope`, holding the hint `<!-- fill each item as this project's CLAUDE.md describes it -->` and the 13 `####` headings named in `CLAUDE.md`, in its order. (US-6)
- AC-17: `CLAUDE.md`'s Feature tickets section shall place the checklist before Out of Scope and name `.diskette/templates/feature.md` as the file that scaffolds its headings. (US-6)
- AC-18: The `diskette doc` help text shall say that a spec or plan is written from a skeleton and that a project overrides it in `.diskette/templates/docs/`. (US-2, US-3, US-5)
- AC-19: `CLAUDE.md`'s pre-pull-request check and the matching box in `.github/pull_request_template.md` shall name each type's bar: a feature's spec Acceptance Criteria, a bug's Expected result, and a task's or an epic's Done when. (US-7)
- AC-20: When a body holds italic text written with underscores or with asterisks, the board's editor shall save it with the delimiter it was written with. (US-8)
- AC-21: When a hint is inside bold or italic text, the board's editor shall save the hint inside that bold or italic text, as written. (US-8)
- AC-22: When the body of a ticket filed from any of the four built-in ticket templates opens in the board's editor, the editor shall open it on the visual tab and save it back unchanged. (US-1, US-8)

## Design

The exact text of every template and skeleton is in the `templates` document beside this spec, in `docs/dev/in-progress/DEV-0141/DEV-0141-templates-align-diskette-s-ticket-spec-and-plan-templates-with-spec.md`; each block there is copied into its file unchanged.

### Ticket templates

The four files `internal/domain/templates/feature.md`, `bug.md`, `task.md` and `epic.md` are replaced with the blocks under Feature, Bug, Task and Epic in the templates document (the built-in feature block, without the checklist). `template(typ)` in `internal/domain/create.go` is unchanged in behaviour: a project's `.diskette/templates/<type>.md` still wins. The web fixtures `web/tests/fixtures/template-feature.md`, `template-bug.md` and `template-task.md` are copies of today's templates that `web/tests/useEditorKit.test.js` and `web/tests/useHints.test.js` read; they become copies of the new built-in text so the editor tests keep running over the templates users get. The feature test counts the hints of its fixture (comment hints and `<specific role>`) and the hints test counts its comment hint lines, so both counts follow the new text. The new feature text has no written checkbox hint (`1. [ ]`), which the editor test covered, so that case moves to an inline body in the test.

### Document skeletons and their lookup

Three new files, `internal/domain/templates/docs/spec.md`, `plan.md` and `plan-bug.md`, each the body of its block in the templates document's Document skeletons section. The embed directive in `internal/domain/create.go` (`//go:embed templates/*.md`) also covers `templates/docs/*.md`.

A new method `(s *Service) docSkeleton(kind string, t api.Ticket) (string, error)` in `internal/domain/docs.go` returns the body for the kind, or an empty string for any kind other than `spec` and `plan`. The name is `spec` for a spec, `plan-bug` for a plan of a ticket whose `Type` is `bug`, else `plan`. It reads `.diskette/templates/docs/<name>.md` under the project's state directory when that file exists, else the embedded `templates/docs/<name>.md`. The ticket lookup and this one share a helper that reads a template by its path under `templates/`, so the order project file, built-in file, empty body is written once. A project file that exists and is empty gives an empty body, as it does for a ticket.

### Doc's change

`Doc` in `internal/domain/docs.go` writes `"# " + t.Title + "\n"`, then, when the skeleton is not empty, a blank line and the skeleton with its trailing newlines trimmed and one newline added. `WriteDoc`, `docSlot` and the check that returns an existing document are unchanged. Errors reading a skeleton are returned. `internal/cli/doc.go` and `(s *Server) doc` in `internal/httpserver/writes.go` change no code: both call `Doc`. The board's drawer already renders a document's hints, so AC-14 needs no web change.

### Help text and documentation

The `Long` text of `docCmd` in `internal/cli/doc.go` says that a spec or plan is written from a skeleton (a bug's plan from the bugfix one), that any other kind is written with its title only, and that a skeleton is overridden in `.diskette/templates/docs/`. No README section describes the templates or `diskette doc`, so no README changes.

### This repo's override and CLAUDE.md

`.diskette/templates/feature.md` is a new file, not ignored by `.diskette/.gitignore`, holding the Feature block of the templates document that includes the checklist. `CLAUDE.md`'s Feature tickets section changes "after Acceptance Criteria and before Out of Scope" to "before Out of Scope" and says that `.diskette/templates/feature.md` scaffolds the headings. The list of 13 items and what each asks for stay in `CLAUDE.md` unchanged. The Tickets and pull requests line that checks the branch against "every line of the ticket's **Done when**" names each type's bar, and the box "Every line of the ticket's Done when is in this branch, or the ticket was split" in `.github/pull_request_template.md` follows it.

### Editor round trip

`web/src/composables/useEditorKit.js` adds two things to the editor's extensions. Italic keeps the delimiter it was parsed with (`_` or `*`, read from the Markdown token) and writes that delimiter back; italic typed in the editor keeps writing `*`. A hint keeps the bold and italic marks around it, so the Markdown writer puts it inside them. `fidelity` is unchanged; the four built-in templates pass it (AC-22), which `web/tests/useEditorKit.test.js` checks over the fixtures copied from them.

### Tests

Go tests in `internal/domain/domain_test.go` cover the four ticket bodies (headings in order, no Acceptance Criteria or User Story), the spec skeleton under the title, the feature and bugfix plan skeletons, a skeleton on every ticket type, a title-only document for another kind, and a project override. `TestWritesChangeTheFilesAsTheCLIDoes` in `internal/httpserver/writes_test.go` already posts `{"kind":"spec"}` to the route and compares the files it leaves with the ones `diskette doc` leaves, so it covers the route with no new test. `TestDocAddsAFileOnceAndIgnoresLocalKinds` asserts the old title-only spec and changes to assert the title line. Four assertions on today's feature template text change with the new one: the `### User Story` checks in `internal/domain/domain_test.go` (two) and in `cmd/diskette/testdata/create.txtar` and `edit.txtar`. The web fixtures and the two web tests change as the Ticket templates unit describes.

## Verification Plan

### VP-1: Ticket templates (covers AC-1, AC-2, AC-3, AC-4, AC-5)
- **Preconditions:** the branch built to a binary outside the repo, and a scratch project made with `diskette init --key SCR` that has no `.diskette/templates`.
- **Expectations:** `diskette new` for each of the four types writes a ticket whose body has the sections of its template in order, and no ticket has Acceptance Criteria or User Story.
- **Verified when:** the Go test for the four bodies passes, and in the scratch project the section headings of each of the four new tickets match the templates document and `grep -c "Acceptance Criteria\|User Story"` over the four ticket files prints 0 for each.

### VP-2: Skeletons from the command line (covers AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12)
- **Preconditions:** the same scratch project, with one ticket of each type.
- **Expectations:** `diskette doc` writes the spec skeleton for a spec, the feature plan skeleton for a plan, the bugfix plan skeleton for a bug's plan, and a title-only document for `progress`, on every type, and a second run changes nothing.
- **Verified when:** the Go tests for the skeletons, the every-type case and the title-only case pass, and in the scratch project a feature's spec file starts with its ticket's title, a blank line and `<!-- Overview: ... -->`, holds the six `##` headings in order, has a story line with `Where:` and no `Today:`, and ends with `None yet.`; a bug's plan starts with `**Expected.**` after the title and has no `## Phase`; a task's plan starts with `**Goal:**`; a `progress` file holds only the title; and running `diskette doc` for the same code and kind again prints the same path and leaves the file's hash as it was.

### VP-3: Override (covers AC-15)
- **Preconditions:** the scratch project with `.diskette/templates/docs/spec.md` holding `## Our own section` and one more line.
- **Expectations:** a new ticket's spec is its title, a blank line, and the override's text, and the plan skeleton is unchanged.
- **Verified when:** the Go override test passes, and the scratch project's new spec file holds exactly that and the same ticket's plan holds the built-in plan skeleton.

### VP-4: Board (covers AC-13, AC-14)
- **Preconditions:** the branch built with the web assets embedded, the scratch project served in the foreground, and a feature ticket with no spec open in the drawer.
- **Expectations:** the drawer's add-document action writes the spec skeleton, and the drawer shows its hints greyed.
- **Verified when:** `TestWritesChangeTheFilesAsTheCLIDoes` passes, the file the board wrote equals what `diskette doc` writes for a second ticket of the same title, and the drawer shows the Overview, Decisions and Acceptance Criteria hints in the greyed style with no raw `<!--` text.

### VP-5: This repo's checklist and documentation (covers AC-16, AC-17, AC-18, AC-19)
- **Preconditions:** the branch checked out; the scratch project with this repo's `.diskette/templates/feature.md` copied in.
- **Expectations:** a feature filed in the scratch project has the checklist before Out of Scope with the 13 headings, `CLAUDE.md` says what AC-17 and AC-19 state, the pull request template says what AC-19 states, and the help text says what AC-18 states.
- **Verified when:** the filed ticket's headings run Goal, Need / Pain / Gain, Business Value, Feature checklist, its 13 `####` headings in `CLAUDE.md`'s order, Out of Scope, Additional information; `grep -n "before Out of Scope" CLAUDE.md` finds the Feature tickets line and the same line names `.diskette/templates/feature.md`; `diskette doc --help` mentions the skeleton and `.diskette/templates/docs/`; and the pre-pull-request line in `CLAUDE.md` and the Checks box in `.github/pull_request_template.md` each name a feature's spec criteria, a bug's Expected result and a task's or an epic's Done when.

### VP-6: Editor round trip (covers AC-20, AC-21, AC-22)
- **Preconditions:** the web tests on the branch, and the board serving the scratch project in the foreground.
- **Expectations:** a story line in the approved form, a body with `*italic*`, and each of the four built-in templates open in the visual editor and save back unchanged.
- **Verified when:** `npm --prefix web test` passes, including the fidelity tests over the four template fixtures and the italic and hint-in-mark cases; and in the board, a feature filed from the built-in template opens its body on the visual tab, and saving it after typing one word into Need / Pain / Gain changes only that line in the file.

## Amendments

- 2026-11-12, implementation: US-8, AC-20, AC-21 and AC-22 added. The built-in feature template's Goal line did not survive the board editor's round trip: the editor saved `_italic_` as `*italic*` and dropped bold and italic around a hint, so a ticket filed from the template opened on the Markdown tab. The user chose to fix the editor in this ticket.
