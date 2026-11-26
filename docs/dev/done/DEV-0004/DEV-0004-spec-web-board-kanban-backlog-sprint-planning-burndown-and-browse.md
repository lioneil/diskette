# Web board: serve, the JSON API, live updates and the read-only board

**Code:** DEV-0004
**Date:** 2026-10-28

## Problem

The [DEV-0001 spec](../DEV-0001/DEV-0001-spec-diskette.md) promises a web board next to the CLI, and Diskette has none: tickets can be read only in a terminal or an editor. agent-kit's docs viewer (`tools/docs/` in agent-kit) already has a Vue 3 kanban board, a ticket drawer, Markdown rendering, a command palette and live updates, but it reads the old `tracker` layout through a Python server and has its own look. The board is too large for one change, so it is split into three tickets: this one serves a read-only board; [DEV-0016](../DEV-0016/DEV-0016-ticket-web-board-editing-drag-and-drop-moves-ticket-and-comment.md) adds editing; [DEV-0017](../../in-progress/DEV-0017/DEV-0017-ticket-web-board-planning-backlog-sprint-planning-burndown-velocity.md) adds sprints, charts and settings.

## Goal

`diskette serve` starts a localhost-only web server with a JSON API that returns the same shapes as the CLI's `--json`, and serves the viewer's Vue SPA, ported onto that API, restyled with the Gesso design system and embedded in the binary. The SPA shows the kanban board and every ticket with its fields, body, links, documents and comments. A change made in an editor, by the CLI or by an agent appears in an open browser within two seconds, without a reload.

## Design

### `diskette serve`

`diskette serve [--host H] [--port N]` opens the project that holds the working directory and listens on `H:N`, `127.0.0.1:7700` by default. `--port 0` takes a free port. Once listening it prints `serving <project name> at http://<host>:<port>` when stdout is a pipe or a file, or on a terminal without `NO_COLOR`, an Artisan-style block: an `INFO` badge with `Serving <project name> at <url>`, then `Press Ctrl+C to stop the server.` It runs until SIGINT or SIGTERM, then shuts down, giving open requests a second to finish, and exits 0. A port already in use exits 2 with the hint `run diskette serve --port N with a free port`. The board has no login, so binding anything other than a loopback address is an explicit choice: with `--host 0.0.0.0`, `--host ::` or a LAN address it also prints `warning: the board has no login, and anyone on your network can read every ticket` on stderr (a `WARN` badge on a terminal), and for `0.0.0.0` or `::` the URL names this machine's LAN address, the source address of its default route, or its hostname when it has no such route. A remote board with logins is out of scope.

### The `httpserver` package

`httpserver.New(svc *domain.Service, assets fs.FS) *Server` builds the whole server, an `http.Handler` holding the API, the project files, the SPA and the guards, and `(*Server).Watch(ctx)` runs the live update ticker until the context ends. `serve` passes the embedded SPA; tests pass an `fstest.MapFS`. The handler runs every call to the domain service while holding one mutex, since `Service` is not safe for concurrent use. Reads are cheap, and one browser makes few calls.

**Guards.** Every request passes two checks before routing, against DNS rebinding and against other sites calling the API from a browser:

- the `Host` header's host is `localhost`, `127.0.0.1` or `[::1]`, with any port, or, when `--host` binds beyond loopback, this machine's hostname or one of its interface addresses;
- an `Origin` header, when present, is `http://` followed by one of those hosts, with any port.

A request that fails either check gets 403 with the error shape and code `forbidden`. Any loopback port is allowed so the Vite dev server can call the API during front-end work.

**Errors.** Every API error is the CLI's `{"error": {"code", "message", "hint"}}` shape. The status follows the `fail` kind: `validation` 422, `not_found` 404, `conflict` 409, `lock_busy` 503, `internal` 500. An unknown `/api/` path is a 404 in the same shape.

### The API

All routes are `GET` in this ticket and return JSON written without HTML escaping, as the CLI does. Each read refreshes the index first through the same refresh the live updates use (below), so a change made outside Diskette appears on the next request and is announced to every browser.

| Route | Returns | Same shape as |
|---|---|---|
| `/api/meta` | `{name, key, dir, columns: [{name, resolved, hidden}], team: [Member], me: Me or null}`, where `dir` is the project folder's absolute path | (new) |
| `/api/tickets?q=QUERY&all=1` | `[Ticket]`, without bodies | `diskette list QUERY --json` (`--all`) |
| `/api/tickets/{code}` | `Detail`: the ticket with its body, links, documents and comments | `diskette show CODE --json` |
| `/api/sprints` | `[Sprint]` | `diskette sprint list --json` |
| `/api/events` | Server-Sent Events, below | (new) |

