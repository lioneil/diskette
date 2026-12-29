# Show the backlinks of a wiki page

**Goal:** a page shows what links to it, the delete question says so too, and the terminal and MCP give the same list.

**Architecture:** `Backlinks` in the domain reads the files on every call and resolves their links with `mdlink` and `wikilink`. The board shows the list in a collapsible section between the page's text and the footer page, and adds it to the delete question.

**Tech stack:** Go standard library; Vue 3 with the board's own components. No new dependency.

## Global constraints

- This work is built on the plans that add page editing, double-bracket links and rename. Read these files first and follow their real signatures: `internal/wikilink/wikilink.go`, `internal/domain/wikirename.go` (`linkFiles`), `useWikiWrites.js` (`remove`), `WikiPage.vue`, `useWikiPage.js` and `useWikiPageFocus.js`.
- No index table and no cache. Measured on 2026-12-29 on this repository: walking, reading and parsing 1671 Markdown files (15.5 MB) under the two link roots took 92 to 107 ms, and 58 to 66 ms on the 666 files of a fresh clone, warm in both cases.
- Backlinks are read only: no write check.
- The board's first load stays within 155 KB with about 4 KB left. The panel loads with the wiki page. Only the `PREFERENCES` key and `amend` in `useConfirmDialog.js` are in the first load.
- Tests: one Go test, and the MCP tool list. Existing tests stay green.

## Code grounding

### Go

- Create: `internal/domain/backlinks.go`: `Backlinks`.
  - **Reuse:** `linkFiles` in `wikirename.go`; `mdlink.Find`, `Split`, `IsRelative` and `Title`; `wikilink.Find` and `Resolve`; `s.WikiPage` for not found; `s.ix.List(index.Query{All: true})`; `store.CodeLess`. `mdlink.Sources` matches Markdown links only and says nothing about tickets, so it does not fit.
  - **Events and docs:** a doc comment.
  - **Tests:** `internal/domain/wiki_test.go`, core: the delete question rests on it.
- Modify: `internal/api/api.go`: `Backlink`.
- Modify: `internal/httpserver/server.go` (routes near line 100) and `api.go`: `wikiBacklinks`.
  - **Reuse:** `s.read`, as `wikiPage` (`api.go` line 86).
- Modify: `internal/cli/wiki.go`: `wikiBacklinksCmd` and the usage line.
  - **Reuse:** `wikiListCmd` for the table and `writeRows`; `a.fresh()`, since tickets come from the index.
- Modify: `internal/mcpserver/server.go` and `tools.go`: `wiki_backlinks`.
  - **Reuse:** `wikiGet` (`tools.go` line 304) with `pageInput`; the `read` annotation.
  - **Tests:** the tool names in `server_test.go`.

### Board

- Modify: `web/src/api/wiki.js`: `listBacklinks` with `json`.
- Create: `web/src/composables/useWikiBacklinks.js`: the list, its states, the open choice and the row that opened a ticket.
  - **Reuse:** `useLiveUpdates` (`lastPage`, `lastEvent`, `reloaded`) with `useDebounce`, as `wire` in `useWikiPages.js`; `useAnnounce`; `useMediaQuery('(max-width: 760px)')`, as `useWikiMainWindow.js`; `useFolderStorage` with `useMeta().meta.dir`, as `useWikiTree.js` keeps the collapsed folders.
  - **Composable state:** `opener` at module level; the `IntersectionObserver` and watchers released with `onScopeDispose`.
  - **Storage:** `PREFERENCES.wikiBacklinks = 'diskette.wiki.backlinks'`, a map from the project folder to `true` for open or `false` for closed. Anything else, or a storage error, is no choice.
- Create: `web/src/components/wiki/WikiBacklinks.vue`.
  - **Tier and composition:** container; `Block` (a `section`) > `Divider`, then `SectionLabel` with `tag="h2"` > an unstyled `Button` with the chevron; then `SkeletonLines`, `EmptyMessage`, a `Button` for Retry, or `List` > `ListItem` > `Button` with `to`.
  - **Reuse:** `TypeGlyph` for tickets, `IconFileText` for pages, `IconChevronDown` for the toggle. `Card`, which the ticket names, draws a border, so it is not used.
  - **Props:** `page`, the path, a string no factory holds.
  - **Classes:** `wiki-backlinks` as the prefix; a search of `web/src` finds nothing.
  - **Events and docs:** no events; JSDoc on the prop.
