---
title: Show the spec's stories and criteria in the ticket drawer
type: feature
priority: Medium
reporter: lioneil
points: 3
created: 2026-11-08T20:46:00+08:00
updated: 2026-11-08T21:01:20+08:00
resolved: 2026-11-08T21:01:20+08:00
rank: 143360
---

### Goal

**As a developer opening a feature ticket**, _I want the drawer to show the spec's User Stories and Acceptance Criteria under the ticket body_, **so that** _I read the request and its bar without opening a second document_.

### Need / Pain / Gain

With DEV-0141, a feature ticket holds its Goal and why it matters, and its stories and criteria are in its spec only. Today the drawer shows the ticket body, and the spec opens in the document drawer from the Read the spec button (R). Someone reading tickets in sprint planning has to open each spec to see what a ticket includes.

### Business Value

The ticket stays the one page a developer opens to understand the work, and the spec stays the one place its stories and criteria are written, so the two never drift.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

Unchanged: R still opens the whole spec in the document drawer.

#### Context menu entry

N/A

#### Keyboard navigation

The two sections are read-only text. Tab reaches their links in the same order as the ticket body's, and the outline rail lists their headings.

#### Accessibility

Each section has a heading in the drawer's heading order, and its text keeps the ticket body's contrast in both themes.

#### Components and styling

Reuses `SectionHeader` and the Markdown rendering the ticket body uses. Any new component waits for an approved mockup.

#### Responsive layout

The sections wrap like the ticket body at 1440 px and at 390 px, with no sideways scroll.

#### Read-only board

A viewer without write access sees both sections. Nobody edits them in the drawer: edits go to the spec.

#### Empty, loading and error states

A ticket with no spec shows neither section, and the Documents section keeps `No spec yet.` A spec with no User Stories or Acceptance Criteria heading shows only the section it has. A spec that fails to load shows the drawer's existing error banner in place of the sections.

#### Live updates

An edit to the spec file, from the CLI, an agent or another browser, updates the sections the way an edit to the ticket file updates its body.

### Out of Scope

- Editing stories or criteria from the drawer.
- Showing the spec's Design, Verification Plan or Amendments.
- The ticket templates: DEV-0141.

### Additional information

- Source: the decision with the user on 2026-11-08 to keep stories and criteria in the spec only.
- Design: a mockup, approved before the UI is built.
- Related: DEV-0141; agent-kit DEV-0012.
- Open questions: whether the sections start collapsed; whether a plan's task progress also shows.
