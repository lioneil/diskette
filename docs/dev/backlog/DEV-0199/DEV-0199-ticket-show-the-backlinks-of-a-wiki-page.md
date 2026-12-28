---
title: Show the backlinks of a wiki page
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 3
parent: DEV-0005
created: 2026-11-26T19:24:14+08:00
updated: 2026-12-28T22:08:22+08:00
rank: 180736
sprint: SPRINT-0013
---

### Goal

**As a wiki reader**, _I want to see which pages and tickets link to the page I am reading_, **so that** _I can follow a topic back to where it is used and know what a change or a deletion affects_.

### Need / Pain / Gain

Links go one way. A page shows its own links, but nothing lists who points at it, so a page can be deleted or rewritten without anyone seeing what depends on it. `mdlink.Sources` (`internal/mdlink/mdlink.go`) already finds, by reading the files on each call, which files link into a given path, and its comment says links are deliberately not indexed so the files stay the only source of truth. `wikilink.Resolve` (DEV-0195) says where a `[[...]]` points.

### Business Value

The backlinks panel is the wiki's map in reverse and part of VP-5 ("backlinks list real referrers"). It also makes delete safer: the confirm dialog can say how many pages and tickets still link to the page.

### Acceptance Criteria

1. [ ] **Given** pages and tickets that link to `coding/vue/components` with a `[[Components]]` link or a relative Markdown link, **when** that page is shown, **then** a Backlinks panel lists each referrer once, with its type (page or ticket), title and a link, pages first in path order and tickets after in code order.
2. [ ] A referrer that links several times is listed once, and a page's link to itself is not listed.
3. [ ] A ticket counts when its description, a comment or one of its documents links to the page.
4. [ ] A link inside a code block or code span does not count.
5. [ ] The panel's heading shows the count ("Backlinks, 3"), and a page with none shows "No pages or tickets link here".
6. [ ] Deleting a page that has backlinks shows "3 pages and tickets still link to this page" in the confirm dialog, with the list, and the delete still goes ahead when the user confirms.
7. [ ] `diskette wiki backlinks PAGE`, `GET /api/v1/wiki/backlinks?page=...` and the MCP tool `wiki_backlinks` return the same list.
8. [ ] The panel updates when a referrer changes, without a reload.

### Feature checklist

#### Settings entry

N/A: no option. The panel's collapsed state is kept in browser storage under a key added to `PREFERENCES` in `web/src/preferences.js`.

#### Keyboard shortcut

N/A: the panel is reached with Tab, and a key would add nothing the heading's toggle lacks.

#### Context menu entry

N/A: each referrer is a link, and its menu is the browser's.

#### Keyboard navigation

The panel's heading is a button that collapses and expands the list (Enter or Space). The referrers are links in Tab order. Opening a ticket referrer opens the drawer and, on close, focus returns to that link. Opening a page referrer moves focus to its heading.

#### Accessibility

The panel is a `section` named "Backlinks" with the count in the heading, and the toggle has `aria-expanded`. Each referrer's link reads its type and title ("Ticket DEV-0042, Plan the wiki"). The count change is announced through `useAnnounce`. Contrast and motion follow the board's tokens, and the collapse does not animate when the user prefers reduced motion.

#### Components and styling

Reuses `Card`, `CardHeader`, `CardBody`, `List`, `ListItem`, `TypeGlyph` (ticket rows), `Badge`, `EmptyMessage`, `SkeletonLines` and `ConfirmDialog` with `ConfirmDialogItems`. New: `WikiBacklinks.vue` and `useWikiBacklinks`. In Go: `Service.Backlinks(page)` in `internal/domain/wiki.go` reads the files under the link roots through `mdlink.Files`, finds `[[...]]` through `wikilink.Find` and relative links through `mdlink.Find`, and resolves each. Reading on demand is cheap for a wiki of this size; if the plan measures it as slow on a large repository, a `wiki_links` table in the index is the fallback, and the plan asks the user first. The user approves a static mockup before the UI is built: the panel in the page's right rail at 1440 px and below the page at 390 px, with ticket and page rows and the empty state, both themes.

#### Responsive layout

At 1440 px the panel is in the right rail under the outline. At 390 px it is a collapsed section below the page, closed by default. No sideways page scroll.

#### Read-only board

Unchanged: backlinks are read-only, so every viewer sees them and the server refuses nothing.

#### Empty, loading and error states

Loading shows `SkeletonLines`. Empty: "No pages or tickets link here". A failed load shows "Backlinks are unavailable" with Retry, and the page stays readable. The delete dialog's warning is the only new message of a change, and it uses no toast.

#### Live updates

The panel refetches when a page or ticket event arrives, debounced, so a link added by the CLI, an agent or another browser shows up in place. No edit is in progress on the panel, so no conflict can happen.

#### CLI, MCP and API parity

All three ship here.

- CLI: `diskette wiki backlinks PAGE [--json]`.
- API: `GET /api/v1/wiki/backlinks?page=...`.
- MCP: `wiki_backlinks`, read-only.

#### Bulk operations

N/A: the panel lists the links of one page.

#### Documentation

`--help` for `wiki backlinks`, and a sentence on the wiki's linking page.

### Out of Scope

- A "Wiki pages" panel in the ticket drawer that lists the pages linking to a ticket.
- A graph view of links.
- Counting links in sprint files and in code files.
- A backlink index (the fallback above).

### Additional information

- Source: DEV-0005; DEV-0001 spec "Wiki" ("a backlinks panel listing the pages and tickets that link to the page").
- Where: `internal/mdlink/mdlink.go` (`Sources`, `Files`, `Find`), `internal/wikilink`, `web/src/components/feedback/ConfirmDialog.vue`.
- Design: mockup needed.
- Related: DEV-0195.
- Open questions: none.
- Checked against the code on 2026-12-28:
  - The panel goes in `WikiRail.vue`, which holds the outline.
  - The first load of the board has about 260 bytes left of its 150 KB budget, so new code is loaded with the wiki page or when it is used.
