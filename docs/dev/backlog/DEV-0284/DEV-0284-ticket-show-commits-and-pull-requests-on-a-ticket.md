---
title: Show commits and pull requests on a ticket
type: feature
priority: Medium
reporter: lioneil
labels: [web, cli]
points: 8
created: 2026-12-26T11:35:31+08:00
updated: 2026-12-26T11:35:31+08:00
---

### Goal

**As someone reading a ticket**, _I want to see the commits, the branch and the pull request that belong to it_, **so that** _I can go from the request to the code without searching_.

### Need / Pain / Gain

Branches and pull requests often have the ticket's code in their names, and the ticket shows none of them. Finding the code for a ticket means searching git and GitHub by hand.

### Business Value

The ticket becomes the place to see the work and its state, which matters most in review and when a change has to be found months later.

### Feature checklist

#### Settings entry

A switch that turns on the lookup of pull requests, off by default, kept in `.diskette/local.yml`. Reading local commits and branches needs no setting, since it stays on the machine.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

The Development section of the drawer is a list of links, reached with Tab after Links.

#### Accessibility

Each entry's name has its kind, its title and its state, such as "Pull request 211, merged".

#### Components and styling

A section in the drawer that reuses the rows of the Links section, with the shared status chip for the state.

#### Responsive layout

At 390 px a long subject is cut with an ellipsis, and its full text is the link's title.

#### Read-only board

Shown the same: it is reading only.

#### Empty, loading and error states

No section when nothing was found. When GitHub cannot be reached, the commits still show, with one line that says pull requests could not be read.

#### Live updates

Commits refresh when the branch changes. Pull requests refresh when the ticket is opened, at most once a minute.

#### CLI, MCP and API parity

`diskette show CODE` and its `--json` list them, and so do the API and the MCP ticket resource.

#### Bulk operations

N/A

#### Documentation

The README's features, and a page of the wiki guide on naming branches with the code.

### Out of Scope

- Creating branches or pull requests from the board.
- Moving a ticket when its pull request merges.
- GitLab and Bitbucket.

### Additional information

- Source: the user's list for v1.0.0 and after, 2026-12-26.
- Design: a mockup is approved before the UI is built.
- Related: DEV-0034 (ticket history).
- Open questions: how pull requests are read (the `gh` command the user already has, or a token), and whether a code in a commit's text counts as well as one in a branch name, since this project keeps codes out of its commits.
