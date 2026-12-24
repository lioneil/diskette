# Read the wiki on the board

**Goal:** A Wiki page on the board that shows the files under `docs/wiki/` as linked, live pages with a tree, a home page, a sidebar and a footer.

**Architecture:** The server's refresh compares the wiki's pages by modification time and size, and announces changes on the existing event stream. The web app gets a lazy `/wiki/:path(.*)*` route whose components read the existing wiki API. The ticket drawer opens over a wiki page through a `ticket` query value.

**Tech stack:** Go, Vue 3.5, vue-router 5.6, scoped CSS, Vitest.

## Global constraints

- Visible changes outside the wiki page: the sidebar's Wiki row moves from Coming Soon to the views, the shortcut row, the palette command, and a link from a ticket document to a wiki page opens the wiki in the same tab. Any other visible difference is a regression.
- No component under `components/wiki/` is built before the user approves the mockup. The approved mockup sets the layout, sizes, icons and copy.
- The server gives no new file access: `serveRoots` in `internal/httpserver/files.go` stays as it is.
- Ticket and sprint events keep their exact JSON, so `page` is left out of them.
- Every implementation brief includes the Lessons for agent briefs from `CLAUDE.md` and the three lesson groups it names. Every review brief includes `docs/wiki/work/review-checklist.md` verbatim.
- Untested claims: the plan's code has not been run. `window.history.state` holding `position` and `forward` is vue-router's internal behavior, and Task 6 proves it in a browser with the pinned version.

## Code grounding

### Server

- Modify: `internal/domain/wiki.go`: a `WikiStamps` method gives each page's modification time and size.
  - Reuse: `pagePaths` lists the pages and `wikiFile` applies the path rules and returns the file's `fs.FileInfo`. `WikiPages` reads every file, so it does not fit a check that runs each second.
- Modify: `internal/api/api.go`: `Event` gains `Page`, with `omitempty`.
  - Shared defaults: `publish` in `events.go` is the only writer, and `openEvents` in `web/src/api/events.js` the only reader.
- Modify: `internal/httpserver/events.go`: `refresh` calls a new `announcePages`, which mirrors `announceSprints`.
- Modify: `internal/httpserver/server.go`: `Server` gains the last stamps, guarded by `mu`, beside `sprintFolders`.
- Test: none added, under Testing effort. `internal/httpserver/events_test.go` keeps passing, which proves the JSON of ticket and sprint events.
- Layers: the server, the event stream and the web change. The CLI, API and MCP already read pages: `internal/cli/wiki.go`, `wikiPages` and `wikiPage` in `internal/httpserver/api.go`, and `wiki_list` and `wiki_get` in `internal/mcpserver/tools.go`.

### Web: state and routing

- Create: `web/src/api/wiki.js`: `listPages()` and `getPage(path)`.
  - Reuse: `json` in `web/src/api/client.js`; the module mirrors `web/src/api/sprints.js`. Each path segment is encoded on its own, as `getFile` in `web/src/api/files.js` does.
- Create: `web/src/composables/useWikiPages.js`: the page list, and the rules between an address and a page.
  - Reuse: `useTickets.js` is the closest page state.
  - Composable state: the list at module level, and one watcher in a detached `effectScope`, as `useDrawerCollapse.js` does.
- Create: `web/src/composables/useWikiFile.js`: one page's text, which follows live events.
  - Reuse: `useDocumentFile.js` has the turn counter and the reload that keeps the scroll position. It reads `/files/` and follows the open ticket, so it does not fit.
- Create: `web/src/composables/useWikiTree.js`: the tree's rows, the collapsed folders and the keys.
  - Reuse: `useListNavigation.js` moves a highlight that wraps and has no levels, so it does not fit a tree. Collapsed folders use `readFolder` and `saveFolder` of `useFolderStorage.js`, restored and saved as `useDrawerCollapse.js` does.
  - Storage: `PREFERENCES.wikiCollapsed` is `diskette.wiki.collapsed`, by project folder. A value that is not `true`, and a folder that no longer exists, are ignored.
- Create: `web/src/composables/useWikiScroll.js`: the scroll position of each history entry.
  - Reuse: `useBoardScroll.js` serves the board's lanes only.
