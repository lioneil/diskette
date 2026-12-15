---
title: Default the init key from the folder name
type: feature
priority: Medium
reporter: lioneil
labels: [cli, v1]
points: 2
sprint: SPRINT-0009
created: 2026-12-15T07:35:07+08:00
updated: 2026-12-15T22:44:06+08:00
rank: 214016
resolved: 2026-12-15T22:44:06+08:00
---

### Goal

**As someone trying Diskette in a project for the first time**, _I want `diskette init` to work without a key_, **so that** _the first command the README shows runs as written, and I pick a key only when I care which one_.

### Need / Pain / Gain

`diskette init` with no flag fails with `error: invalid key ""` and the hint to use 2 to 10 capital letters (`InitAt` in `internal/config/config.go` checks `keyPattern` before anything else). The README's Usage section now shows `diskette init` on its own and `--key DEV` as the option; the user chose on 2026-12-15 to make the CLI match it.

### Business Value

The first command a newcomer runs succeeds, and the key, which every ticket code starts with, gets a readable default taken from the project's own name.

### Acceptance Criteria

1. [x] **Given** no `--key`, **when** the user runs `diskette init`, **then** the project is made with a key taken from the folder name, and the output names it: `initialised MP in docs/dev`.
2. [x] The default key: take the folder name's words, split on anything that is not a letter or a digit and on a lowercase to uppercase change (`my-project`, `my_project`, `MyProject` all give `my` and `project`). With two or more words, the key is the first letter of each word, up to 10 (`my-project` gives `MP`, `big-red-note-app` gives `BRNA`). With one word, the key is its first three characters (`diskette` gives `DIS`, `go` gives `GO`). The result is uppercased.
3. [x] **When** that result does not match the key rule (2 to 10 capital letters or digits, starting with a letter), or is `SPRINT`, **then** the key is `DEV`. A folder named `x`, `2026-notes` or `.` falls back this way.
4. [x] `--key` still wins when given, and an invalid `--key` still fails with today's message and hint. The default applies only when the flag is left out, so `--key ""` fails as `invalid key ""`.
5. [x] `diskette init --help` says the key is taken from the folder name when `--key` is left out, and the usage line reads `diskette init [--key KEY] [--name NAME] [flags]`, with the ` [flags]` cobra adds to every command. The hint of a wrong argument count reads `usage: diskette init [--key KEY] [--name NAME]`.

### Feature checklist

#### Settings entry

N/A: the key is written to `project.key` in `.diskette/config.yml` as today, and stays editable there.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

N/A

#### Accessibility

N/A

#### Components and styling

N/A: CLI only.

#### Responsive layout

N/A

#### Read-only board

N/A

#### Empty, loading and error states

The success line names the key it picked, as today. The errors are unchanged: an invalid `--key`, the reserved `SPRINT`, and "this folder is already a diskette project".

#### Live updates

N/A

#### CLI, MCP and API parity

CLI only: the MCP tools and `/api/v1` do not create projects. `diskette import` is unchanged.

#### Bulk operations

N/A

#### Documentation

`diskette init --help`, as criterion 5 says. The README's Usage section already shows `diskette init` without a flag.

### Out of Scope

- Asking for a key interactively.
- Changing the key of an existing project.

### Additional information

- Source: the user's choice in the session of 2026-12-15, after the README's Usage section showed `diskette init` without `--key`.
- Design: N/A, a CLI default with no UI.
- Related: DEV-0084 (the README rewrite).
- Open questions: none.

### Amendments

- 2026-12-15, design: the `init` command applies the default when `--key` is left out, checked with the flag's own changed state, and `config.DefaultKey` holds the rule; `InitAt` and `diskette import` are unchanged. Criterion 4 now names `--key ""`, which fails as today instead of taking the default. Criterion 5's usage line gains the ` [flags]` cobra adds to every command's help, and names the argument-count hint. A letter or digit in criterion 2 is any Unicode letter or digit, so a name whose uppercased key has a letter outside A to Z falls back to `DEV` under criterion 3.
- 2026-12-15, review: a combining mark (Unicode category Mn) stays in the word of the letter before it, so a folder name gives the same key in its composed and decomposed spellings: `über` gives `DEV` either way, where the decomposed spelling macOS HFS+ stores gave `UB` before.