Every listed ticket, in `list --json`, in `/api/tickets` and on `show --json`, carries `comment_count` and `doc_count`, the numbers of comments and documents `show` would list (each left out when zero), so the cards can show them without a request per ticket.

`q` takes the `list` query language (`assignee=claude type=bug free text`); its parser moves from the CLI into `index.ParseQuery` so both share it, and an unknown key is a 422 naming the nearest key. `me` is null when `whoami` would fail.

### Project files

`GET /files/{path...}` serves a file of the project so the SPA can show documents and images and follow relative links. `path` is relative to the project folder, with `/` separators. Only a file under the tickets root or `docs/wiki/` (the link roots) is served; any other path, a path that cleans to somewhere else, a `.diskette/` path and a folder are 404. The response sets `Content-Type` from the extension (`.md` as `text/markdown; charset=utf-8`), `X-Content-Type-Options: nosniff` and `Content-Security-Policy: sandbox`, so an SVG or HTML file opened directly cannot run script with the board's origin. A ticket's `progress/` folder holds local notes and is served like any other file under the root.

### Live updates

A refresh function in `httpserver` calls `Service.Refresh` under the mutex, compares a fingerprint of each ticket folder (the count of files below it and the newest modification time among them) with the one it saw last, and publishes one event per changed code:

- `added`, `updated`, `removed` or `moved` from the index's `Changes`, with the ticket's new hash (empty for `removed`);
- `added`, `removed` or `moved` for a folder that appeared, went or changed column, and `updated` for one whose fingerprint changed, when the index did not report that code.

The fingerprints are what catch the CLI's writes: the index is shared, and every CLI write refreshes it itself, so the server's own `Changes` are empty for a ticket the CLI made, moved, edited or commented on. They also catch a new comment or an edited spec, which the index never reports. The first refresh only records the folders, so starting the server announces nothing.

A ticker calls the refresh once a second while at least one browser is connected; the API reads call it too, and since every caller goes through it, no change is reported twice or lost between two callers. `GET /api/events` is an SSE stream: it starts with `retry: 2000`, sends each event as `data: {"kind","code","hash"}`, and sends a `: ping` comment every 15 seconds so proxies and sleeping laptops notice a dead connection. A slow client whose buffer of 64 events fills is disconnected, and its `EventSource` reconnects and reloads.

The SPA keeps one `EventSource` open. Any event reloads the board, debounced by 150 ms so a burst of writes costs one fetch; an event for the open ticket refetches it in place, keeping its scroll position. After a reconnect, and when the tab regains focus after 30 seconds or more away, the SPA reloads the board and the open ticket. When the browser hides the page (`pagehide`), the SPA closes its `EventSource`, so a page that Chrome keeps in its back-forward cache keeps no connection open: `diskette serve` answers over HTTP/1.1, where Chrome allows six connections to a host, and streams left open by cached pages would leave the next page's API requests waiting. When the page is shown again from that cache (`pageshow` with `persisted` set), the SPA opens a fresh stream and reloads the board, the sprints and the open ticket.

### The SPA

The front end is in `web/`: Vue 3, Vue Router, Vite, `marked` and DOMPurify, with Mermaid loaded only when a document holds a `mermaid` block. It is ported from agent-kit's viewer, keeping the parts this ticket needs and leaving out the wiki, the logs view and drag and drop, which belong to later tickets.

**Mockup.** The approved mockup is `progress/mockup/index.html` in this ticket's folder (local, since `progress/` is not in git). It is the reference for layout, spacing, motion and copy; where this section and the mockup differ, the mockup wins. Its field dropdowns, notifications bell and simulated live events are mockup-only, as the paragraphs below say.

**Routes.** `/` redirects to `/board`. `/board` is the board; `/board/:code` is the board with that ticket's drawer open, so a ticket has a link, survives a reload, and back and forward work. An unknown code shows a not-found message in the drawer.