- Create: `web/src/composables/useWikiDrawerFocus.js`: the focus after the ticket drawer closes, mirroring `useTicketsDrawerFocus.js`.
- Create: `web/src/composables/useTicketOf.js`: the open ticket's code for any route location, which `useTicketRoute.js` and `useEditGuard.js` share. `local/composable-shape` allows one export per composable file.
- Modify: `web/src/composables/useTicketRoute.js`: on `/wiki` the ticket is the `ticket` query value.
- Modify: `web/src/composables/useCurrentView.js`: the `wiki` view.
  - Shared defaults: `Sidebar.vue`, `usePlanningRedirect.js`, `useDocumentTitle.js`, `useCommands.js`, `useShortcuts.js` and `useTicketRoute.js` read it, and compare it with a named view.
- Modify: `web/src/composables/useEditGuard.js`: the update guard compares the ticket in both forms.
- Modify: `web/src/composables/useLiveUpdates.js` and `web/src/api/events.js`: page events.
  - Shared defaults: `pulse` stays for ticket and sprint events, since `useTicketsView.js` loads the archived tickets when it rises. `useLivePulse.js` also watches the new ref.
- Modify: `web/src/composables/useMarkdownLinks.js`, `web/src/composables/useMarkdown.js` and `web/src/components/document/Markdown.vue`: wiki links.
  - Shared defaults: `resolveLink` gains a result key, and its other callers are `useMarkdown.js` and `imageSource`. `Markdown` gains an optional `pages` prop, so its four other callers stay as they are.
- Modify: `web/src/composables/useOutline.js`: headings in a wiki page are grouped as "Page", and headings in the wiki footer are skipped.
- Modify: `web/src/router.js`, `web/src/preferences.js`, `web/src/composables/useShortcutTable.js`, `web/src/composables/useShortcuts.js`, `web/src/composables/useCommands.js` and `web/src/components/sidebar/Sidebar.vue`: the entry points.
  - Icons: the sidebar keeps `IllustrationWiki`, and the command uses the existing `IconBookOpenText`.
- Test: `web/tests/useTicketRoute.test.js`: the query form. A mistake there can drop an unsaved edit, which is the negative path that matters.

### Web: components

The user approved the mockup on 2026-12-24, and the ticket stays at 8 points. The rail is 240 px wide, the page column 804 px with 40 px sides, and the outline is at the right edge with its menu opening to the left.

- Create: `web/src/pages/wiki/[path].vue`: renders `WikiMainWindow` and calls `useRecentRecorder`, as `web/src/pages/tickets/[code].vue` does.
- Create: `web/src/components/wiki/WikiMainWindow.vue`: the header, the rail, the page and the ticket drawer.
  - Reuse: `TicketsMainWindow.vue`, with the same `Scrim`, `FadeTransition` and `ItemDetail` in `#overlays`.
  - Tier and composition: container; `PageHeader`, `Flex` with `gap="none"`, `WikiRail`, `WikiPagesSheet`, `WikiPage`.
- Create: `web/src/components/wiki/WikiRail.vue`: a `nav` named "Wiki pages" with `sidebar.md` above the tree.
  - Tier and composition: container; `Sheet`, `Flex`, `Markdown`, `WikiPageTree`.
- Create: `web/src/components/wiki/WikiPageTree.vue` and `web/src/components/wiki/WikiPageTreeRow.vue`: the tree and one row.
  - Reuse: no component in `web/src` has the role `tree` or `treeitem`.
  - Tier and composition: molecules; `List`, `ListItem`, `Flex`, `IconChevronRight`.
- Create: `web/src/components/wiki/WikiPageMenu.vue` with `web/src/composables/useWikiPageMenu.js`: Copy link and Copy file path.
  - Reuse: one menu serves every row, as `TicketContextMenu.vue` serves every card. The gestures come from `useContextMenu.js`, and the copying from `copy` and `copyPath` in `useClipboard.js`.
  - Icons: `IconLink` and `IconCopy`, as `TicketMenu.vue` uses them.
- Create: `web/src/components/wiki/WikiPagesSheet.vue`: the rail in a bottom sheet at 760 px and narrower.
  - Reuse: `EpicsSheet.vue` with `DrawerPanel`, `SheetGrabber`, `Scrim`, `CloseButton` and `useFocusTrap`.
