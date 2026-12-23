---
title: Read the wiki on the board
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 8
parent: DEV-0005
created: 2026-11-26T19:24:13+08:00
updated: 2026-12-24T01:13:38+08:00
links: {blocks: [DEV-0194, DEV-0197, DEV-0198]}
rank: 19153
sprint: SPRINT-0011
---

### Goal

**As anyone using the board**, _I want a Wiki page in the sidebar that shows the project's pages with a home page, a sidebar and a footer_, **so that** _I can read the team's notes next to the tickets without leaving the board_.

### Need / Pain / Gain

The sidebar already has a Wiki row, but it is a disabled "Coming Soon" entry (the `later` list in `web/src/components/sidebar/Sidebar.vue`, with `IllustrationWiki`). The board can render Markdown (`web/src/components/document/Markdown.vue` and `useMarkdown`) only for a ticket's documents: `resolveLink` in `web/src/composables/useMarkdownLinks.js` understands links between ticket files and nothing under `docs/wiki/`. The 33 pages in this repo can be opened only as raw files from `/files/docs/wiki/...`.

### Business Value

The wiki becomes readable by everyone who uses the board, which is the first half of VP-5 ("wiki features behave as described on the fixture pages"). It also gives the coding guide and the team's notes a home that the Branding epic (DEV-0069) can point its help entries at.

### Acceptance Criteria

1. [ ] **Given** the board, **when** the user presses G then W or opens Wiki in the sidebar, **then** `/wiki` shows the home page, and `/wiki/coding/vue/components` shows that page, so every page has a shareable URL.
2. [ ] `home.md` is the landing page. When it is missing, the root `README.md` is shown in its place, and when both are missing a writer sees "No home page yet" with a Create home page button that opens the page editor once the create-and-edit ticket ships (the button is hidden until then).
3. [ ] `sidebar.md`, when it exists, renders in the wiki's left rail, above a collapsible tree of every page grouped by folder. Without `sidebar.md` the rail holds the tree alone. `footer.md`, when it exists, renders under every page.
4. [ ] A relative Markdown link between pages (`[Components](vue/components.md)`) navigates inside the wiki, a link to a ticket file opens the ticket in the drawer, and an image under `docs/wiki/` (for example `coding/assets/codrasil.combomark.svg`) is shown from `/files/`.
5. [ ] A link to a page that does not exist is shown as plain text with a "Page not found" tooltip, since nothing can create it yet.
6. [ ] The page shows its title, its last-modified time (`RelativeTime`) and an outline rail of its headings.
7. [ ] A page added, edited or deleted by an editor, the CLI, an agent or another browser updates in place without a reload, and a page deleted while it is open shows "This page was deleted".
8. [ ] The Keyboard shortcuts modal lists G then W, and the command palette has an "Open the wiki" command.

### Feature checklist

#### Settings entry

N/A: no option. The tree's collapsed folders are kept in browser storage, under a new key added to `PREFERENCES` in `web/src/preferences.js`, and a stored folder that no longer exists is ignored.

#### Keyboard shortcut

G then W opens the wiki: a new `sequence: ['g', 'w']` row in the Go to group of `web/src/composables/useShortcutTable.js`, beside G then P, G then T and G then B, with its row in the Keyboard shortcuts modal. W is not used by a plain key row, and the sequence is not a browser shortcut.

#### Context menu entry

N/A for this ticket: pages are read-only here. The tree rows get a menu (Copy link, Copy file path) through `useContextMenu` and the drawer's Copy link and Copy file path pattern in `TicketMenu.vue`, opened by Menu or Shift+F10; Edit and Delete join it in the create-and-edit ticket.

#### Keyboard navigation

Tab reaches the sidebar link, then the wiki's rail, the page and the footer. The tree is one Tab stop: Up and Down move between rows, Right and Left expand and collapse a folder, Home and End go to the first and last row, Enter opens the page. After a page opens, focus moves to the page's heading. Escape inside the tree returns focus to the page. The pattern is `useListNavigation` and `useColumnNavigation`.

#### Accessibility

