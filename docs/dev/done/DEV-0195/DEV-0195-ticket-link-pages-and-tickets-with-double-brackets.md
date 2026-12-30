---
title: Link pages and tickets with double brackets
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 8
parent: DEV-0005
created: 2026-11-26T19:24:14+08:00
updated: 2026-12-31T00:43:46+08:00
links: {blocks: [DEV-0196, DEV-0199]}
rank: 179200
sprint: SPRINT-0013
resolved: 2026-12-31T00:43:46+08:00
---

### Goal

**As a wiki author**, _I want to link to a page or a ticket with `[[Page Name]]`, `[[Page Name|label]]`, `[[Page Name#heading]]` and `[[DEV-0001]]`_, **so that** _links are short to type, survive a page moving between folders, and show which pages are still to be written_.

### Need / Pain / Gain

Pages link to each other only with relative Markdown links such as `(vue/components.md)`, which break when a file moves and cannot point at a ticket by its code. `mdlink` (`internal/mdlink/mdlink.go`) finds only `[text](target)` links. `useMarkdown` renders Markdown with `marked`, and `useMarkdownLinks.resolveLink` turns a relative link into a board route, a file URL or an external URL. Neither knows `[[...]]`. The spec says a link to a missing page "renders red and opens the page editor", so nothing about the wiki feels like a wiki until these links work.

### Business Value

A fast way to connect notes and tickets, and the link syntax the rest of the epic builds on: rename (rewrites them) and backlinks (lists them).

### Acceptance Criteria

1. [x] **Given** a page holds `[[Components]]`, **when** it is shown, **then** the link reads "Components" and opens the page named Components, found by file name ignoring case, with spaces and hyphens treated as the same character.
2. [x] `[[Components|the guide]]` reads "the guide", `[[Components#Props]]` opens the page scrolled to the heading whose slug is `props` (the `slug` function in `useMarkdown.js`), and `[[Components#Props|the props]]` does both.
3. [x] `[[DEV-0001]]` reads "DEV-0001 and the ticket's title" and opens the ticket in the drawer, and a code that matches no ticket is red.
4. [x] **Given** a name that matches no page, **when** the page is shown, **then** the link is red with the title "Page not found, click to create it". For a writer, a press opens the New page modal with that name filled in, and for a reader it only shows the title.
5. [x] When two pages share a file name in different folders, the link opens the one in the linking page's folder, else the one with the fewest folders, else the first in path order.
6. [x] The same links work in a ticket's description, comments and documents, so a ticket can point at a page.
7. [x] `[[...]]` inside a fenced code block or a code span stays literal text, as `mdlink.Find` leaves code alone.
8. [x] A Go resolver and a JavaScript resolver give the same answer for every case in one shared fixture file, which both test suites read.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

N/A: links are followed with Enter on the focused link, as every link is. No new key.

#### Context menu entry

N/A for this ticket. A link's own context menu is the browser's.

#### Keyboard navigation

A rendered wiki link is a native link: Tab reaches it, Enter follows it. A red link is also a link, and Enter on it opens New page for a writer. Closing New page returns focus to the red link. A heading link moves focus to the heading.

#### Accessibility

A red link has a title and an accessible description ("Page not found, activate to create it"), and is not told apart by colour alone: it has a dashed underline in both themes, and its colour keeps 4.5:1 contrast on the page background in light and dark. A ticket link reads its code and title. No motion.

#### Components and styling

Reuses `Markdown.vue`, `useMarkdown` (a `marked` extension beside `useHints().markedHints`), `useMarkdownLinks`, `useTicketRoute` for opening a ticket and `WikiNewPageModal` from DEV-0194. New: `useWikiLinkResolver` (the JavaScript resolver, working on the cached page list and the board's ticket codes) and `web/src/styles` rules for `.wiki-link` and `.wiki-link-missing` following the class rule (whole words, the component's name as prefix). In Go, a new `internal/wikilink` package: `Find` (skips code like `mdlink.Find`) and `Resolve`. The user approves a static mockup before the UI is built: a page with found, label, heading, ticket and red links, in a ticket description and in a page, both themes.

#### Responsive layout

Links wrap with the text at 390 px. A long label breaks at spaces and never widens the page. No sideways scroll.

#### Read-only board

A reader sees red links, but a press does not open New page, and the server refuses a page write as DEV-0194 says.

#### Empty, loading and error states

While the page list loads, `[[...]]` links show as plain text and update when it arrives. A ticket code that is not loaded yet resolves from the board's ticket list. No toasts: following a link changes nothing.

#### Live updates

Creating or deleting a page elsewhere (the page events from DEV-0193) turns red links to normal links and back without a reload, in the open page and the open ticket drawer.

#### CLI, MCP and API parity

- API: `GET /api/v1/wiki/pages` (DEV-0192) returns every page path, which is all the browser's resolver needs. `GET /api/v1/wiki/resolve?name=...&from=...` returns what a name resolves to (a page path, a ticket code or nothing), for clients that do not hold the list.
- CLI: `diskette wiki resolve NAME [--from PAGE] [--json]`.
- MCP: `wiki_resolve` with the same input and output.
- `wiki show --json` and `wiki_get` gain a `links` list: each `[[...]]` in the page with its target and whether it resolves, so an agent sees red links without parsing.

#### Bulk operations

N/A: links are written in text, one at a time.

#### Documentation

A "Linking" section in the wiki: a new page `docs/wiki/linking.md` that shows each form, and `--help` for `wiki resolve`. The README (DEV-0084) names Markdown links as the portable form, since GitHub and VS Code show `[[...]]` as plain text.

### Out of Scope

- Rewriting links when a page is renamed (DEV-0196).
- Listing who links to a page (DEV-0199).
- Matching any Markdown file or image by name, embeds with `![[name]]`, and `check`. Support for Obsidian's links was dropped on 2026-12-26.
- Path-form `[[folder/name]]`, which is left alone as Obsidian reads it from the vault root.
- Autocomplete while typing `[[`.

### Additional information

- Source: DEV-0005; DEV-0001 spec "Wiki" (`[[Page Name]]`, `[[label|Page Name]]` and `[[DEV-0001]]`, red link opens the editor).
- Where: new `internal/wikilink`; `internal/mdlink/mdlink.go` (`codeRanges`, kept for reuse as the pattern, since the code-range logic is unexported); `web/src/composables/useMarkdown.js`, `web/src/composables/useMarkdownLinks.js`.
- Design: mockup needed.
- Related: DEV-0001 spec writes the label first (`[[label|Page Name]]`); the epic and Obsidian write the name first (`[[name|label]]`). This ticket follows the epic and amends the spec, and accepts only the name-first order, so a link is never resolved by guessing which side is the name.
- Open questions: none.
- Checked against the code on 2026-12-28:
  - `useWikiLinks.js` exists since DEV-0193 and gives the tickets root and the page paths. The new resolver uses its `paths`, so it takes another name.
  - `scripts/wikipublish` publishes the marked pages to the GitHub wiki, where double brackets have their own meaning. It has to turn them into plain links, or refuse them.
  - The first load of the board has about 4 KB left of its 155 KB budget, so new code is loaded with the wiki page or when it is used.