**Board.** One column per configured column that is not hidden, in config order, each with its ticket count and a collapse button that narrows it to a rail. A card shows the code, title, type icon, priority, assignee, points, labels, sprint, and its comment and document counts, the same in every column, resolved ones included. Within a column cards keep the server's order. Above the board, one 55px white header row with a bottom border holds the title "Board" in body ink and the ticket count ("17 tickets", or "4 of 17 tickets" while filtering) on the left, and on the right a white text filter over code and title (`/` focuses it), borderless filter menus for type, priority, assignee, label and sprint built from the loaded tickets (the assignee rows lead with an avatar that the tick replaces when chosen), a "Clear" button with an × while any filter is on, a vertical separator, and a sort by manual order, priority, code or updated. When the main area is narrower than 940px the row wraps into two. Filter and sort choices are kept per browser in `localStorage`, read and written inside `try`. The board runs edge to edge with its gutters as margin on the columns, so the columns end flush with the bottom and the sideways scrollbar sits on the window's edge; a column scrolls its own cards. A plain mouse wheel over empty board space scrolls the board sideways with an eased glide (instant under reduced motion); over a column it scrolls that column. Arrow keys move focus between cards. On a phone the columns snap into place as they scroll sideways inside the board frame, and the page itself never scrolls sideways.

**Ticket drawer.** A panel that slides over the board from the right, above a scrim that covers the board and sidebar (clicking it closes the drawer, and Tab skips what is under it), and a bottom sheet over the same scrim on a phone. Its left edge drags to resize it between 360px and the window width less 160px, the arrow keys step it when the edge has focus, a double-click resets it to 480px, and the width is kept per browser. Its 55px header, level with the board header, holds the type icon, the code, a button that copies the ticket file's absolute path (the project folder joined to `path`), a button that copies the ticket's link, and close. Below it the title and a meta grid (type, priority, column, assignee, reporter, points, sprint, parent, labels, due, created, updated, resolved, with the parent as a link); each value leads with its glyph in a fixed 24px slot so icons, dots and avatars line up. Type, priority, column and assignee are read-only in this ticket and become dropdowns in DEV-0016. Then the body as Markdown, the links grouped by kind with each title as a link to that ticket, each document as a collapsed section that fetches its Markdown from `/files/` when opened and has a copy button for its absolute path beside the caret, and the comments in order with replies indented under the comment they answer. Escape closes the drawer and focus returns to the card of the ticket it shows, or to the card of the ticket it opened on when that ticket has no card, or to the board's first card.

**Markdown and relative links.** The renderer resolves every relative link and image against the folder of the file it came from, which keeps the relative-link rule working in the browser:

- a link to a ticket file (`<root>/<column>/<CODE>/<CODE>-ticket-*.md`) opens `/board/<CODE>`;
- a link to another file under a ticket folder, such as a spec, opens `/board/<CODE>` with that document's section expanded and scrolled into view;
- an image, and any other relative link, points at `/files/<resolved path>`;
- an absolute URL opens in a new tab with `rel="noopener"`; an anchor scrolls within the drawer.

Raw HTML in Markdown is sanitised by DOMPurify before it is inserted.

**Shell.** A 48px app bar across the top holds, on the left, the sidebar toggle (`[` toggles it too) and the project name in the navy serif with its key as a badge; in the middle, a search-shaped command centre in the manner of VS Code's ("Search <project>" with its key hint); on the right, a Live status pill (Offline while the stream is down), a keyboard shortcuts button and a Settings button. The command centre, ⌘K or Ctrl+K opens the command palette in place over it: it finds tickets by code or text through `/api/tickets?q=`, lists recently opened tickets when empty, and opens the chosen one; ⌘⇧P or Ctrl+Shift+P, or a leading `>`, switches it to commands (go to the board, open settings, the three themes, show shortcuts, toggle the sidebar, copy the open ticket's link). The sidebar below the bar lists Board with its count, then the columns with their counts (each scrolls the board to that column), then the later views (Sprints, Reports, Wiki, Chat) shown disabled, and the person from `/api/meta`'s `me` at the bottom, which opens Settings; it has no search and no theme switch, and on a phone becomes a bottom sheet with a grabber over a scrim, like the ticket panel. The Settings modal is sections of titled rows: Appearance, with the theme as a row of pressed buttons (System, Light, Dark) applied at once and kept in `localStorage`; and This board, the project, folder, served address and `whoami`, read-only. `?` opens the shortcuts list. Key hints show ⌘ on macOS and Ctrl elsewhere. A banner under the app bar says when the server cannot be reached, offers "Retry now", and is removed once it answers again. Elements that the app removes with `v-if` (the drawer, the sidebar, menus, popovers, dialogs and scrims) play a short enter and leave animation through Vue's `<Transition>`, about 120 to 180ms, and none under reduced motion. The notifications bell in the mockup is DEV-0018.

