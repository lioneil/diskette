---
title: 'Branding: favicon, logo, About, help center and wiki pages'
type: epic
priority: Low
reporter: lioneil
created: 2026-11-02T08:58:56+08:00
updated: 2026-12-14T15:40:25+08:00
rank: 58368
resolved: 2026-12-14T15:40:25+08:00
---

### Goal

Give Diskette a recognizable identity and the pages that explain it: a logo and favicon, an About page, help center entries reachable from the board, and wiki pages that describe the product. Requested by the user on 2026-11-02 as an epic or a sprint of its own.

### Scope

- A logo for the app bar's brand and the README, in light and dark versions. Today the app bar shows the project name in the serif face beside a key badge (`AppBar.vue`), and the repo has no logo file.
- A favicon served as `/favicon.svg`: the server already serves that path from the embedded assets (`internal/httpserver/assets_test.go`), but `web/index.html` links none and `web/public/` holds only fonts.
- System tray icons drawn from the logo, for Linux, macOS and Windows, added on 2026-11-26.
- An About page or modal: the version, the license, the project's link, and credits for the Streamline Freehand illustrations and the Lucide icons.
- Help center entries from the app bar's help button, which opens only the Keyboard shortcuts modal today (`ShortcutsTrigger.vue`): getting started, the board, sprints and planning, the CLI and the MCP server.
- Wiki pages in `docs/wiki/` that describe Diskette for users and contributors, readable on the board once the wiki (DEV-0005) ships.

### Work order

The user wants the logo, the favicons and the tray icons in place before the repository goes public (DEV-0189); the rest of the scope is not yet tickets.

1. DEV-0203: Draw the Diskette logo and favicons (2, integration; the mark is designed outside the repository)
2. DEV-0204: Draw the tray icons and add make install (3; the tray icons are drawn from the mark)