- Modify: `web/src/components/wiki/WikiPage.vue`: the section between `WikiPageArticle` and `WikiFooter` in `.wiki-page-column`.
- Modify: `web/src/composables/useWikiPageFocus.js` `focusTicketLink`: the panel's row when it opened the ticket.
- Modify: `web/src/composables/useConfirmDialog.js`: `amend(title, patch)`.
  - **Shared defaults:** `ask` is unchanged, so no caller changes.
- Modify: `web/src/composables/useWikiWrites.js` `remove`: the referrers in the question.
  - **Reuse:** `ConfirmDialogItems` through `ask`'s `items`, whose rows are `{ code, title }`.
- Modify: `web/src/preferences.js`: the key.
- Icons: none new.

### Documents

- Modify: `README.md`, `docs/wiki/guide/linking.md`, `docs/wiki/guide/ai-agents-and-mcp.md`, and `docs/wiki/guide/commands.md`, which `go run ./scripts/commandpage` writes.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-12, AC-14 to AC-24, AC-33, AC-34 | VP-1, VP-3 | Task 1, Task 2, `internal/domain/wiki_test.go` |
| US-2 | AC-25 to AC-28 | VP-4 | Task 3 |
| US-3 | AC-7, AC-29 to AC-32 | VP-2 | Task 1 |

## Phase 1: the list outside the board

### Task 1: The domain, API, command line and MCP

**Kind:** core: it decides what a deletion is said to break.

**Breaking cases:** a page `work/plan` and a page `guide/plan`, where `[[plan]]` in `work/a` must count for `work/plan` only (targets a match by name); a ticket that links in its description and two comments must appear once (targets a row per file).

**Files:**

- Create: `internal/domain/backlinks.go`
- Modify: `internal/api/api.go`, `internal/httpserver/server.go`, `internal/httpserver/api.go`, `internal/cli/wiki.go`, `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`, the documents
- Test: `internal/domain/wiki_test.go`, `internal/mcpserver/server_test.go`

**Interfaces:**

```go
type Backlink struct { // package api
	Kind       string `json:"kind"` // page or ticket
	Page       string `json:"page,omitempty"`
	Code       string `json:"code,omitempty"`
	TicketType string `json:"ticket_type,omitempty"`
	Title      string `json:"title"`
}

func (s *Service) Backlinks(page string) ([]api.Backlink, error)
```

- [ ] **Step 1: The domain.** Check `WikiPage(page)`. The target is `filepath.Join(cfg.WikiDir(), page+".md")`. Map each indexed ticket's folder to the ticket. For each of `linkFiles` except the page's own: a file that is neither a page nor below a ticket folder is skipped, as is a ticket already found. The file links when a relative target of `mdlink.Find`, split, unescaped and joined to the file's folder, is the target, or when a `wikilink.Find` link resolves to the page. A file that cannot be read is skipped, and so is one that is no regular file, checked with `os.Stat` before it is read as `planRename` does, because opening a pipe blocks. `linkFiles(renamed fs.FileInfo, out *api.WikiRename)` also reports what a rename could not read: split the listing from that reporting, so that `Backlinks` calls it without a rename's answer, and `RenamePage` behaves as before. `mdlink.Find` also returns reference definitions, whose `Open` is -1, and they count as links. A page's title is `mdlink.Title`, else the last part of its path. Sort pages by path, then tickets with `store.CodeLess`. The slice is never nil.
- [ ] **Step 2: The route.** `GET /api/v1/wiki/backlinks` reads `page` from the query through `s.read`.
- [ ] **Step 3: The command.** `wiki backlinks PAGE`, short "List the pages and tickets that link to a wiki page". Rows TYPE, REF, TITLE; "No pages or tickets link here" with `a.info`; `--json` prints the array. The usage line of `wiki` gains `backlinks`.
- [ ] **Step 4: The tool.** `wiki_backlinks`, "List the pages and tickets that link to a wiki page." The instructions gain "wiki_backlinks lists what links to a page."
- [ ] **Step 5: Documents.** `linking.md` gains "A page lists the pages and tickets that link to it under Backlinks." Add the tool to both MCP tables and the README row, then run:

  ```
  go run ./scripts/commandpage
  ```