**Look.** The SPA uses Gesso's tokens and components. `web/src/styles/imago-tokens.css` and `imago-components.css` are verbatim copies of the `imago-tokens` and `imago-components` style blocks of Gesso's `index.html`, each opening with a comment naming the Gesso version it came from; app layout that Gesso does not cover is in `web/src/styles/app.css`, built on the tokens alone. The viewer's templates are rewritten onto Gesso's classes: `.btn` variants, `.badge`, `.field` and `.input`, the kanban kit's `kcol` and `kcard` parts, the docked panel and bottom sheet, the command palette, the accordion and the meta grid. Icons are Lucide, copied verbatim, except the sidebar's view icons, which are Streamline's Freehand Duotone free set (Layouts Top Three Columns, Focus Motion, Performance Increase Clipboard, Bookmarks Document, Messages Bubble Square Text) with the black tone drawn in the row's text colour and the blue tone in `--accent`, credited in the page source as the set's free licence asks. EB Garamond, Gesso's serif, is bundled as a latin-subset WOFF2 so the board works offline; the sans and mono stacks are system fonts. Gesso's conventions apply: tokens only, scoped selectors, a visible focus ring, full keyboard use, and nothing scrolls sideways at 390px.

### Build and embedding

`web/` holds its own `package.json` and lockfile. `npm run build` runs Vite with minified output, a separate chunk per route and for Mermaid, hashed file names under `assets/` and no source maps, then a small Node script (`web/scripts/compress.mjs`, using `node:zlib` only) writes a `.br` and a `.gz` beside every `.js`, `.css`, `.svg` and `.html` file, and fails the build when the gzipped JavaScript that `index.html` loads at start passes 150 KB. `index.html` preloads the entry chunk and the font, which is copied unhashed from `web/public/fonts/`.

`web/embed.go` (package `web`) embeds `all:dist` as `web.Dist`. `web/dist/` is ignored by git except a committed `.gitkeep`, so `go build`, `go vet` and `go test` work without Node. When `dist` holds no `index.html`, `serve` still runs the API and answers every page with a short HTML message naming `make web`. A `Makefile` at the repo root adds `make web` (`npm ci` and `npm run build` in `web/`) and `make build` (`make web`, then `go build -o diskette ./cmd/diskette`), which keeps debug info for development, and `make release` (`make web`, then the same build with `-trimpath -ldflags "-s -w"`), which leaves out the debug info and local paths for a release, about 5.7 MB smaller.

**Serving the assets.** A `GET` outside `/api/` and `/files/`:

- for a file in `dist`, serves it, choosing the `.br` or `.gz` variant from `Accept-Encoding` (Brotli first) with `Content-Encoding` and `Vary: Accept-Encoding` set; files under `assets/` get `Cache-Control: public, max-age=31536000, immutable`, and every other file gets `Cache-Control: no-cache`;
- for any other path, serves `index.html`, so a deep link such as `/board/DEV-0004` loads the SPA;
- `index.html` always gets `Cache-Control: no-cache`.

### Packages

- `internal/httpserver`: `New`, the guards, routes, error mapping, project files, assets, and the live update hub.
- `internal/index`: gains `ParseQuery`, moved from `internal/cli/list.go`.
- `internal/domain`: gains `Tickets`, which takes the column check, the sprint resolution and the body blanking out of the `list` command so the CLI and the API share them.
- `internal/cli`: gains `serve.go`; `list` calls `index.ParseQuery`.
- `web/`: the SPA and `embed.go`.
- `internal/api`: gains `Meta`, `Column` and `Event`.

## Testing

Go tests run `httpserver` through `httptest` against a real temp project and real SQLite: the guards, the status mapping, a contract test that `/api/tickets` and `/api/tickets/{code}` return the same JSON as `list --json` and `show --json`, the project file rules, the asset rules (variant choice, cache headers, the SPA fallback, the missing-build page), and an SSE test that edits a ticket file and adds a comment file and reads both events from the stream. A `cli` test starts `serve --port 0` on a context that is then cancelled, and checks the printed URL answers and the command returns 0.

The front end has no automated tests. It is checked by `npm run build` (which also enforces the 150 KB budget) and by driving the board in a browser through the Verification Plan below.

## Out of scope