- Create: `web/src/components/wiki/WikiPage.vue`: the text, the last change, the outline, the footer and the loading, missing, deleted and failed states.
  - Tier and composition: container; `Markdown` with `reading`, `RelativeTime`, `OutlineRail`, `SkeletonLines`, `EmptyState`, `IllustrationWiki`, `IllustrationNotFound`, `IllustrationServerError`, `Button`.
- Create: `web/src/components/wiki/WikiFooter.vue`: `footer.md` in a `footer` element.
- Create: `web/src/components/wiki/WikiPageArticle.vue`: the painted text with its title and last change, so that `WikiPage` keeps the states, the outline and the footer.
- Create: `web/src/components/wiki/WikiPageMessage.vue`: the empty, missing, deleted and failed states over `EmptyState`. It takes `view` and `isWorking` as props, because the view also decides what `WikiPage` draws and Retry outlives the message.
- Create: `web/src/components/wiki/WikiPagesButton.vue`: the header button that opens the Pages sheet.
- Create, in `web/src/composables/`: one composable per component or concern. `useWikiMainWindow`, `useWikiRail`, `useWikiPage`, `useWikiPageArticle`, `useWikiPageTreeRow`, `useWikiPagesSheet` and `useWikiFooter` hold their component's state. `useWikiAddress` gives the page the address opens, `useWikiLinks` what `Markdown` needs for links, `useWikiPagesSheetState` whether the sheet is open, `useWikiPageFocus` and `useWikiTreeFocus` the focus, `useWikiTitle` the tab's title, `useWikiPageTree` the tree's clicks and keys, `useWikiPlace` the place that holds while diagrams and images load, and `useWikiRevisit` a link to the address already open.
- Modify: `web/src/props/makeGapProps.js`, `Flex.vue`, `Grid.vue` and `List.vue`: the gap step `xx-small` (2 px), which the tree's rows use.
- Modify: `web/src/styles/imago-tokens.css` and `EpicsSheet.vue`: the shadow token `--shadow-sheet`, with the value both sheets already had.
- Modify: `web/src/composables/useDocumentDrawer.js`: a document opened over a wiki page keeps the address's heading.
- Classes: each is its component's kebab-case name (`wiki-main-window`, `wiki-rail`, `wiki-page-tree`, `wiki-page-tree-row`, `wiki-pages-sheet`, `wiki-page`, `wiki-footer`). `web/src` has no class or file with these names today.
- Events and docs: `defineEmits` with a call-signature `@type`, and JSDoc on every prop, composable and helper.
- Tests: none added for the components, under Testing effort. The User Testing Guide covers them.

### Documentation

- Modify: `README.md`: a Wiki bullet under Features, and the Planned line "A wiki next to the tickets, with history and search." becomes the parts that have not shipped: editing, history and search.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2 | VP-1 | Task 5, Walkthrough steps 2 and 3 |
| US-2 | AC-3 to AC-5 | VP-1 | Tasks 4 and 6, Walkthrough steps 2, 21 and 22 |
| US-3 | AC-6 to AC-12 | VP-1 | Tasks 4 and 5, Walkthrough steps 4 to 7 |
| US-4 | AC-14 to AC-18 | VP-2 | Task 6, Walkthrough steps 8 and 9 |
| US-5 | AC-19 to AC-25, AC-36 | VP-3 | Tasks 3, 4 and 6, `web/tests/useTicketRoute.test.js`, Walkthrough steps 10 to 16 and 26 to 28 |
| US-6 | AC-6, AC-13 | VP-1 | Task 5, Walkthrough step 17 |
| US-7 | AC-26 to AC-29 | VP-4 | Tasks 2 and 4, Walkthrough steps 18 to 20 |
| US-8 | AC-30 to AC-35 | VP-5 | Tasks 5 and 6, Walkthrough steps 23 to 25 |

## Phase 1: Mockup and page events

The mockup settles what is built in Phase 3. The page events are independent of it and are proven with `curl`.

### Task 1: Static mockup

**Kind:** peripheral
**Breaking cases:** N/A: a static page for review.
**Covered by:** the user's approval

**Files:**

- Create: `docs/dev/in-progress/DEV-0193/progress/mockup/index.html`, `mockup.js` and `styles/`, starting from the token files in `docs/dev/done/DEV-0233/mockup/styles/`

