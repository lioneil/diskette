---
title: Keep Obsidian links working through renames
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 5
parent: DEV-0005
created: 2026-11-26T19:24:14+08:00
updated: 2026-12-26T11:34:09+08:00
rank: 185344
resolved: 2026-12-26T11:34:09+08:00
---

### Goal

**As a maintainer who imports, renumbers and repairs tickets**, _I want `import`, `renumber` and `doctor --fix` to rewrite the `[[name]]` links to a file whose name changed_, **so that** _the Obsidian links in pages and tickets keep working after those commands_.

### Need / Pain / Gain

Every command that renames files already rewrites relative Markdown links, through `mdlink.RewriteFiles` (`internal/mdlink/mdlink.go`): `apply` in `internal/importer/importer.go` after it moves tracker tickets into the new layout, `Renumber` in `internal/domain/renumber.go` (through `s.rewriteLinks`) after it gives a ticket a new code and renames its files, and `merge` in `internal/health/fix.go` (which `doctor --fix` runs) after it joins a split ticket folder. A `[[DEV-0007-ticket-cache-the-config]]` link is not found by `mdlink.Find`, so it is left pointing at a name that no longer exists. `move` changes only the column folder, and the file names stay, so `[[name]]` links need nothing there.

### Business Value

The Obsidian forms stay valid through the commands that rename files, so `check` (DEV-0200) does not fail after a clean `renumber`. A bare name is rewritten only when the file name changes, so most `[[...]]` links never need touching.

### Acceptance Criteria

1. [ ] **Given** `[[DEV-0007-ticket-cache-the-config]]` in a page and a ticket, **when** `diskette renumber` gives that ticket the code `DEV-0123`, **then** both links read `[[DEV-0123-ticket-cache-the-config]]`, and `|label`, `#heading` and `![[...]]` forms keep their label, heading and embed mark.
2. [ ] The same rewrite happens when `doctor --fix` renames the files of a ticket folder it merges or renumbers, and when `import` renames files into the Diskette layout.
3. [ ] `[[DEV-0007]]` (a ticket code) is not rewritten when the ticket's code changes, because two tickets shared the old code and the link cannot tell which was meant; it is listed among the files that still name the old code, as `renumber` already lists text mentions (`Renumbered.Mentions`).
4. [ ] `move` rewrites no `[[...]]` link, since the file name is unchanged.
5. [ ] A path-form link `[[folder/name]]` is never rewritten.
6. [ ] A `[[...]]` in a code block or span is not rewritten.
7. [ ] A rewrite changes only the name part of the link, byte for byte, and each rewritten file is written with the same atomic, hash-checked write as the Markdown rewrite. A file that cannot be written is reported and left as it was.
8. [ ] After each of the three commands, `diskette check` reports no `wikilink` problem that the command caused.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

N/A: command line only.

#### Context menu entry

N/A: command line only.

#### Keyboard navigation

N/A: command line only.

#### Accessibility

N/A for the browser. Output follows the CLI's existing summary lines, plain text with no colour-only cues.

#### Components and styling

N/A: no UI. In Go, the change is in `internal/mdlink`: `RewriteFiles` also rewrites `[[...]]` names for every entry of the moves map whose file name (without `.md`) differs from the new one, using `wikilink.Find` (DEV-0195), so `rewriteLinks`, the importer and `doctor --fix` all gain it with no change to their callers. The wiki's own rename (DEV-0196) already calls the same rewrite for a page.

#### Responsive layout

N/A: no UI.

#### Read-only board

N/A: these commands run on the machine, not through the board. The board's own writes are unchanged.

#### Empty, loading and error states

The commands print what they rewrote: "Rewrote 3 [[links]] in 2 files". A file that could not be written prints "links in docs/wiki/home.md were not rewritten: ..." through the existing `Warn` path (`Service.Warn`), and the command continues.

#### Live updates

A rewrite changes files, so the board's page and ticket events (read ticket) update any open page and drawer. No conflict handling is added: the rewrite uses the hash-checked write, and a file changed meanwhile is reported and skipped.

#### CLI, MCP and API parity

Unchanged: `diskette import`, `diskette renumber` and `diskette doctor --fix` are the commands. The MCP tools and the API have no renumber, import or doctor today, so there is nothing to add. The board's page rename calls the same rewrite.

#### Bulk operations

N/A: each command already works on the whole project.

#### Documentation

`diskette renumber --help`, `diskette import --help` and `diskette doctor --help` state that `[[name]]` links to a renamed file are rewritten and `[[code]]` links are listed. The wiki's linking page says the same under "Obsidian links".

### Out of Scope

- Rewriting path-form `[[folder/name]]` links.
- Rewriting after a file is renamed outside Diskette, beyond what `doctor --fix` already repairs for a ticket's duplicate code.
- Fixing a `[[name]]` that never matched, which `doctor` lists and leaves.
- Rewriting `[[code]]` links on renumber.

### Additional information

- Source: DEV-0005 ("`import`, `renumber` and `doctor --fix` rewrite a name whose file was renamed ... and `move` needs nothing because the name does not change").
- Where: `internal/mdlink/mdlink.go` (`RewriteFiles`, `Moves`), `internal/importer/importer.go` (`apply`), `internal/domain/renumber.go` (`Renumber`, `mentions`), `internal/domain/service.go` (`rewriteLinks`), `internal/health/fix.go` (`merge`), `internal/domain/move.go`.
- Design: N/A, no UI.
- Related: DEV-0200 (the `wikilink` check), DEV-0196.
- Open questions: none.