- [ ] **Step 6: The test.** `TestBacklinksListsEachReferrerOnce`: both link forms, `%20`, the sidebar, a self-link, a link in code, a description, a comment and a document of one ticket, a sprint file, and the two pages of one name. Break the self-link check once, watch it fail, and restore it.

  ```
  go test ./...
  ```

- [ ] **Step 7: Commit:** `feat: list what links to a wiki page`

### Testing

- [ ] **Unit** · the test of Step 6.
- [ ] **Feature** · the MCP tool list; the existing suites stay green.
- [ ] **Verification** · Spec VP-1 and VP-2.

##### Manual *(covers VP-1, VP-2)*

In a scratch project with the key `ABC` and its own `XDG` folders, the board on port 7798.

1. Make the files of VP-1's preconditions.
2. Run `wiki backlinks` on the page. Expect pages in path order, then each ticket once.
3. Run it on a page nothing links to. Expect "No pages or tickets link here".
4. Run it on a missing page. Expect "Page not found".
5. Request the API with curl and call `wiki_backlinks` through `diskette mcp`. Expect the same list.

## Phase 2: the panel and the delete question

### Task 2: The panel

**Kind:** peripheral.

**Breaking cases:** a closed section far below a long page must request the list only when it comes near, and once (targets a load on every scroll); a ticket row opened and closed must get the focus back although the page's text links the same ticket (targets the first `data-ticket` match).

**Files:**

- Create: `web/src/composables/useWikiBacklinks.js`, `web/src/components/wiki/WikiBacklinks.vue`
- Modify: `web/src/api/wiki.js`, `web/src/components/wiki/WikiPage.vue`, `web/src/composables/useWikiPageFocus.js`, `web/src/preferences.js`

**Interfaces:**

- `listBacklinks(path: string): Promise<Backlink[]>`
- `useWikiBacklinks(path, section): { items, state: 'loading' | 'ready' | 'error', isOpen, toggle(), retry(), opened(el: HTMLElement, code: string), takeOpener(code: string): HTMLElement | null }`

- [ ] **Step 1: The data.** `isOpen` is the stored choice, else `!isPhone`. Request the list the first time the section is open or an `IntersectionObserver` with `rootMargin: '200px'` reports it, which is after the page is on screen; then stop observing. Drop an answer a newer turn overtook, as `useWikiFile` does. After the first request, reload on the three live counters through `useDebounce(load, 300)`. A failed reload keeps the list. Announce `Backlinks, N` only when N changes for the same path.
- [ ] **Step 2: The place.** `WikiPage` puts `WikiBacklinks`, keyed by the path, inside `.wiki-page-column` after `WikiPageArticle` and before `WikiFooter`. It renders only for `view === 'page'`, no edit, and a path other than `sidebar` and `footer`. It reserves no height above itself and changes nothing about the column's width or the outline.
- [ ] **Step 3: The component.** `section` with `aria-label="Backlinks"`; a `Divider`, then the heading button with `IconChevronDown`, turned while closed, reading `Backlinks, N`, or `Backlinks` until loaded, with `aria-expanded`. Its button inherits the label's font, case and spacing. No transition. Rows: a page links to `routeFor(path)` and shows `IconFileText` and the title, with the path below when another page row has that title, and "Sidebar" or "Footer" for those two pages; a ticket links to `{ path: route.path, hash: route.hash, query: { ticket: code } }` and shows `TypeGlyph`, the code and the title. Accessible names as in the spec. Texts "No pages or tickets link here", "Backlinks are unavailable" and "Retry".
- [ ] **Step 4: Focus.** A ticket row calls `opened` on click. `focusTicketLink` takes `takeOpener(code)` first. A new path clears it.
- [ ] **Step 5: Check in Chrome** at 1440, 761, 760 and 390 px, in Light, Dark, Retro Light and Retro Dark: hover, focus, open and closed; the text's width and scroll position unchanged when the list arrives, on a long page, at a heading address and at a restored scroll position; no request until a closed section is near; a long title and path; the drawer opened from a row and from the text; Tab order; the outline still lists the page's headings only; no sideways scroll.
- [ ] **Step 6: Run the checks.** The build must print an initial size within 155 KB.

  ```
  npm --prefix web run lint
  ```

  ```
  npm --prefix web test
  ```

  ```
  npm --prefix web run build
  ```