- [x] **Step 1:** Build one page with a switch for each state: a page with the rail and `sidebar.md`; the rail without `sidebar.md`; a page with a footer, an outline, a wide table and a missing link; a row's menu; "No home page yet"; "No wiki pages yet"; "Page not found"; "This page was deleted"; the failed load; and the ticket drawer over a page. Each shows at 1440 px and 390 px in Light, Dark, Retro Light and Retro Dark. The text is this repo's own `docs/wiki/coding/vue/components.md` and page list.
- [x] **Step 2:** Load it in a headless browser, and check for no script error and no sideways scroll at 390 px.
- [x] **Step 3:** Show it to the user, apply their changes, and record the approval date in the spec.
- [x] **Step 4:** Write the approved component shapes into Code grounding, and set the ticket's points again if the rounds changed its size.

### Task 2: Page events

**Kind:** core
**Breaking cases:** two edits within one second that keep the size must still be seen (the modification time is compared in nanoseconds); an unreadable wiki folder must not announce every page as removed (a failed listing replacing the last one).

**Files:**

- Modify: `internal/domain/wiki.go`, `internal/api/api.go`, `internal/httpserver/events.go`, `internal/httpserver/server.go`

**Interfaces:**

- Consumes: `(s *Service) pagePaths() ([]string, error)`, `(s *Service) wikiFile(page string) (string, fs.FileInfo, error)`, `(s *Service) WikiPage(page string) (api.WikiContent, error)`
- Produces:

  ```go
  // PageStamp is what tells a changed page from an unchanged one without reading it.
  type PageStamp struct {
  	Modified int64
  	Size     int64
  }

  func (s *Service) WikiStamps() (map[string]PageStamp, error)
  ```

  ```go
  type Event struct {
  	Kind string `json:"kind"`
  	Code string `json:"code"`
  	Hash string `json:"hash"`
  	Page string `json:"page,omitempty"`
  }
  ```

- [x] **Step 1:** Add `WikiStamps`. It leaves out a page that `WikiPages` would leave out, and returns an empty map for a project with no wiki.
- [x] **Step 2:** Add `Page` to `Event` and extend its comment: a page event has an empty code.
- [x] **Step 3:** In `refresh`, take the stamps and announce `added`, `updated` and `removed` pages in path order after the sprints. The first refresh only records them. When `WikiStamps` fails, keep the last stamps and announce nothing, so tickets still refresh. An added or updated page carries the hash `WikiPage` returns, and an empty hash when it cannot be read.
- [x] **Step 4:** Run the Go tests:

  ```
  go test ./internal/...
  ```

- [x] **Step 5:** Commit: `feat: announce wiki page changes on the event stream`.

### Testing

- [x] **Unit** · N/A: Testing effort adds no test for this, and the existing event tests cover the unchanged events.
- [x] **Feature** · `internal/httpserver/events_test.go` passes unchanged.
- [x] **Verification** · the Manual, which proves the server half of Spec VP-4.

##### Manual *(covers the server half of VP-4)*

1. Build the binary without the web build:

   ```
   go build -o /tmp/diskette-wiki ./cmd/diskette
   ```

2. Seed a project:

   ```
   scripts/dev-seed.sh /tmp/wiki-events /tmp/diskette-wiki
   ```

3. Serve it in one terminal:

   ```
   /tmp/diskette-wiki -C /tmp/wiki-events serve --port 7797
   ```

4. Follow the events in a second terminal:

   ```
   curl -N http://127.0.0.1:7797/api/v1/events
   ```

5. Create `/tmp/wiki-events/docs/wiki/notes/plan.md` with the text `# Plan`. Expect an event with kind `added` and page `notes/plan` within 2 seconds.
6. Change its text to `# Plans`. Expect kind `updated` and a new hash.
7. Delete it. Expect kind `removed` and an empty hash.
8. Stop the server and remove `/tmp/wiki-events` and `/tmp/diskette-wiki`.

## Phase 2: Routing, state and links

Everything here has no look of its own, so it does not wait for the mockup.

### Task 3: The open ticket over a wiki page

**Kind:** core
**Breaking cases:** closing the drawer with an unsaved edit on `/wiki/a?ticket=DEV-0001` must ask first (the path and `params.code` are the same before and after); opening a document in the drawer must not ask (the query changes and the ticket does not).

**Files:**

