# Ticket type templates for spec-driven development

The proposed body for each file in `internal/domain/templates/`, with a golden example of each type. The examples share one story: an epic to export the board, a feature under it, a bug against that feature and a task. Codes from DEV-0200 and SPRINT-0007 upward are invented for these examples.

## Rules for every type

- **One home per fact.** The ticket says why, who, when and how big. The spec says what the feature does and how it is designed. The plan says how and in what order. A fact written in one is never written in another.
- **No ticket has an Acceptance Criteria section.** A feature's criteria are in its spec, in EARS form. A bug's bar is its Expected result, and a task's and an epic's is their `### Done when` list, because none of those types has a spec.
- **A feature's Goal is one story in the spec's story form:** the request as captured. Brainstorming refines it into the spec's numbered stories, and the Goal is never amended afterwards.
- **Out of Scope is on the feature ticket,** because it sets the size the points estimate; the spec does not repeat it.
- **Frontmatter holds the tracking fields.** Type, priority, points, sprint, parent, assignee, labels and due date are set by `diskette new` and the board, and the body never repeats them.
- **The types are `feature`, `task`, `bug` and `epic`.** A feature is the sprint unit and its spec holds its stories, so there is no separate story type. A feature of 8 points or more splits along its `sibling` stories into feature tickets under one epic.
- **A ticket that changes behaviour a user can see is a feature or a bug,** never a task.
- **Sections are `###` headings,** which the drawer's outline rail lists, and placeholders are HTML comments, which a filed ticket keeps none of.

## How the types relate

| Type | Spec | Plan | Its bar |
|---|---|---|---|
| Epic | none | none | `### Done when` on the ticket |
| Feature | yes, with stories, EARS criteria, design and Verification Plan | feature plan | the spec's criteria |
| Bug | none; it fixes against, or amends, the spec of the feature named in Additional information | bugfix plan | Expected result, restated as an EARS criterion on the plan's `**Expected.**` line when no spec covers it |
| Task | none | optional | `### Done when` on the ticket |

## Feature

### Template

```markdown
### Goal

**As a <specific role>**, _I want <capability>_, **so that** _<benefit>_.

### Need / Pain / Gain

<!-- what hurts today and why now, in a sentence or two -->

### Business Value

<!-- the outcome, metric or risk it addresses -->

### Out of Scope

- <!-- what this ticket leaves out, so reviewers don't expect it -->

### Additional information

- Source: <!-- link to the request: a chat thread, a report, a meeting note -->
- Design: <!-- mockup link, or N/A with the reason -->
- Related: <!-- ticket codes, pull requests -->
- Open questions: <!-- anything unresolved that shapes the design, or "none" -->
```

Diskette's own feature tickets add the `### Feature checklist` from its `CLAUDE.md` before Out of Scope, until the open question on moving it into the spec is settled.

### Golden example

Frontmatter: `title: Export a sprint's tickets to CSV`, `type: feature`, `priority: High`, `points: 3`, `parent: DEV-0200`, `sprint: SPRINT-0007`.

```markdown
### Goal

**As a team lead closing a sprint**, _I want to export the sprint's tickets to a CSV file_, **so that** _I can share the sprint report with stakeholders who have no access to the board_.

### Need / Pain / Gain

Stakeholders ask for a sprint summary at every review. Today the lead copies each ticket's code, title, type, points and column from the board by hand, which takes about 20 minutes for a 15-ticket sprint and misses tickets moved after the copy.

### Business Value

Sprint reviews start from an accurate list, and each lead saves about 20 minutes a sprint. It is the first exporter in the board export epic, so the columns and file naming it settles carry over to the JSON exporter.

### Out of Scope

- JSON and Markdown formats: DEV-0204.
- Exporting a filtered board view that is not a sprint.
- Scheduled or emailed exports.

### Additional information

- Source: SPRINT-0006 retrospective, item 3.
- Design: N/A, a CLI command with no board UI.
- Related: DEV-0200, DEV-0204.
- Open questions: none.
```

The User Stories and Acceptance Criteria its spec holds, which the drawer opens with Read the spec (R):

```markdown
**US-1. As a team lead closing a sprint**, _I want to run `diskette sprint export SPRINT-0007 --format csv sprint.csv`_, **so that** _I get one file with every ticket in the sprint_. Today: nothing. Where: this ticket.

**US-2. As a stakeholder**, _I want the file to open in a spreadsheet with one row per ticket_, **so that** _I can sort the sprint by points_. Today: nothing. Where: this ticket.

**US-3. As a team lead**, _I want a clear error when the file cannot be written_, **so that** _I know what to fix_. Today: nothing. Where: this ticket.

- AC-1: When the user runs `diskette sprint export <sprint> --format csv <path>`, the CLI shall write one row per ticket in the sprint with the columns code, title, type, points and column. (US-1, US-2)
- AC-2: When a field holds a comma, a quote or a line break, the CLI shall quote the field as RFC 4180 describes. (US-2)
- AC-3: If `<path>` cannot be written, then the CLI shall exit with code 2. (US-3)
- AC-4: If `<path>` cannot be written, then the CLI shall print `Cannot write <path>` to stderr. (US-3)
```