- [ ] **Step 7: Commit:** `feat(web): show what links to a wiki page`

### Task 3: The delete question

**Kind:** peripheral.

**Breaking cases:** Delete pressed before the list arrives must delete, and the late list must change no later dialog of another page (targets an unguarded update).

**Files:**

- Modify: `web/src/composables/useConfirmDialog.js`, `web/src/composables/useWikiWrites.js`

**Interfaces:** `amend(title: string, patch: { message?: string, items?: object[] }): void` changes the open question only when its title is `title`.

- [ ] **Step 1: `amend`.**
- [ ] **Step 2: `remove`.** Call `ask`, then `listBacklinks(path)` without awaiting it. With a list that is not empty, amend the message to the count sentence followed by today's two sentences, and `items` to the first five as `{ code: page or code, title }`, plus `{ code: '', title: 'and N more' }` for the rest. A failure changes nothing.
- [ ] **Step 3: Check in Chrome** at 1440 px and 390 px: one referrer, eight, long paths; the focus stays on Cancel when the list arrives.
- [ ] **Step 4: Run the checks** of Task 2.
- [ ] **Step 5: Commit:** `feat(web): say what links to a page before deleting it`

### Testing

- [ ] **Unit** · N/A: no tricky logic. Existing tests stay green.
- [ ] **Feature** · N/A: no browser test suite; the Manual covers the board.
- [ ] **Verification** · Spec VP-3 and VP-4.

##### Manual *(covers VP-3, VP-4)*

The scratch project of Phase 1, in headless Chrome.

1. Open the linked page at 1440 px. Expect the text as wide as before, then a divider and the open section with the count and every referrer, above the footer page. At 390 px in a fresh browser expect it closed.
2. Add and remove a link from a terminal, in a page and in a ticket comment. Expect the panel and its count to follow.
3. Stop the server, open another page, and start it again. Expect "Backlinks are unavailable" and Retry to load the list.
4. Open the sidebar, a missing address and the editor. Expect no panel.
5. Delete a page with eight referrers, and one with none. Expect the list with "and 3 more", and today's question.
6. Stop the server and the browser, and run `diskette forget` on the project.

## User Testing Guide

*Needs you: nothing.*

### Setup

1. The agent leaves a demo board at http://127.0.0.1:7798 on the Git project `/tmp/diskette-demo`, with the build of this work installed as `diskette`. The demo is shared by all the wiki tickets of this sprint and has the key `ABC`. For this guide it holds `coding/components.md`, linked from `work/onboarding.md` by path, `work/plan.md` and `guide/plan.md` by name (both titled "Plan"), `home.md`, the sidebar, the description of `ABC-0001` and a comment on `ABC-0002`, and `work/lonely.md`, which nothing links to.

### Walkthrough *(covers VP-2, VP-3, VP-4)*

1. In a window wider than 760 px, open http://127.0.0.1:7798/wiki/coding/components and scroll to the end of the text. Expect "Backlinks, 7" under a divider, above the footer, open, with pages before tickets and a path under each "Plan".
2. Press Tab to the `ABC-0001` row and press Enter. Expect the drawer. Press Escape and expect the focus on the row.
3. Press the heading "Backlinks, 7". Expect the list to close. Reload and expect it closed. Press it again.
4. In a terminal, in `/tmp/diskette-demo`, run:

   ```
   printf '\nSee [[Components]].\n' >> docs/wiki/work/lonely.md
   ```

   Expect "Backlinks, 8".
5. Run:

   ```
   diskette wiki backlinks coding/components
   ```

   Expect the same eight rows.
6. Narrow the window to 390 px. Expect the same section in the same place, still open as you left it in step 3.
7. Open `work/lonely`. Expect the section as you left it, and "No pages or tickets link here" when open.
8. Widen the window, right-click Components in the tree and choose Delete. Expect "8 pages and tickets still link to this page.", five rows and "and 3 more".
9. Press Delete. Expect the wiki home and the toast "Deleted coding/components".

### Cleanup

1. The demo stays until all the wiki tickets are reviewed. The agent then stops its board and runs `diskette forget` on it.