- Create: `web/src/composables/useTicketOf.js`
- Modify: `web/src/composables/useCurrentView.js`, `web/src/composables/useTicketRoute.js`, `web/src/composables/useEditGuard.js`
- Test: `web/tests/useTicketRoute.test.js`

**Interfaces:**

- Produces: `useCurrentView()` whose `view` may be `'wiki'`; `useTicketRoute()` with the same `{ code, isOpen, open, close }`; `useTicketOf()` in `web/src/composables/useTicketOf.js` with `{ isWiki, ticketOf }`, where `isWiki(route)` is the one place that knows the wiki's path pattern and `ticketOf(route)` returns the open ticket's code for any route location, or an empty string.

- [x] **Step 1:** Read `/wiki` and `/wiki/...` as `wiki` in `useCurrentView`, and `/wikis` as the board.
- [x] **Step 2:** Add `ticketOf`: under `/wiki` it returns `query.ticket` when that is a string, and elsewhere `params.code`. On the wiki, `open(code)` pushes the same path and hash with `{ ticket: code }`, and `close()` pushes the same path and hash with no query.
- [x] **Step 3:** In `useEditGuard`, compare `ticketOf(to)` with `ticketOf(from)`, and also ask when the path under `/wiki` changes, since that closes the drawer.
- [x] **Step 4:** Extend `useTicketRoute.test.js`: `/wiki/work/releases` is the wiki view; `open` and `close` on it push the addresses of Step 2; the code is read from the query there, and a `ticket` query on `/board` is ignored.
- [x] **Step 5:** Show that each new test can fail: break the line it covers, run it, and restore the line.

  ```
  npm --prefix web test -- useTicketRoute
  ```

- [x] **Step 6:** Commit: `feat(web): open a ticket over a wiki page`.

### Task 4: Pages, live updates and links

**Kind:** core
**Breaking cases:** a page name with a space, `#` or `?` must keep its address through a reload (encoding per segment); an answer for a page the reader has left must be dropped (a slow request overwriting the open page); an editor that saves by replacing the file sends `removed` and then `added`, and the page must come back.

**Files:**

- Create: `web/src/api/wiki.js`, `web/src/composables/useWikiPages.js`, `web/src/composables/useWikiFile.js`
- Modify: `web/src/api/events.js`, `web/src/composables/useLiveUpdates.js`, `web/src/composables/useLivePulse.js`, `web/src/composables/useMarkdownLinks.js`, `web/src/composables/useMarkdown.js`, `web/src/components/document/Markdown.vue`, `web/src/composables/useOutline.js`

**Interfaces:**

- Produces:

  ```js
  // api/wiki.js; a WikiPage is { path, title, updated, reserved }
  listPages() // Promise<WikiPage[]>
  getPage(path) // Promise<WikiPage & { hash: string, content: string }>

  // useWikiPages()
  // state is 'loading' | 'error' | 'empty' | 'ready'
  // resolve(address) returns the page's path, or ''
  // routeFor(path) returns the address of a page
  ({ pages, state, load, resolve, routeFor })

  // useWikiFile(path), where path is a ref or getter and '' loads nothing
  // state is 'idle' | 'loading' | 'ready' | 'missing' | 'deleted' | 'error'
  ({ page, state, error, reload })

  // useLiveUpdates() gains lastPage, the latest page event: { kind, page, hash }
  ```

- [x] **Step 1:** Write `api/wiki.js`, and add `page` to the `Event` typedef in `api/events.js`.
- [x] **Step 2:** In `onEvent` of `useLiveUpdates`, an event with a `page` sets `lastPage` and returns, before `lastEvent`, `pulse` and the reloads. `useLivePulse` watches `[pulse, lastPage]`.
- [x] **Step 3:** Write `useWikiPages`. `resolve('')` is `home`, else `README`, else nothing. `resolve(address)` is the page of that path, else `<address>/README`, else nothing. `routeFor` encodes each segment, and shortens `x/README` to `/wiki/x` when the list has loaded and holds no page `x`. The list loads again 150 ms after the last of a burst of page events (`useDebounce`) and when `reloaded` rises.
- [x] **Step 4:** Write `useWikiFile` with the turn counter of `useDocumentFile`. An `added` or `updated` event for its path, or a rise of `reloaded`, fetches again in place and keeps the text on screen when that fails. A `removed` event, or a 404 on such a fetch, gives `deleted`, which lasts until the path changes or the page is added again.
- [x] **Step 5:** In `resolveLink`, after the ticket patterns, a path that matches `^docs/wiki/(.+)\.md$` returns `{ wiki: '<page path>' }` with its anchor. The other results stay as they are.
- [x] **Step 6:** Give `Markdown` the prop `pages` (`Array`, default `null`): "The paths of the wiki's pages, given when the text is a wiki page". In `useMarkdown`:
  - a `wiki` result links to `routeFor(page)` with the anchor as the hash, in the same tab;
  - when `pages` is given and does not hold the page, the link becomes a `span` with the class `markdown-inert-link` and the title "Page not found";
  - when `pages` is given, a ticket link keeps the current path and sets `?ticket=CODE`, with `doc` for a document, and carries `data-ticket`, which joins `FORBID_ATTR`;
  - when `pages` is given, the text is painted again when the list or the current path changes, since both are part of its links.