## Bug

### Template

```markdown
### Description

<!-- a short paragraph: what goes wrong and where; link the source report -->

### Steps to reproduce

1. <!-- exact step with the real link, command or data, and who is logged in -->
2. <!-- the action that triggers the failure -->

### Current result

<!-- what happens: the exact error string, exit code or wrong output -->

### Expected result

<!-- what should happen; cite the spec criterion when there is one, such as `DEV-0201 AC-2` -->

### Additional information

- Feature: <!-- the ticket whose spec covers this behaviour, or "none" -->
- Environment: <!-- version or commit, OS, browser and version, account -->
- Severity: <!-- who is affected, how often, and the workaround if any -->
- Logs / screenshots: <!-- link or reference, or N/A -->
```

The Feature line tells the fixer which spec to check. When the code breaks a criterion that spec states, the fix gets a regression test and the spec is unchanged. When the spec is wrong or silent, the spec is amended first. When no spec covers it, the bugfix plan's `**Expected.**` line holds the restored behaviour as an EARS criterion.

### Golden example

Frontmatter: `title: Sprint CSV export splits a title that holds a comma`, `type: bug`, `priority: High`, `points: 1`, `parent: DEV-0200`, `sprint: SPRINT-0008`.

```markdown
### Description

Exporting a sprint to CSV breaks every row whose title holds a comma: the title spills into the next column and shifts the rest of the row. Reported in the SPRINT-0007 review.

### Steps to reproduce

1. In a Diskette repo at commit `4f2c9e1`, run `diskette new "Fix login, logout and refresh" --type bug --sprint SPRINT-0007`.
2. Run `diskette sprint export SPRINT-0007 --format csv /tmp/sprint.csv`.
3. Run `grep "Fix login" /tmp/sprint.csv`.

### Current result

`DEV-0210,Fix login, logout and refresh,bug,0,backlog`: six fields where the header has five, so a spreadsheet shows ` logout and refresh` in the type column. The command exits 0 and prints no error.

### Expected result

`DEV-0210,"Fix login, logout and refresh",bug,0,backlog`: the title is one quoted field, as DEV-0201 AC-2 states.

### Additional information

- Feature: DEV-0201.
- Environment: Diskette built from commit `4f2c9e1` on Linux; the file viewed in LibreOffice Calc 25.2.
- Severity: every export with a comma in any title, 3 of the 15 tickets in SPRINT-0007; workaround: remove commas from titles before exporting.
- Logs / screenshots: N/A, the output line above shows it.
```

## Task

### Template

```markdown
### Summary

<!-- what changes, in a short paragraph; a task changes no behaviour a user can see -->

### Impact

<!-- why now: what it unblocks, or the risk of leaving it -->

### Approach

<!-- how to do it, if there is a preferred way, or "open" -->

### Done when

- [ ] <!-- an observable result: a command's output, a file's content, a passing check -->
```

### Golden example

Frontmatter: `title: Raise the Go toolchain to 1.27`, `type: task`, `priority: Medium`, `points: 1`, `sprint: SPRINT-0008`.

```markdown
### Summary

Build and test Diskette on Go 1.27, the current release, in place of Go 1.25.

### Impact

Go 1.25 left upstream support when 1.27 shipped in August 2026, so it gets no more security fixes, and the next `golang.org/x` module updates will require 1.26 or later.

### Approach

Raise the `go` directive in `go.mod` and the CI's `go-version`, then fix whatever `go vet` reports on the new toolchain.

### Done when

- [ ] `go.mod` reads `go 1.27`.
- [ ] The CI workflow `.github/workflows/test.yml` sets `go-version: '1.27'`.
- [ ] `go vet ./...` and `go test ./...` pass in CI on the change's commit.
```

## Epic

### Template

```markdown
### Goal

<!-- the outcome this epic delivers, in one or two sentences -->

### Business Value

<!-- the problem it solves and what that is worth -->

### Done when

- [ ] <!-- an observable result that closes the epic: a capability users have, or a metric -->

### Scope

- In: <!-- the themes it covers -->
- Out: <!-- what it leaves to other epics -->
```

Each child ticket names the epic in its `parent` field, so the epic body does not list its children.

### Golden example

Frontmatter: `title: Export the board`, `type: epic`, `priority: High`, `due: 2026-12-18`.

```markdown
### Goal

Teams take their sprint and board data out of Diskette in the formats their stakeholders already use.

### Business Value

Two teams keep a spreadsheet copy of the board for reporting. Each copy costs a lead about 20 minutes a sprint and is out of date within a day.

### Done when

- [ ] A sprint exports to CSV and to JSON from the CLI.
- [ ] Both teams have reported one sprint from an export, with no spreadsheet copy.

### Scope

- In: sprint export and whole-board export from the CLI.
- Out: scheduled exports, and syncing with Jira or Linear, which a later epic covers.
```