Every write in the browser, including the drawer's field dropdowns (DEV-0016); the backlog, sprint views, charts, epics and every setting beyond the theme (DEV-0017); notifications (DEV-0018); the wiki (DEV-0005); the MCP HTTP endpoint and its bearer token (DEV-0003); a desktop app, which would reuse this handler in a Wails window and is part of distribution (DEV-0006); logins, and any protection for a board served beyond loopback other than the Host and Origin guards.

## Acceptance Criteria

1. `diskette serve` listens on `127.0.0.1` at the default or given port, or on the address `--host` names with a warning that the board has no login; it prints the URL, exits 0 on interrupt, and exits 2 with a hint when the port is taken.
2. A request whose `Host` or `Origin` is not loopback gets 403 with the error shape.
3. `/api/tickets` and `/api/tickets/{code}` return the same JSON as `list --json` and `show --json`; `/api/meta` and `/api/sprints` return the project, columns, team, me and sprints; errors use the CLI shape with the mapped status.
4. `/files/` serves files under the link roots only, with the sandbox and nosniff headers, and refuses every other path with 404.
5. The board shows every non-hidden column and its tickets, filters and sorts them, and opens any ticket at `/board/<CODE>` with its fields, body, links, documents and comments; relative links in Markdown open the linked ticket or document, and images load.
6. A ticket edited in an editor, a ticket made or moved by the CLI, and a comment added by the CLI each appear in an open browser within two seconds, without a reload.
7. The binary serves the SPA from its embedded build with Brotli or gzip, immutable caching for hashed assets and `no-cache` for `index.html`; a deep link survives a reload; the build fails when the initial gzipped JavaScript passes 150 KB; a binary built without the SPA still runs the API and names `make web`.
8. The board works by keyboard alone, follows the light and dark themes, and has no sideways page scroll at 390px.
9. `gofmt -l .` prints nothing, `go vet ./...` and `go test -count=1 ./...` pass, and `npm run build` passes in `web/`.
10. A board card's link is named by what the card shows, with the type as a word, "<n> points" ("1 point") for the points and "assigned to <full name>" for the assignee where the card shows them. The app bar's search button is named "Search diskette": its key cap is hidden from screen readers, and `aria-keyshortcuts` names Ctrl+P and ⌘P.
11. Given the ticket drawer open over the board, when it closes, then focus goes to the card of the ticket it shows; when that ticket has no card, to the card of the ticket it opened on; and when neither has a card, to the board's first card. The search palette opens a ticket over the page it is used on, at `/board/<code>` or `/planning/<code>`.
12. When the browser hides a board page, the board closes its event stream; when the page is shown again from the back-forward cache, the board opens a fresh stream and reloads the board, the sprints and the open ticket. Every full page load of the board in one tab draws its tickets, however many board pages that tab has left behind.

## Verification Plan

**VP-1: Serve (AC 1)**
- Preconditions: the binary built with `make build`, in a copy of this repo.
- Expectations: `serve` prints its URL and stops cleanly; a second `serve` on the same port is refused.
- Verified when: `curl` on the printed URL returns the SPA, Ctrl+C exits 0, and a second `diskette serve` while the first runs exits 2 with the `--port` hint.

**VP-2: Guards (AC 2)**
- Preconditions: `serve` running.
- Expectations: requests naming another host or origin are refused; loopback requests pass.
- Verified when: `curl -H 'Host: evil.test'` and `curl -H 'Origin: http://evil.test'` on `/api/meta` return 403 with `"code":"forbidden"`, and the same request with `Origin: http://localhost:5173` returns 200.

**VP-3: API mirror (AC 3)**
- Preconditions: `serve` running in a copy of this repo.
- Expectations: the API and the CLI agree.
- Verified when: `/api/tickets` equals `diskette list --json`, `/api/tickets/DEV-0004` equals `diskette show DEV-0004 --json` (both compared with `jq -S`), `/api/tickets/DEV-9999` is 404 with the error shape, and `/api/tickets?q=bogus=1` is 422.

**VP-4: Project files (AC 4)**
- Preconditions: `serve` running in a copy of this repo.
- Expectations: files under the link roots are served with the safety headers; nothing else is.
- Verified when: this ticket's spec is served as `text/markdown` with `Content-Security-Policy: sandbox`, and `/files/.diskette/config.yml`, `/files/go.mod` and `/files/docs/dev/../../go.mod` are 404.