- [x] **Step 7:** In `useOutline`, headings inside `[data-component="WikiPage"]` are grouped as "Page" with the file name, and headings inside `[data-component="WikiFooter"]` are left out.
- [x] **Step 8:** Run the tests that cover the changed files:

  ```
  npm --prefix web test -- useMarkdown useLiveUpdates useOutline useTicketsView
  ```

- [x] **Step 9:** Commit: `feat(web): load wiki pages and resolve links to them`.

### Testing

- [x] **Unit** · `web/tests/useTicketRoute.test.js` with the query form, and the existing tests of the changed composables.
- [x] **Feature** · N/A: no server change.
- [x] **Verification** · N/A: nothing is reachable in the browser until Phase 3, which proves Spec VP-1 to VP-5.

##### Manual

N/A: the User Testing Guide covers this phase through the page.

## Phase 3: The Wiki page

Starts when the user has approved the mockup.

### Task 5: Entry points, rail and tree

**Kind:** peripheral
**Breaking cases:** a deleted folder that held the focused row must leave the tree with one Tab stop (roving `tabindex` on a removed row); a page and a folder of the same name must be two rows with two addresses (`coding.md` beside `coding/README.md`).
**Covered by:** User Testing Guide steps 2 to 7, 17 and 23 to 25

**Files:**

- Create: `web/src/pages/wiki/[path].vue`, `web/src/components/wiki/WikiMainWindow.vue`, `WikiRail.vue`, `WikiPageTree.vue`, `WikiPageTreeRow.vue`, `WikiPageMenu.vue`, `WikiPagesSheet.vue`, `web/src/composables/useWikiTree.js`, `web/src/composables/useWikiPageMenu.js`
- Modify: `web/src/router.js`, `web/src/preferences.js`, `web/src/components/sidebar/Sidebar.vue`, `web/src/composables/useShortcutTable.js`, `web/src/composables/useShortcuts.js`, `web/src/composables/useCommands.js`

**Interfaces:**

- Consumes: `useWikiPages()` with `{ pages, state, load, resolve, routeFor }`, and `useWikiFile(path)` with `{ page, state, error, reload }`.
- Produces: `useWikiTree()` with the visible rows in order, each `{ key, name, level, isFolder, isExpanded, path, setsize, posinset }`, where `path` is empty for a folder with no README.

- [x] **Step 1:** Add the route and the page component. `WikiMainWindow` loads the page list and, through `useBoard`, the tickets, which the drawer, the sidebar's count and the ticket links need. The tickets root for links is a ticket's path without its last three parts, as `useTicketPanel` works it out.
- [x] **Step 2:** Add the entry points:
  - the sidebar row `Wiki` with the title `Wiki (G then W)` after Tickets, and no Wiki entry in `later`;
  - the row `{ keys: ['G', 'then', 'W'], label: 'Open the wiki', sequence: ['g', 'w'], action: 'wiki' }` in the Go to group;
  - the command `Go to the wiki` after `Go to Tickets`.
