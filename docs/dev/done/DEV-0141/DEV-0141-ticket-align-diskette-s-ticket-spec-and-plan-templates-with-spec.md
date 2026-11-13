---
title: Align Diskette's ticket, spec and plan templates with spec-driven development
type: feature
priority: High
reporter: lioneil
points: 5
created: 2026-11-08T17:07:47+08:00
updated: 2026-11-13T20:33:25+08:00
sprint: SPRINT-0004
rank: 17664
resolved: 2026-11-13T20:33:25+08:00
---

### Goal

**As a Diskette user filing a ticket**, _I want each ticket type's template to hold only what tracks the work_, **so that** _a ticket and its spec never carry two versions of the same stories or criteria_.

### Need / Pain / Gain

The feature template scaffolds a `### User Story` and an `### Acceptance Criteria` list in Given/When/Then, and agent-kit's specs now hold the numbered stories and the criteria in EARS form, so a feature ticket ends up with two story statements and two criteria lists that drift apart, as Tekton's DEV-0085 did (nine criteria on the ticket, eleven in its spec). The task and epic templates are two-line stubs with no shared shape, the bug template names no feature whose spec covers the behaviour, and `diskette doc CODE spec` or `diskette doc CODE plan` writes a document holding only its title.

### Business Value

Each fact has one home: the ticket says why, who, when and how big, the spec says what the feature does, and the plan says how and in what order. Reviewers, implementers and verifiers check one bar, and a ticket stays short enough to read in sprint planning.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Unchanged

#### Accessibility

Unchanged

#### Components and styling

Unchanged

#### Responsive layout

Unchanged

#### Read-only board

Unchanged

#### Empty, loading and error states

Unchanged

#### Live updates

Unchanged

#### CLI, MCP and API parity

`diskette doc` and the board's add-document route, `POST /api/v1/tickets/{code}/docs`, both call `Doc`, so both write the spec and plan skeletons. No MCP tool is added: `write_doc` writes the agent's own content, and an agent can create the skeleton with `diskette doc` first.

#### Bulk operations

N/A, a document is added to one ticket at a time.

#### Documentation

The `diskette doc` help text says it writes a skeleton for specs and plans, and Diskette's `CLAUDE.md` places the Feature checklist before Out of Scope and names `.diskette/templates/feature.md`. Its pre-pull-request check and the matching box in `.github/pull_request_template.md` name each type's bar in place of the ticket's Done when. No README section describes the templates or `diskette doc`.

### Out of Scope

- Rewriting existing tickets: they keep their sections.
- agent-kit's skills, which agent-kit DEV-0012 changes.
- A `spike` type for timeboxed research whose result is an `analysis` document: decided against on 2026-11-12.

### Additional information

- Source: the decision with the user on 2026-11-08 to make the ticket a tracking record, with the stories and criteria in the spec only.
- Design: the template for each of the four types, agreed with the user on 2026-11-08, each with a golden example, is the `templates` document beside this ticket. The mockup of every template and skeleton, approved on 2026-11-12, is in this ticket's `progress/mockup/` folder (gitignored). The spec and plan skeletons follow agent-kit's `skills/brainstorming/spec-template.md` and the feature plan in `skills/planning/templates.md`.
- Related: agent-kit DEV-0012.
- Decided: the types stay `feature`, `task`, `bug` and `epic`, with no story type; sections are `###` headings; the bug template's sections are Description, Steps to reproduce, Current result, Expected result and Additional information, and the task template's are Summary, Impact, Approach and Done when.
- Decided: the Feature checklist goes on the feature ticket before Out of Scope, through this repo's own `.diskette/templates/feature.md`, as bare `####` headings under one hint, and the spec's Design does not repeat it. There is no `spike` type (the user, 2026-11-12).
- Open questions: none.
