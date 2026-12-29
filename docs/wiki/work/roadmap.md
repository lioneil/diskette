# Roadmap

This roadmap lists the releases planned up to v1.0.0 and the work that follows. Each version has a theme and a list of tickets. Versions have no fixed dates: a release is published once its tickets are done, and the order may change. The tickets required for v1.0.0 have the label `v1`:

```
diskette list label=v1
```

## v0.3.0: reading the wiki

- DEV-0192: read wiki pages through the CLI, the API and MCP
- DEV-0193: read the wiki on the board
- DEV-0236: publish the user guide on the GitHub wiki
- DEV-0254: run the tray in the background
- DEV-0268: open a board by clicking its name in the tray, on macOS
- DEV-0232: sort a ticket's comments
- DEV-0124: search the keyboard shortcuts
- DEV-0275: the active sprint in the Board header
- DEV-0270: a runner on the sprint progress bar
- DEV-0258: page and ticket names in the browser tab
- DEV-0135: scroll wide tables sideways
- DEV-0264: open tables with padded columns in the visual editor
- DEV-0267: longer waits between commands that run at the same time
- DEV-0251: Windows upgrades that leave no old copies behind

DEV-0278 is the release, published on 2026-12-27.

## v0.4.0: working on tickets

- DEV-0035: write, edit and delete comments from the board
- DEV-0280: paste, drop or upload images into a ticket. It comes after the comments, so both editors get it.
- DEV-0289: mention a teammate from a dropdown after `@`. It comes right after the images.
- DEV-0034: record each ticket's edits and moves. The format of its log has to merge cleanly in git.
- DEV-0287: show that history in the drawer, the CLI, the API and MCP
- DEV-0281: due dates on cards
- DEV-0229: drag several cards at once
- DEV-0093: Settings with a sidebar of categories

DEV-0288 is the release, published on 2026-12-28.

## v0.4.1: fixes in the ticket drawer and the card menu

- DEV-0295: select text in a description with a double-click, and open its editor with a button
- DEV-0291: keep the cursor after a refused save, and the undo history across the editor's tabs
- DEV-0296: Edit and Delete under a comment as icons
- DEV-0300: the commit and date in the version of a dev build
- DEV-0301: Copy code in a card's menu

DEV-0298 is the release, published on 2026-12-29.

## v0.5.0: editing the wiki

- DEV-0194: create, edit and delete pages. It comes first.
- DEV-0195: links between pages and tickets
- DEV-0199: backlinks
- DEV-0196: rename a page and rewrite its links
- DEV-0197: page history
- DEV-0198: search
- DEV-0294: read a ticket's documents in the ticket's own pane
- DEV-0297: choose whether a ticket's fields are above its text or at its side
- DEV-0302: say on the board when a new version is out

DEV-0299 is the release.

## v0.6.0: planning, reports and teamwork in git

- DEV-0054: epic progress, and the board filtered to one epic
- DEV-0055: burndown chart
- DEV-0056: committed and completed points
- DEV-0282: git conflicts in tickets. It comes after the ticket history, whose files have to merge too.
- DEV-0274: publish marked wiki pages to GitHub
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