- [x] **Step 3:** Build the tree from the page paths by the rules of AC-8 and AC-9, with a page labelled by its title, a folder by its README's title, and a folder with no README by its folder name. Opening a page expands the folders above it without saving that as a choice.
- [x] **Step 4:** Add the keys. Up, Down, Home and End move over the visible rows without wrapping. Right expands a closed folder, then moves to its first row. Left collapses an open folder, then moves to its parent. Enter opens the row's page, or toggles a folder that has none. Escape focuses the page's heading.
- [x] **Step 5:** Add the row menu, by right click, Menu and Shift+F10. Copy link gives the board's address with `routeFor(path)`, and Copy file path gives `docs/wiki/<path>.md` to `copyPath`. A folder with no README has no menu.
- [x] **Step 6:** Add the Pages button and sheet at 760 px and narrower. Picking a page closes the sheet and focuses the heading. Closing it another way focuses the Pages button. While it is open, G then W, Shift+F and the plain keys do nothing.
- [x] **Step 7:** Update the existing tests that assert the Coming Soon row, the commands or the shortcut rows, and run them:

  ```
  npm --prefix web test -- Sidebar useCommands useShortcut ShortcutsModal
  ```

- [x] **Step 8:** Commit: `feat(web): add the wiki page with a tree of its pages`.

### Task 6: The page

**Kind:** peripheral
**Breaking cases:** Back after a link must return to the earlier scroll position while the page loads again (restoring before the text is there); a live edit while the reader is halfway down must not move the page or the focus.
**Covered by:** User Testing Guide steps 8 to 16 and 18 to 22

**Files:**

- Create: `web/src/components/wiki/WikiPage.vue`, `web/src/components/wiki/WikiFooter.vue`, `web/src/composables/useWikiScroll.js`, `web/src/composables/useWikiDrawerFocus.js`
- Modify: `web/src/components/wiki/WikiMainWindow.vue`, `web/src/composables/useDocumentTitle.js`

**Interfaces:**

- Consumes: `useWikiFile(path)` with `{ page, state, error, reload }`, `useTicketRoute()` with `{ code, close }`, and `Markdown` with `path="docs/wiki/<page>.md"`, `root`, `source`, `pages` and `reading`.
- Produces: `useWikiScroll(scroller, isReady)`, which saves and restores the scroll position.

- [x] **Step 1:** Build the page and its states with the approved copy: "No home page yet", "No wiki pages yet", "Page not found" and "This page was deleted", the last two with a link to `/wiki`, and the failed load with Retry through `useRetryButton`.
- [x] **Step 2:** Show the title above the text only when the text has no level-one heading after painting. Give the page's heading `tabindex="-1"`. When a page opens by an action in the wiki, focus the heading with `preventScroll` and announce the title through `useAnnounce`. The first load of the address moves no focus.
- [x] **Step 3:** Write `useWikiScroll`. It keeps a map from `window.history.state.position` to a scroll position. When the path changes, it saves the old page's position under the old entry, before the new page is drawn. When the new page is ready, it scrolls to the address's heading if there is one, else to the saved position when `history.state.forward` shows the entry was returned to, else to the top. A change of the query alone moves nothing.
- [x] **Step 4:** Open the drawer over the page as `TicketsMainWindow.vue` does. After it closes, focus the link with that ticket's `data-ticket`, or the heading when there is none.
- [x] **Step 5:** Title the tab `<page title> · <project name>` on the wiki.
- [x] **Step 6:** Check these states in a real browser: hover, focus, an open row menu, the ticket drawer, the Pages sheet, all four themes, and 390 px.
- [x] **Step 7:** Commit: `feat(web): show wiki pages with live updates and working links`.

### Task 7: README

**Kind:** peripheral
**Breaking cases:** N/A: documentation.
**Covered by:** the user's review

- [x] **Step 1:** Edit `README.md` as Code grounding says, with the `prose` skill.
- [x] **Step 2:** Commit: `docs: describe the wiki in the README`.

### Testing

- [x] **Unit** · the existing web tests pass, with the changed assertions of Task 5.
- [x] **Feature** · N/A: no server change in this phase.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4 and VP-5

##### Manual *(covers VP-1 to VP-5)*

N/A: the User Testing Guide covers them, and its rehearsal is the proof.

## User Testing Guide

*Rehearsed 2026-12-24: driven once, 7 steps corrected and re-driven.*
*Needs you: nothing.*

### Setup

The agent does this before the hand-off: builds `./diskette` from the branch with `make build`, and makes the project `/tmp/wiki-demo` with these files.

