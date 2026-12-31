---
title: Suggest pages and tickets after double brackets
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 5
parent: DEV-0005
sprint: SPRINT-0013
created: 2026-12-29T23:34:43+08:00
updated: 2026-12-31T21:08:23+08:00
resolved: 2026-12-31T21:08:23+08:00
---

### Goal

**As a wiki author**, _I want a list of matching pages and tickets to open when I type `[[` in the editor_, **so that** _I can link to one without remembering its exact name or code_.

### Need / Pain / Gain

DEV-0195 adds `[[Page Name]]` and `[[DEV-0001]]` links, and its ticket leaves suggestions out of scope. A writer has to know the exact file name of a page or the code of a ticket, and a typing mistake makes a red link to a page that does not exist. The gap was found on 2026-12-29 while testing the wiki demo. The editor already opens a list for `@` mentions, so a writer expects the same after `[[`.

### Business Value

Links are quick to write and point at real pages and tickets, so the wiki gets more of them and fewer broken ones.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A: typing `[[` opens the list, and the Keyboard shortcuts window has a row for it under While writing.

#### Context menu entry

N/A

#### Keyboard navigation

The list works as the `@` list does. The arrow keys move through it, Enter and Tab insert the highlighted item, and Escape closes the list and leaves the typed text. The cursor stays in the text, and after a pick it is behind the closing brackets.

#### Accessibility

The list has a name, the highlighted item is announced through `aria-activedescendant`, and the number of matches is announced when it changes, as `useMarkdownEditorMentions` does for the team.

#### Components and styling

The starting point is the `@` list: `useMarkdownEditorMentions.js`, `useMarkdownEditorMentionPlace.js`, `MarkdownEditorMentions.vue` and `MarkdownEditorMention.vue`. The parts both lists need are shared. A page's row shows its title and its path, and a ticket's row shows its code and its title. A mockup is needed.

#### Responsive layout

The list stays inside the screen at 1440 px and at 390 px, with long titles and paths cut or wrapped and no sideways page scroll.

#### Read-only board

A viewer who cannot write has no editor, so the list never opens.

#### Empty, loading and error states

With no match the list closes, and the writer can finish a link to a page that does not exist yet. When the pages or the tickets cannot be loaded, typing continues without the list.

#### Live updates

A page or a ticket that is added, renamed or removed while the list is open changes the list.

#### CLI, MCP and API parity

Browser only: the list helps with typing. It reads the lists of pages and tickets the board already loads.

#### Bulk operations

N/A

#### Documentation

The linking page of the guide, `docs/wiki/guide/linking.md`, says that typing `[[` opens the list.

### Out of Scope

- Suggesting the headings of a page after `#`.
- Creating a page from the list. The red link already does it.

### Additional information

- Source: testing the demo of DEV-0194, DEV-0195 and DEV-0196 on 2026-12-29: "[[text]]" does not have dropdown suggestions in the editor.
- Design: the mockup was approved on 2026-12-31.
- Related: DEV-0195 is needed first, because this ticket uses its links and its code. The `@` list came with DEV-0289.
- Where: `web/src/composables/useMarkdownEditorMentions.js` (`typed`, which finds the `@` being typed on both tabs, and `pick`, which inserts the choice).
- The list opens on both the Visual and the Markdown tab, in every editor that shows these links: wiki pages, ticket descriptions and comments. The board has no editor for documents. It stays closed inside code.
- Decided on 2026-12-31: pages and tickets are two groups in one list, and a page that its file name cannot reach gets a relative Markdown link. The spec has the rest.