**VP-5: Board and ticket view (AC 5, AC 8, AC 10, AC 11)**
- Preconditions: `serve` running in a copy of this repo, a browser at 1280px and at 390px.
- Expectations: the board and every ticket read as described, by mouse and by keyboard, in both themes; a card's accessible name reads its type, code, "<n> points", title and "assigned to <full name>", and the search button's reads "Search diskette" with its `aria-keyshortcuts`. Closing the drawer puts focus on the card AC 11 names, a card in a collapsed lane counting as no card, and the palette opens a ticket at `/board/<code>` on the board and at `/planning/<code>` on the Planning page.
- Verified when: each non-hidden column shows the tickets `diskette list` shows for it; filtering by type and sorting by priority reorder the cards; DEV-0004's drawer shows its fields, body, its spec as a section, and its links; the link to DEV-0016 in its body opens DEV-0016; reload on `/board/DEV-0004` reopens the drawer; clicking the scrim closes it; the drawer's copy buttons copy the absolute paths of the ticket and of its spec; Tab, Enter, Escape, ⌘K or Ctrl+K and ⌘⇧P or Ctrl+Shift+P reach and operate every control; Dark in Settings turns the board dark with readable contrast; at 390px `document.documentElement.scrollWidth` equals the viewport width.

**VP-6: Live updates (AC 6)**
- Preconditions: the board open in a browser on DEV-0004's drawer.
- Expectations: outside changes appear without a reload.
- Verified when: editing DEV-0004's title in an editor updates the drawer and its card, `diskette new "Live"` adds a card to the first column, `diskette move` moves it, and `diskette comment DEV-0004 "hello"` adds the comment to the open drawer, each within two seconds.

**VP-7: Assets (AC 7)**
- Preconditions: the binary built with `make build`, then a second binary built with plain `go build` from a clean clone.
- Expectations: the first serves compressed, cached assets; the second runs without the SPA.
- Verified when: a hashed `.js` asset returns `Content-Encoding: br` for `Accept-Encoding: br, gzip` and `gzip` for `Accept-Encoding: gzip`, with the immutable header; `index.html` returns `no-cache`; the build log reports the initial JavaScript size under 150 KB; the second binary's `/` names `make web` and its `/api/meta` returns 200.

**VP-8: Suite (AC 9)**
- Preconditions: the branch checked out, Node installed.
- Expectations: every local check passes.
- Verified when: `gofmt -l .` prints nothing, `go vet ./...` and `go test -count=1 ./...` exit 0, and `npm run build` in `web/` exits 0 with the budget line under 150 KB.

**VP-9: Back-forward cache (AC 12)**
- Preconditions: `serve` running on a scratch project with one ticket, and Chrome with its back-forward cache on (the default).
- Expectations: a board page left by a full page load keeps no connection to the server, and a page brought back by Back catches up and stays live.
- Verified when: nine full page loads of `/board?l=1` to `/board?l=9` in one tab each draw the ticket's card within a second. A ticket made while the ninth page is on screen adds its card:

  ```
  diskette new "Two"
  ```

  Back shows the eighth page from the back-forward cache (a `window.mark` value set on that page before the ninth load still reads the same) with the "Two" card. A ticket made after Back adds its card to that page within two seconds:

  ```
  diskette new "Three"
  ```

## Amendments

- 2026-11-13, bug DEV-0071: AC 10 added. The spec listed a card's parts and the app bar's search button and said nothing about the names a screen reader reads: a card read a bare number for its points, the assignee's initials and nothing for the type, and the search button read "Search diskette Ctrl P".
- 2026-11-13, bug DEV-0072: AC 11 added. The spec said focus returns to the card that opened the drawer and nothing about a drawer showing a ticket with no card, such as one the palette opened that a filter hides: closing it left focus on the page body. The palette opened every ticket at `/board/<code>`, which took the user off the Planning page. The Design's drawer paragraph and VP-5 changed to match.
- 2026-11-26, bug DEV-0165: AC 12 added. The spec said the SPA keeps one `EventSource` open and nothing about leaving the page: a board page left by a full page load kept its stream open in Chrome's back-forward cache, and after five such loads in one tab the six connections Chrome allows a host over HTTP/1.1 were used up, so the next board page showed its loading skeleton and no tickets. The Design's live-updates paragraph changed and VP-9 was added to match; the whole-ticket review had VP-9 check that Back restored the page from the cache, since a fresh load of the same address also passes the rest of it.