- `docs/wiki/home.md`: links to `work/releases.md`, `work/README.md`, `work/releases.md#after-the-release` and `missing.md`, an image `assets/logo.svg`, and links to WK-0001 and to its spec.
- `docs/wiki/sidebar.md`, `docs/wiki/footer.md` and `docs/wiki/README.md`.
- `docs/wiki/work/README.md` with the title "How we work", and `docs/wiki/work/releases.md` with ten headings, a wide table and the heading "After the release" near its end, with a screen of text under it.
- `docs/wiki/work/diagram.md`, with a Mermaid diagram above its sections.
- `docs/wiki/work/deep/no-heading.md`, which has no level-one heading.
- Ticket WK-0001, whose description links to `docs/wiki/work/releases.md`, with a spec.

### Walkthrough *(covers VP-1 to VP-5)*

1. The board is running already. If http://127.0.0.1:7796 does not open, start it:

   ```
   cd /tmp/wiki-demo
   XDG_CONFIG_HOME=/tmp/wiki-demo/.config /storage/development/lioneil/diskette/diskette serve --port 7796
   ```

2. Open http://127.0.0.1:7796/board and press G, then W. Expect the address `/wiki` and the text of `home.md`.
3. Press `?`. Expect "Open the wiki" with G then W under Go to. Press Escape.
4. Look at the rail. Expect the text of `sidebar.md`, then the tree with the folder "How we work" first.
5. Click the chevron of "How we work". Expect its pages to hide, and the open page to stay.
6. Reload the browser. Expect the folder to be collapsed still.
7. Click the name "How we work". Expect the text of `work/README.md` at `/wiki/work`.
8. Expand "How we work" and open the Releases page from the tree. Expect its title, its last change, an outline and the text of `footer.md` at the end.
9. Under "How we work", the folder `deep` is open. Click `no-heading` in it. Expect `no-heading` as the title above the text.
10. Open `/wiki` and click the link to the Releases page. Expect the page to open in the same tab.
11. Scroll until "The How we work page has the rest." is on screen, click "How we work" in it, then press the browser's Back button. Expect the Releases page at the same place.
12. Open `/wiki` and click the link to "After the release". Expect that heading at the top of the page.
13. Go back to `/wiki`. Expect the logo to show, and the link to the missing page to be plain text. Rest the pointer on it, and expect "Page not found".
14. Click the link to WK-0001. Expect the drawer over the page and `?ticket=WK-0001` in the address.
15. Click the description, type a word, and press the browser's Back button. Expect the question "Discard your changes?". Pick Keep editing, then press Cancel in the editor and confirm.
16. In the drawer, click the description's link to the Releases page. Expect the wiki page in the same tab, with the drawer closed.
17. Right-click Releases in the tree and pick Copy link. Paste it in a new tab, and expect the same page.
18. Edit `docs/wiki/work/releases.md` in an editor while its page is open and scrolled down. Expect the new text within 2 seconds, at the same place.
19. Create `docs/wiki/work/new-page.md` with the text `# A new page`. Expect it in the tree within 2 seconds.
20. Open that page and delete its file. Expect "This page was deleted".
21. Rename `docs/wiki/home.md` to `docs/wiki/start.md` and open `/wiki`. Expect the text of `docs/wiki/README.md`.
22. Rename `docs/wiki/README.md` to `docs/wiki/readme-old.md` and reload. Expect "No home page yet". Rename both files back.
23. Press Tab until a row of the tree has the focus ring. Press Home, Down, Right, Left, End and Home, and expect the focus on "How we work", `deep`, `no-heading`, `deep`, "Welcome" and "How we work". Press Enter, and expect that page with the focus on its heading.
24. Open the Releases page from the tree. Press F12, then Ctrl+Shift+M, and set the width to 390. Expect a Pages button and no rail, and no sideways scroll on the Releases page.
25. Press Pages and pick a page. Expect the sheet to close and the page to open.
26. Close the browser's tools, open `/wiki` and click "After the release" in the rail. Expect that heading at the top of the page.
27. Scroll to the top and click the same link again. Expect the heading at the top of the page again.
28. Open `/wiki` and click "The deploy steps, after a diagram". Expect the heading "Deploy steps" to stay at the top of the page once the diagram is drawn.

You cannot create, edit or delete a page on the board yet: that is DEV-0194.

### Cleanup

1. Stop the server with Ctrl+C, then remove the project:

   ```
   rm -r /tmp/wiki-demo
   ```