The tree is a `tree` with `treeitem` rows and `aria-expanded` on folders; the current page has `aria-current="page"`. The rail is a `nav` named "Wiki pages", the footer a `footer` landmark. Opening a page announces its title through `useAnnounce`. Focus rings and contrast use the board's tokens in both themes, and Markdown inside the page keeps `Markdown.vue`'s existing contrast rules. Page changes do not animate.

#### Components and styling

Reuses `Markdown`, `OutlineRail`, `Sheet`, `Flex`, `NavRow`, `List`, `ListItem`, `EmptyState`, `SkeletonLines`, `RelativeTime`, `IllustrationWiki` and `IllustrationNotFound`. New, in a `components/wiki/` feature folder: `WikiMainWindow.vue` (the page container, named as `TicketsMainWindow.vue` is), `WikiPageTree.vue`, `WikiRail.vue` and `WikiPage.vue`, with `useWiki*` composables and a `web/src/api/wiki.js` module. The tree is new because no component draws a nested, collapsible list. The route `/wiki/:path(.*)*` goes in `web/src/router.js` as a lazy `web/src/pages/wiki/[...path].vue`. `useMarkdownLinks` gains the wiki's file pattern beside `ticketDocFor`. The user approves a static mockup before the UI is built: the page, the rail with and without `sidebar.md`, the empty home, 1440 px and 390 px, both themes.

#### Responsive layout

At 1440 px the rail is beside the page and the outline rail is on its right. At 390 px the rail becomes a "Pages" sheet opened from a button in the page header (as the sidebar is a sheet on a phone, `isPhone` in `Sidebar.vue`), the outline rail is hidden, and long tables and code scroll inside their own block. No sideways page scroll.

#### Read-only board

A viewer without write access sees the same pages. This ticket only reads, so the server refuses nothing new.

#### Empty, loading and error states

Loading shows `SkeletonLines`. No home page shows "No home page yet" (and Create home page for a writer, once it works). A wiki folder with no pages shows "No wiki pages yet". A page that does not exist shows `IllustrationNotFound` with "Page not found" and a link to the wiki home. A failed load shows the board's error illustration with Retry. A page deleted under an open reader shows "This page was deleted". No toasts, since reading changes nothing.

#### Live updates

`refresh` in `internal/httpserver/events.go` already fingerprints each ticket folder and sends ticket and sprint events. It gains one fingerprint for `docs/wiki/` and sends `added`, `updated` and `removed` events with the page path and its new hash. The `Event` typedef in `web/src/api/events.js` and `dispatch` in `web/src/composables/useLiveUpdates.js` learn the page events, and the open page and the tree refetch in place, keeping scroll and focus. A page open for reading has no edit to conflict with.

#### CLI, MCP and API parity

Unchanged for reading: `diskette wiki show`, `wiki_get` and `GET /api/v1/wiki/pages/{path...}` (the CLI, MCP and API ticket). The live event is an addition to the existing `GET /api/v1/events` stream, which the CLI and MCP have no use for, so it is browser only.

#### Bulk operations

N/A: reading is one page at a time.

#### Documentation

The Keyboard shortcuts modal's G then W row. The Sidebar's "Coming Soon" Wiki hint is removed. The README tour (DEV-0084) gains a Wiki paragraph.

### Out of Scope

- Creating, editing, renaming and deleting pages.
- `[[links]]`, history, search and backlinks.
- Showing a page's folder README as the folder's page (an open question in the summary).
- Marking installed pages such as `docs/wiki/coding/` as read-only.
- Printing and exporting a page.

### Additional information

- Source: DEV-0005; DEV-0001 spec "Wiki" ("`home.md` is the landing page, `sidebar.md` and `footer.md` render on every page").
- Where: `web/src/router.js`, `web/src/components/sidebar/Sidebar.vue` (the `later` list), `web/src/composables/useShortcutTable.js`, `web/src/composables/useMarkdownLinks.js` (`resolveLink`), `web/src/composables/useCommands.js` (the palette's commands), `internal/httpserver/events.go`.
- Design: mockup needed, as above.
- Related: DEV-0069 (branding adds wiki pages and help entries), DEV-0084 (README).
- Decisions: the root `README.md` stands in for a missing `home.md`, and a folder's `README.md` is the folder's page.
- Open questions: none.
