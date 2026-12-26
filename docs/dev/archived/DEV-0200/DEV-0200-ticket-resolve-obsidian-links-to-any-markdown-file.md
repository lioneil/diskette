---
title: Resolve Obsidian links to any Markdown file
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 5
parent: DEV-0005
created: 2026-11-26T19:24:14+08:00
updated: 2026-12-26T11:34:09+08:00
links: {blocks: [DEV-0201]}
rank: 184320
resolved: 2026-12-26T11:34:09+08:00
---

### Goal

**As a developer who keeps notes in Obsidian**, _I want `[[name]]`, `[[name|label]]`, `[[name#heading]]` and `![[name]]` to resolve to any Markdown file in the project and any image, and `diskette check` to report the ones that match nothing_, **so that** _a vault opened on this repository and the board agree on where every link points_.

### Need / Pain / Gain

DEV-0195 resolves `[[...]]` to wiki pages and ticket codes only. Obsidian resolves a bare name to any Markdown file in the vault by its file name, which in this repository includes ticket files (`DEV-0001-ticket-cache-the-config`), specs, plans and comments, and it embeds notes and images with `![[name]]`. `check` knows nothing of `[[...]]`: the scanner's `links` in `internal/health/health.go` reports only relative Markdown links whose target path does not exist.

### Business Value

The wiki stays usable from Obsidian, which the epic names as a goal, and a typo in a `[[name]]` is caught by `check` like a broken Markdown link is. Markdown links remain the portable form, since GitHub and VS Code show `[[...]]` as plain text.

### Acceptance Criteria

1. [ ] **Given** `[[DEV-0001-spec-diskette]]`, **when** it is shown or resolved, **then** it opens that spec in the document viewer: a bare name matches any Markdown file under the link roots (`LinkRoots` in `internal/config/config.go`) by file name without `.md`, and a ticket code still opens the ticket.
2. [ ] When a name matches several files, the order is the linking file's own folder, then the fewest folders, then path order, as DEV-0195 decides for pages.
3. [ ] `![[logo.svg]]` shows the image from the wiki or the link roots, and `![[Components]]` shows that page's content in place, once, with its own embeds shown as links and a cycle (a page that embeds itself, directly or through another) shown as a link.
4. [ ] `[[name#heading]]` scrolls to the heading in a page or a document, and `[[name|label]]` shows the label.
5. [ ] A path-form link such as `[[coding/vue/components]]` is not resolved, not reported by `check` and not rewritten: it is shown as written, as the epic requires, since Obsidian reads it from the vault root.
6. [ ] **Given** a `[[name]]` outside `docs/wiki/` that matches no Markdown file and no ticket code, **when** `diskette check` runs, **then** it reports a `wikilink` problem with the file and the name, and exits non-zero; `doctor` lists it and `doctor --fix` leaves it alone. The same link inside a wiki page is a red link and `check` passes it.
7. [ ] A link inside a code block or a code span is not reported.
8. [ ] The Go and JavaScript resolvers pass the same fixture cases, extended with files, images and embeds.

### Feature checklist

#### Settings entry

N/A: no option. The epic fixes the behaviour.

#### Keyboard shortcut

N/A: links are followed with Enter.

#### Context menu entry

N/A: an embed has no menu of its own.

#### Keyboard navigation

An embedded page's content is plain page content: its links are in Tab order, and the embed's heading is a link to the source page. An image embed is not focusable. Following a document link moves focus into the viewer, as the drawer's document links do.

#### Accessibility

An image embed takes its alt text from the label (`![[logo.svg|The Diskette logo]]`), and the file name when there is none. An embedded page is a `section` named after its title, and a cycle link says "Embedded earlier on this page". Contrast and motion follow the board's tokens.

#### Components and styling

Reuses `Markdown.vue`, `useMarkdown`, `useMarkdownLinks`, `DocumentDrawer` and `MarkdownWindow` (opening a document), `useWikiLinks` and `internal/wikilink` from DEV-0195. New: `WikiEmbed.vue` (an embedded page's frame) and the embed rule in the `marked` extension. In Go, `wikilink.Resolve` takes the set of Markdown files and images under the link roots, and a new check in `internal/health/health.go` (a `wikilink` kind added to `Kinds`) reads the files as `links` does. The user approves a static mockup before the UI is built: an embedded page, an embedded image and a cycle, 1440 px and 390 px, both themes.

#### Responsive layout

An embedded image scales to the page's width (`max-width: 100%`) and an embedded page keeps its own tables inside their scrolling blocks. No sideways page scroll at 390 px.

#### Read-only board

Unchanged: resolving and showing are reads, so every viewer sees the same and the server refuses nothing.

#### Empty, loading and error states

An unresolved name is a red link as in DEV-0195. An embed whose file is missing shows "Embed not found: logo.svg" in place of the image or page. `check` prints "wikilink: docs/dev/todo/DEV-0042/DEV-0042-spec-login.md links to [[Onboarding]], which matches no Markdown file or ticket". No toasts.

#### Live updates

An embedded page or image that changes on disk updates through the page and file events DEV-0193 added. A file created or removed elsewhere turns links red or normal in place.

#### CLI, MCP and API parity

- CLI: `diskette check` and `diskette doctor` report the `wikilink` problem; `diskette wiki resolve` (link ticket) resolves any file name.
- API: `GET /api/v1/wiki/resolve` widens to files and images, and the `/api/v1/meta` check results (if the board shows them) carry the new kind.
- MCP: `wiki_resolve` widens the same way. There is no MCP tool for `check`, so nothing else changes there.

#### Bulk operations

N/A: `check` already reports every file at once.

#### Documentation

`diskette check --help` lists `wikilink` among the problem kinds, and the wiki's linking page gains an "Obsidian links" section: the forms that work, path-form being left alone, and Markdown links being the portable form.

### Out of Scope

- Rewriting names after a file is renamed (DEV-0201).
- Obsidian aliases in front matter, block references (`[[name#^id]]`), and callouts.
- Autocomplete and a link picker.
- Reading an Obsidian vault's `.obsidian` settings, such as its "new link format".

### Additional information

- Source: DEV-0005 (the second paragraph, "Obsidian-style `[[name]]`, `[[name|label]]`, `[[name#heading]]` and `![[name]]` links ... `check` reports a `[[name]]` that matches no Markdown file and no ticket code").
- Where: `internal/wikilink` (from DEV-0195), `internal/health/health.go` (`Kinds`, the scanner's `links`), `internal/mdlink/mdlink.go` (`Files`), `internal/config/config.go` (`LinkRoots`), `web/src/composables/useMarkdown.js`.
- Design: mockup needed.
- Related: DEV-0195 and DEV-0201.
- Decisions: a red link inside `docs/wiki/` is a page still to write, as the DEV-0001 spec's Wiki section says, so `check` reports an unmatched `[[name]]` only outside `docs/wiki/`.
- Open questions: none.
