# Roadmap

The releases planned up to v1.0.0, and what comes after. A version is a theme and a list of tickets, with no date: the order can change, and a release waits until its tickets are done. The tickets that v1.0.0 needs have the label `v1`:

```
diskette list label=v1
```

## v0.3.0: reading the wiki

The wiki on the board and through the CLI, the API and MCP, a tray that runs in the background, the comment sorter and the shortcuts search. DEV-0278 is the release.

## v0.4.0: working on tickets

- DEV-0035: write, edit and delete comments from the board
- DEV-0280: paste, drop or upload images into a ticket. It comes after the comments, so both editors get it.
- DEV-0034: record each ticket's edits and moves. The format of its log has to merge cleanly in git.
- DEV-0287: show that history in the drawer, the CLI, the API and MCP
- DEV-0281: due dates on cards
- DEV-0229: drag several cards at once
- DEV-0093: Settings with a sidebar of categories

DEV-0288 is the release.

## v0.5.0: editing the wiki

- DEV-0194: create, edit and delete pages. It comes first.
- DEV-0195: links between pages and tickets
- DEV-0199: backlinks
- DEV-0196: rename a page and rewrite its links
- DEV-0197: page history
- DEV-0198: search
- DEV-0274: publish marked pages to GitHub

## v0.6.0: planning, reports and teamwork in git

- DEV-0054: epic progress, and the board filtered to one epic
- DEV-0055: burndown chart
- DEV-0056: committed and completed points
- DEV-0282: git conflicts in tickets. It comes after the ticket history, whose files have to merge too.
- DEV-0026: keyboard navigation for the whole app. It comes last, so it covers the new screens.

## v1.0.0: stable

- DEV-0283: what v1.0.0 keeps stable, with an upgrade tested from every earlier release
- DEV-0006: agent-kit moves to Diskette
- The open bugs, and no other new feature

## After v1.0.0

- v1.1.0: progress on a ticket (DEV-0028), commits and pull requests on a ticket (DEV-0284), and named views (DEV-0285)
- v1.2.0: import from GitHub Issues, Jira or CSV (DEV-0286)
- Later: an AI chat with your own API key (DEV-0007)

## Left out

- Notifications on the board (DEV-0018) and support for Obsidian's links (DEV-0200 and DEV-0201), both dropped on 2026-12-26.
