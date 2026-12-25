---
title: Title the tab with the page and board name
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 1
created: 2026-12-19T02:26:31+08:00
updated: 2026-12-26T05:23:23+08:00
sprint: SPRINT-0011
rank: 19667
resolved: 2026-12-26T05:23:23+08:00
---

### Description

The browser tab's title drops the board's name while a ticket panel is open, and it spells the page as a suffix everywhere else. `useDocumentTitle` in `web/src/composables/useDocumentTitle.js`, run once from `useBootstrap`, sets `document.title` to the open ticket's code alone, or to the project name followed by the view name from `useCurrentView` (`board`, `planning` or `tickets`). The wiki pages, added on 2026-12-24, set their own title in `useWikiTitle` (`web/src/composables/useWikiTitle.js`), in a third format: the page's title, a middle dot and the project name. With several boards open in tabs, a tab showing a ticket cannot be told apart from another project's, and the board's own tab reads "Arcadium board".

Requested by the user on 2026-12-19.

### Steps to reproduce

1. Serve a project's board, for example Arcadium, and open the Board page.
2. Read the tab's title.
3. Open any ticket's panel, for example DEV-1234, and read the tab's title again.
4. Open the Planning page and the Tickets page, each with no ticket open, and read the tab's title on each.
5. Open the wiki's Sprints page, and read the tab's title.

### Current result

```
Board page:              Arcadium board
Ticket panel open:       DEV-1234
Planning page:           Arcadium planning
Tickets page:            Arcadium tickets
Wiki page:               Sprints · Arcadium
Wiki, no page title:     Arcadium wiki
```

### Expected result

Each title is the thing being shown, a pipe, and the project name; the Board page is the project name alone:

```
Board page:              Arcadium
Ticket panel open:       DEV-1234 | Arcadium
Planning page:           Planning | Arcadium
Tickets page:            Tickets | Arcadium
Wiki page:               Sprints | Arcadium
Wiki, no page title:     Wiki | Arcadium
Wiki page named Arcadium: Wiki | Arcadium
```

A ticket panel open on any page titles the tab with the ticket's code, as today. A page added later follows the same `<Page> | <project name>` format. Before the project's details load, the title stays `Diskette`, the one in `web/index.html`.

### Additional information

- Feature: the tab title came with the web board (`useDocumentTitle` in `web/src/composables/useDocumentTitle.js`).
- Environment: `main` at 294039b0, any browser.
- Severity: Low. Nothing breaks, but tabs of several boards cannot be told apart while a ticket is open.
- Logs / screenshots: N/A
