# Show a wiki page's history and diffs

**Goal:** a wiki page's commits and diffs can be read on the board, in the terminal and over MCP.

**Architecture:** `internal/store` runs `git` and parses its output, and `internal/domain` decides what one page may show. The API, the command line and MCP call the domain, and run it without the server's lock. The board adds a History tab whose tab and commit are query values, loaded when first opened.

**Tech stack:** Go standard library and the local `git` program (probed with 2.43.0; `--diff-merges` needs 2.31); Vue 3 as pinned. No new dependency.

## Global constraints

- This work is built after the plans that create, rename, link, list backlinks of and search wiki pages. Before Task 3, read again: `WikiPage.vue`, `useWikiEdit.js`, `useWikiEditing.js`, `useWikiPage.js`, `useWikiPageFocus.js`, `useWikiPageActions.js`, `useWikiPageMenu.js`, `useWikiShortcuts.js`, `useEditGuard.js`, `useWikiPagesSheetState.js`, and whatever renders the backlinks panel and the "This page was moved" message. Before Task 2, read `internal/cli/wiki.go`, `internal/mcpserver` and `internal/httpserver/server.go`.
- No answer holds an email address. No client value reaches `git` except as the file's path after `--`.
- `git` never runs while `Server.mu` or the MCP lock is held.
- The board's first load stays within 155 KB (`web/scripts/compress.mjs`). Everything new is in the wiki route's chunk or in the `WikiHistory` chunk, which loads when the tab is first opened.
- A viewer without write access gets the same History as a writer.
- Tests: the Go cases of Task 1, one board test in Task 3, and the MCP tool list. Existing tests stay green.
- Test data uses the key `ABC` and made-up names.

## Code grounding

### Go

- Create: `internal/store/githistory.go`: runs `git` for a file's past and parses the log and the diff.
  - **Reuse:** `GitDates` in `internal/store/git.go` has the `--follow` call, and `run` in `internal/gitseq/gitseq.go` the context, `WaitDelay` and stderr handling. Neither cleans the environment or caps output, and `gitseq` imports `store`, so it cannot be called from here.
  - **Events and docs:** a doc comment on every exported name.
  - **Layers:** `GitDates` is unchanged.
- Create: `internal/domain/wikihistory.go`: `WikiSource`, its `History` and `Diff`.
  - **Reuse:** `s.wikiRoot`, `s.wikiFile`, `s.pagePaths`, `dotted`, `refusedPage` in `internal/domain/wiki.go`; `fail.New`.
  - **Tests:** `internal/domain/wikihistory_test.go`: a wrong read shows another file's text.
- Modify: `internal/api/api.go`: `WikiHistory`, `WikiCommit`, `WikiDiff`, `WikiDiffLine`, beside `WikiContent`.
- Modify: `internal/httpserver/server.go`: two routes beside the `/api/v1/wiki/pages` ones; `internal/httpserver/api.go`: `wikiHistory`, `wikiDiff`.
  - **Reuse:** `writeJSON` and `writeError`. `s.read` is not used, since it holds the lock while it runs.
- Modify: `internal/cli/wiki.go`: `wikiHistoryCmd`, `wikiDiffCmd`, the usage line and `Short` of `wikiCmd`.
  - **Reuse:** `writeRows`, `paintFor`, `a.info`, `a.printJSON`, `completePage` in `complete.go`, `wikiListCmd` for the table.
- Modify: `internal/mcpserver/server.go` and `tools.go`: `wiki_history`.
  - **Reuse:** `toolError`, and the lock and refresh of `handlers.call`, which the new handler takes apart so `git` runs unlocked.
  - **Tests:** the tool names in `server_test.go` gain `wiki_history`.

### Board

- Create: `web/src/components/containers/TabList.vue`: one row of tabs.
  - **Props:** `makeItemsProps({ itemTitle: 'label', itemValue: 'name' })`; own `selected` (String, required) and `idPrefix` and `panelPrefix` (String, required).
  - **Reuse:** the markup, style and `onKeydown` of `TicketActivityTabs.vue` and `useTicketActivity.js`. `MarkdownEditorTabs.vue` belongs to the editor and has another look.
  - **Tier and composition:** container; `Flex` with `gap="large"` and `Button` unstyled.
  - **Classes:** `tab-list-tab`, `tab-list-count`; a search of `web/src` for `tab-list` finds nothing.
  - **Events and docs:** `choose(name)`; JSDoc on every prop.
- Modify: `web/src/components/ticket/TicketActivityTabs.vue` and `web/src/composables/useTicketActivity.js`: the component renders `TabList`, and the composable drops `onKeydown` and `TABS`.
  - **Shared defaults:** `useTicketActivity` is also used by `TicketActivity.vue`, `TicketActivityToggle.vue` and `useOutline.js`, which use `tab` and `choose` only. The ids `activity-<name>` and `drawer-section-<name>` stay.
- Create: `web/src/composables/useWikiView.js`: the tab and the commit in the address.
  - **Reuse:** `usePageUrl.js` for a query value kept in the address; `ticketOf` in `useTicketOf.js` for reading one.
- Create: `web/src/composables/useWikiHistory.js`: a page's commits and their reloads. Create: `web/src/composables/useWikiDiff.js`: one diff.
  - **Reuse:** `useWikiFile.js` for the turn counter that drops a late answer and for `lastPage` and `reloaded`; `useDebounce`, `useAnnounce`.
  - **Composable state:** per instance; the `focus` listener is removed with `onScopeDispose`.
- Create: `web/src/components/wiki/WikiHistory.vue`: the list, the states and the two panes.
  - **Reuse:** `List`, `ListItem`, `Button`, `Avatar`, `RelativeTime`, `SkeletonLines`, `EmptyState`, `Banner`, `Flex`, `Block`; `useMediaQuery('(max-width: 760px)')`. `useListNavigation` moves a highlight from a search field and keeps no focus on rows, so the rows have their own roving `tabindex`.
  - **Tier and composition:** container.
  - **Classes:** `wiki-history-*`; none exists.
- Create: `web/src/components/wiki/WikiDiff.vue`: the chosen commit's heading and table.
  - **Reuse:** `PlainTable` with `hideCaption`, `TableHead` with `visuallyHidden`, `TableBody`, `TableRow`, `TableCell`, `VisuallyHidden`, `CopyButton`, `useClipboard().copy`, `Avatar`, `RelativeTime`.
  - **Classes:** `wiki-diff-*`; none exists.
- Create: `web/src/components/icons/IconHistory.vue`: Lucide `history`, in the format of `docs/wiki/coding/vue/icons.md`. `web/src/components/icons` has no such icon.
- Modify: `web/src/api/wiki.js`: `getHistory(page, limit, before)`, `getDiff(page, sha)`.
  - **Reuse:** `json` in `api/client.js`, as `getPage`; `URLSearchParams` for the values.
- Modify: `web/src/components/wiki/WikiPage.vue`: the tabs, the History pane, and the outline hidden with it.
  - **Reuse:** `defineAsyncComponent` for `WikiHistory`.
- Modify: `web/src/composables/useWikiPage.js`: also returns the followed path.
- Modify: `web/src/composables/useWikiPageFocus.js`: `toHeading` takes the History heading while History is shown.
- Modify: `web/src/composables/useWikiShortcuts.js`: `edit` returns false on History.
- Modify: `web/src/composables/useEditGuard.js`: a change of `view` on the wiki page's own edit asks first.
  - **Shared defaults:** only callers that pass `isUnderDrawer` true are affected, which is `useWikiEdit.js`.
- Modify: `web/src/composables/useWikiEdit.js`: leaves History before it opens the editor, and closes the edit when `view` changes.
- Modify: `web/src/composables/useWikiPageActions.js` and `useWikiPageMenu.js`: the History item and its action.
- Storage: none.

### Documents

- Modify: `docs/wiki/guide/ticket-files.md` (the "Wiki folder" section), `docs/wiki/guide/ai-agents-and-mcp.md` (its two tool tables), `README.md` (the wiki feature line, the `wiki` row of the command table, and the history half of "A history and a search for wiki pages." under Planned, or what the search work left of it), and `docs/wiki/guide/commands.md` through `go run ./scripts/commandpage`.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-5 to AC-9, AC-29 to AC-35, AC-42 | VP-1, VP-3, VP-4, VP-6 | Task 1, Task 3, `wikihistory_test.go`, `useEditGuard.test.js` |
| US-2 | AC-3, AC-4, AC-12, AC-14, AC-15, AC-17 to AC-20 | VP-3, VP-4 | Task 1, Task 3 |
| US-3 | AC-11, AC-16, AC-33 | VP-4, VP-6 | Task 1, `wikihistory_test.go` |
| US-4 | AC-10 | VP-4 | Task 1, `wikihistory_test.go` |
| US-5 | AC-13, AC-21 to AC-28 | VP-5 | Task 3, Task 4 |
| US-6 | AC-36 to AC-41, AC-43 | VP-1, VP-2 | Task 1, Task 2 |

## Phase 1: history outside the board

A script or an agent can list and read a page's commits.

### Task 1: Read the past of a page

**Kind:** core: it decides which file's text a viewer is shown.

**Breaking cases:** a page moved into the wiki from `notes/private.md` must not show that file's text (targets `--follow` leaving the wiki); a page with `before` set to a commit older than its rename must go on (targets a log started at that commit).

**Files:**

- Create: `internal/store/githistory.go`, `internal/domain/wikihistory.go`
- Modify: `internal/api/api.go`
- Test: `internal/domain/wikihistory_test.go`

**Interfaces:**

```go
// store
var ErrNoGit error                 // no git program, or dir is in no repository
type GitCommit struct {
	SHA, Short, Author, Date, Subject string
	Parents                           []string
	Status                            string // as --name-status prints it: M, A, D, R100, C75, MM
	Old, Path                         string // relative to the top of the repository; Old only for a rename or a copy
}
type GitLine struct{ Kind, Text string; Old, New int }
func GitTop(ctx context.Context, dir string) (string, error)
func GitLog(ctx context.Context, top, path string, each func(GitCommit) bool) error
func GitChanged(ctx context.Context, top, path string) (changed, untracked bool, err error)
func GitDiff(ctx context.Context, top, from, to string, paths ...string) (lines []GitLine, binary, truncated bool, err error)
func GitShallow(ctx context.Context, top string) (map[string]bool, error)

// domain
type WikiSource struct{ Page string /* and the wiki's root and the file */ }
func (s *Service) WikiSource(page string) (WikiSource, error)
func (w WikiSource) History(ctx context.Context, limit int, before string) (api.WikiHistory, error)
func (w WikiSource) Diff(ctx context.Context, sha string) (api.WikiDiff, error)

// api
type WikiCommit struct{ SHA, Short, Author, Date, Subject, RenamedFrom string }                 // renamed_from,omitempty
type WikiHistory struct{ Page string; Git, Uncommitted bool; Commits []WikiCommit; More, Shallow bool; Diff *WikiDiff } // diff,omitempty
type WikiDiff struct{ Page, SHA string; Commit *WikiCommit; Binary, Truncated bool; Lines []WikiDiffLine } // commit,omitempty
type WikiDiffLine struct{ Kind string; Old, New int; Text string }                              // old,omitempty and new,omitempty
```

`Commits` and `Lines` are never nil.

- [ ] **Step 1: Write the failing tests** in temporary repositories, with `GIT_CONFIG_GLOBAL` set to an empty file:

  - a page renamed inside the wiki lists the older commits, the rename row has `RenamedFrom`, its diff has only the changed lines, and `before` set to a row older than the rename returns the rows after it;
  - a page moved in from outside `docs/wiki`, and a page copied from a file outside it, end at that commit, and no diff holds a line that only the outside version had;
  - `Diff` with `--output=x`, `HEAD` and `abc` is a validation error, and the hash of a commit that did not change the page is not found;
  - a missing page under a symlinked folder of the wiki is refused;
  - with `diff.external`, a textconv driver, `core.pager` and `core.fsmonitor` naming a script that writes a marker, and `GIT_EXTERNAL_DIFF` and `GIT_DIR` set, `History` and `Diff` give the same result and no marker exists;
  - a change that is staged only sets `Uncommitted` and is in the `uncommitted` diff.

  ```
  go test ./internal/domain/
  ```

- [ ] **Step 2: The runner** in `githistory.go`. One function starts `git` with these arguments before every subcommand:

  ```
  git --no-pager --no-optional-locks --literal-pathspecs
      -c core.quotePath=false
      -c core.fsmonitor=false
      -c diff.suppressBlankEmpty=false
  ```

  The environment is `os.Environ()` without any `GIT_` name except `GIT_CONFIG_GLOBAL`, `GIT_CONFIG_SYSTEM`, `GIT_CONFIG_NOSYSTEM` and `GIT_CEILING_DIRECTORIES`, plus `LC_ALL=C`, `GIT_TERMINAL_PROMPT=0`, `GIT_NO_LAZY_FETCH=1` and `GIT_ALLOW_PROTOCOL=` (empty). It uses `exec.CommandContext` with `WaitDelay` of 200 ms, and takes one of 4 slots of a package channel, giving up when the context ends. Standard output is read through a pipe so a caller can stop early and kill the process. A failure is `fail.Internal` with "git: " and the first line of stderr without `fatal: `. An ended context is "git did not answer within 10 seconds". `exec.LookPath` failing, and stderr holding `not a git repository`, are `ErrNoGit`.

- [ ] **Step 3: The log.** After `rev-parse --verify --quiet HEAD` (exit 1 means no commit yet, and no entries):

  ```
  log --follow -M --diff-merges=c --name-status -z
      --no-color --no-decorate --no-show-signature --no-ext-diff --no-textconv
      --encoding=UTF-8
      --format=%x01%H%x00%h%x00%P%x00%aN%x00%aI%x00%s%x00
      --end-of-options -- <path>
  ```

  Parse NUL-ended fields by position: the marked hash and five more, then, until the next token that starts with `\x01`, a status (skip empty tokens, strip a leading newline) and its path, or two paths when the status is `R` or `C` followed by a digit. An entry with no status is a merge that changed nothing of its own and is dropped. Replace control characters in the author and the subject with spaces. Stop at 8 MiB with the error "History is too long to read".

- [ ] **Step 4: The diff.** With `from` and `to` set, `diff-tree -r -p --no-commit-id`; with `from` empty, the same with `--root <to>`; with `to` empty, `diff` against `from`, which is `HEAD`. All take:

  ```
  --no-color --no-ext-diff --no-textconv --unified=3 --inter-hunk-context=0 --diff-algorithm=myers -M
  --end-of-options <revisions> -- <paths>
  ```

  Parse only from the first `@@` of each `diff --git` part. A line `Binary files ` before it sets `binary`. Skip lines that start with `\`, and drop a trailing `\r`. Count old and new numbers from each hunk header. Stop at 2,000 lines or 512 KiB and set `truncated`. `GitChanged` runs `status --porcelain -z --untracked-files=all -- <path>` for `??`, else `diff --quiet --no-ext-diff --no-textconv --end-of-options HEAD -- <path>`, where exit 1 means changed. `GitShallow` reads the file `rev-parse --git-path shallow` names, and is empty without it.

- [ ] **Step 5: The page.** `WikiSource` refuses what `wikiFile` refuses. For an existing file it also requires the page to be in `pagePaths`, as `WikiPage` does, and takes the resolved file. For a missing file it takes `<root>/<page>.md` and refuses it when any existing folder between the root and the file is a symlink or no folder.

  Each call makes one 10 second context. `git` runs at the `GitTop` of the file's nearest existing folder, with the file's path relative to that top.

  Walk the log, turning each entry into a row. An entry whose `Path` is not inside the wiki (relative to the wiki root: local, not dotted, ending `.md`) is left out and ends the walk. An entry that is a copy, or a rename whose `Old` is not inside the wiki, is kept and ends the walk, with no `RenamedFrom`. Otherwise `RenamedFrom` is `Old` as a page path.

- [ ] **Step 6: History.** `limit` outside 1 to 500 is refused. With `before`, skip rows until the one it names; none is "No commit <value> in this page's history". Take `limit` rows and set `More` when one follows. `Uncommitted` is true when the walk has a row and `GitChanged` says changed or untracked. `Shallow` is true when `More` is false and the last row is in `GitShallow`. `ErrNoGit` gives `Git` false. No file and no row is "Page not found: <page>".

- [ ] **Step 7: Diff.** `sha` is `uncommitted` or matches `^[0-9a-fA-F]{4,64}$`, else "Not a commit hash: <value>". For a hash, walk until a row's SHA starts with it, lowercased; the newest wins. Then `GitDiff(first parent, SHA, Old, Path)`, leaving `Old` out unless the row is a rename, and with an empty `from` for a commit with no parent. For `uncommitted`, a page with no row is "No history yet, this page has not been committed"; an untracked file is read and returned as added lines under the same caps, with a NUL byte meaning binary; anything else is `GitDiff("HEAD", "", path)`.
- [ ] **Step 8: Run the tests.** Then break the outside-the-wiki stop once, watch its test fail, restore it, and do the same for the hash check.

  ```
  go test ./internal/store/ ./internal/domain/
  ```

- [ ] **Step 9: Commit:** `feat: read a wiki page's history and diffs from git`

### Task 2: API, command line, MCP and documents

**Kind:** peripheral: each calls Task 1.

**Breaking cases:** a `git` that takes long must not hold up `GET /api/v1/tickets` (targets a lock kept during the call); `diskette wiki diff PAGE uncommitted --json` on a page with no change must give `"lines":[]` (targets a null list).

**Files:**

- Modify: `internal/httpserver/server.go`, `internal/httpserver/api.go`, `internal/cli/wiki.go`, `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`, the documents listed above
- Test: `internal/mcpserver/server_test.go`

**Interfaces:** consumes `WikiSource`, `History` and `Diff`; produces `GET /api/v1/wiki/history`, `GET /api/v1/wiki/diff`, `diskette wiki history PAGE [--limit N]`, `diskette wiki diff PAGE SHA` and `wiki_history`.

- [ ] **Step 1: The routes.** Each takes `s.mu`, calls `WikiSource(q.Get("page"))`, releases it, then calls the source with `r.Context()`. A `limit` that is left out is 50, and one that is not a number is refused with the message of the range. `diff` answers with `ErrNoGit` as a validation error "History needs git".
- [ ] **Step 2: The commands.** `history`: Short "List the commits that changed a wiki page", Long "Lists the commits of the current branch that changed the page, newest first, following renames within docs/wiki, with a first row for changes not yet committed. It needs git.", flag `--limit` (default 50) "the most commits to list, 1 to 500". `diff`: Short "Show what a commit changed in a wiki page", Long "SHA is a commit hash that diskette wiki history PAGE prints, or uncommitted for the changes not yet committed. It needs git." Output and messages are in the spec's Design. A date prints as `2006-01-02 15:04` in local time. Added lines are `green`, removed `red`, hunk headers `cyan`. `diff` without `git` fails with "History needs git" and the hint "install git, or open this folder in a git repository". The usage line of `wiki` gains `history|diff`.
- [ ] **Step 3: The tool.** Name `wiki_history`, description "List the commits that changed a wiki page, newest first. Send sha to also get that commit's diff, or uncommitted for the changes not yet committed.", read only. Inputs: `page` (as `pageInput`), `limit` "the most commits, 1 to 500, 50 when left out", `before` "the hash of the last commit already listed", `sha` "a commit hash, or uncommitted". The handler locks, refreshes, takes the source, unlocks, then runs `History`, and `Diff` when `sha` is set.
- [ ] **Step 4: The documents.** The "Wiki folder" section gains: "The History tab of a page lists the commits that changed it and shows each diff. It reads the local Git repository, so it needs `git` and a committed page. A rename within `docs/wiki/` is followed. The history starts where the file came into the wiki." with the two commands in their own blocks. Add `wiki_history` to the MCP guide's read table with its inputs. The README's wiki line gains "Each page has a history with diffs from git." and the command row says the command also shows history. Then:

  ```
  go run ./scripts/commandpage
  ```

- [ ] **Step 5: Run the tests.**

  ```
  go test ./...
  ```

- [ ] **Step 6: Commit:** `feat: show wiki history from the command line, the API and MCP`

### Testing

- [ ] **Unit** · `internal/domain/wikihistory_test.go`.
- [ ] **Feature** · the MCP tool list; the existing suites stay green.
- [ ] **Verification** · Spec VP-1 and VP-2.

##### Manual *(covers VP-1, VP-2)*

A scratch Git project with the key `ABC`, its own `XDG` folders, and the board on port 7798.

1. Commit a page, commit an edit, rename it with `git mv`, commit, then edit it without committing.
2. Run `wiki history` on the new path. Expect `uncommitted`, then three commits, the newest but one marked renamed from the old path.
3. Run `wiki diff` with `uncommitted` and with the rename's hash. Expect the lines `git diff HEAD` and `git show -M` give.
4. Send the same requests to `/api/v1/wiki/history` and `/api/v1/wiki/diff` with curl, and to `wiki_history` through `diskette mcp`. Expect the same data and no email address.
5. Request `diff` with `sha=HEAD`, `sha=--output=x`, `sha=0000000` and `page=../config`. Expect 422, 422, 404 and 422.
6. Set `diff.external` to a script that writes a marker, repeat step 3, and expect no marker. Expect `git status` as before.
7. Run `wiki history` on a page in a project with no repository. Expect the "History needs git" line.

## Phase 2: history on the board

### Task 3: The tabs, the address and the list

**Kind:** peripheral, except the question before a changed edit is dropped, which could lose text.

**Breaking cases:** History chosen from the tree while the same page is being edited must ask (targets a guard that only compares the path); Back from a shared link with `commit=` must not leave the wiki (targets a Back button that always calls `router.back()`).

**Files:**

- Create: `web/src/components/containers/TabList.vue`, `web/src/components/wiki/WikiHistory.vue`, `web/src/composables/useWikiView.js`, `web/src/composables/useWikiHistory.js`, `web/src/components/icons/IconHistory.vue`
- Modify: `web/src/components/ticket/TicketActivityTabs.vue`, `web/src/composables/useTicketActivity.js`, `web/src/api/wiki.js`, `web/src/components/wiki/WikiPage.vue`, `web/src/composables/useWikiPage.js`, `useWikiPageFocus.js`, `useWikiShortcuts.js`, `useEditGuard.js`, `useWikiEdit.js`, `useWikiPageActions.js`, `useWikiPageMenu.js`
- Test: `web/tests/useEditGuard.test.js`

**Interfaces:**

- `TabList` with `items: { name, label, count? }[]`, `selected`, `idPrefix`, `panelPrefix`; emits `choose(name)`. A tab's id is `<idPrefix>-<name>` and it controls `<panelPrefix>-<name>`.
- `useWikiView(): { isHistory, commit, show(view), choose(sha), leaveDiff() }`
- `useWikiHistory(path): { history, state: 'loading' | 'ready' | 'error', error, loadMore(), refresh() }`

- [ ] **Step 1: The guard test,** with a real router on memory history: an edit guard with `isUnderDrawer` and a changed text, a push of the same path with `view=history`, and an unanswered confirm. Expect the route unchanged. Then implement: `onBeforeRouteUpdate` also asks when `isUnderDrawer`, both ends are wiki routes and `to.query.view !== from.query.view`.

  ```
  npm --prefix web test
  ```

- [ ] **Step 2: `TabList`,** moved from `TicketActivityTabs`: one tab has `tabindex` 0, Left and Right wrap, Home and End go to the ends, and a move emits `choose` and focuses the tab. A count is drawn when the item has one. `TicketActivityTabs` keeps `data-component`, `aria-label="Comments and history"` and passes `idPrefix="activity"`, `panelPrefix="drawer-section"`. Check the drawer's tabs by keyboard before going on.
- [ ] **Step 3: The address.** `view=history` and `commit`. `show` and `choose` push, keeping `ticket` and the other keys; `show('page')` drops `view` and `commit`. `leaveDiff` calls `router.back()` when `window.history.state.back` is this address without `commit`, else replaces it without `commit`. `commit` without `view=history` is ignored.
- [ ] **Step 4: The page.** `WikiPage` draws `TabList` above the scroller, in line with the text column, with `aria-label="Page and history"`, `idPrefix="wiki-tab"`, `panelPrefix="wiki-panel"` and the items Page and History. It shows while a page is on screen and not edited, and while History is shown. On History the scroller is hidden with `v-show` and `WikiHistory` takes its place; `OutlineRail`, the backlinks and the footer are not drawn. Returning sets the scroller to the top. The outline's `top` gains the tab row's height.
- [ ] **Step 5: The data.** `useWikiHistory` loads 50, `loadMore` sends the last row's hash as `before`, and `refresh` asks for as many rows as are held (50 to 500). It refreshes on the page's events, on `reloaded`, on window focus and on Refresh, through `useDebounce`, and drops late answers as `useWikiFile` does. A `before` that is now unknown loads from the start.
- [ ] **Step 6: The list.** An `h1.wiki-history-title` with the page's title, a Refresh button, a `List` whose rows are unstyled buttons with the spec's three lines, `aria-label` and `aria-current`, and Load more. The uncommitted row is first, with the hash `uncommitted`. One row has `tabindex` 0; Up, Down, Home and End move the focus; Enter, Space and a click call `choose`. The states, with the spec's copy:

  | State | Drawn |
  |---|---|
  | loading | `SkeletonLines`, and `announce('Loading history')` |
  | error | `EmptyState` "Cannot load the history." with the message and Retry |
  | `git` false | `EmptyState` "History needs git", "Install git, or open this folder in a git repository." |
  | no rows | `EmptyState` "No history yet, this page has not been committed" |
  | deleted | `Banner` `color="warning"` `inset` `role="status"`, "This page was deleted", "Its history is shown up to the last commit." |
  | `shallow` | "Older commits are not in this clone." under the list |

  A page removed while History is shown keeps the History pane: `WikiPage` passes the followed path of `useWikiPage`, and the last title, while the view is `deleted`.

- [ ] **Step 7: Edit, focus and keys.** `useWikiEdit.open` first replaces the address without `view` and `commit` when History is shown, and its route watch closes the edit when `view` changes too. `E` does nothing on History. `toHeading` takes `.wiki-history-title` on History.
- [ ] **Step 8: The menus.** `{ key: 'history', label: 'History', icon: IconHistory }` after Copy file path in both lists. It pushes the page's address with `view=history`, closes the Pages sheet, and focuses the History tab when the page was already open.
- [ ] **Step 9: Commit:** `feat(web): list a wiki page's commits on a History tab`

### Task 4: The diff

**Kind:** peripheral: it draws what Task 1 returns.

**Breaking cases:** a 400 character line at 390 px must scroll inside the table (targets a page that scrolls sideways); choosing two commits quickly must show the second (targets a late answer).

**Files:**

- Create: `web/src/components/wiki/WikiDiff.vue`, `web/src/composables/useWikiDiff.js`
- Modify: `web/src/components/wiki/WikiHistory.vue`

**Interfaces:** `useWikiDiff(path, sha): { diff, state, error, retry() }`, with no request while `sha` is empty. `WikiDiff` takes `path` and `sha`.

- [ ] **Step 1: The data.** As `useWikiFile`, with a turn counter. `uncommitted` loads again when the page's file changes. When a refresh no longer lists `uncommitted`, the choice falls to the first row.
- [ ] **Step 2: The layout.** Wider than 760 px: a grid of `320px` and the rest, each pane with `overflow-y: auto`; the chosen hash is the address's `commit`, else the first row. Narrower: the list without `commit`, else the diff alone under a Back button (`IconArrowLeft`, "Back"). The diff mounts for a `commit` that is beyond the loaded rows too, from the answer's own `commit`.
- [ ] **Step 3: The heading.** An `h2` with `tabindex="-1"`: the subject, or "Uncommitted changes". Then the avatar, author, `RelativeTime`, the short hash and a `CopyButton` named "Copy commit hash" that copies the full one with the toast "Hash copied", and "Renamed from <path>".
- [ ] **Step 4: The table.** `PlainTable` with the caption of the spec, a hidden head "Old line", "New line", "Change", "Text", one row per line. A hunk row is one cell with `colspan="4"` on `--surface-2`. The change cell has the sign with `aria-hidden` and "Added" or "Removed" in `VisuallyHidden`. Added rows fill with `color-mix(in srgb, var(--success) 14%, transparent)`, removed rows with `--error` the same way, text in `--text`, numbers in `--text-dim`, `white-space: pre` in the mono face the board's code uses. The table is in a block with `overflow-x: auto`, `tabindex="0"` and `aria-label="Diff lines"`.
- [ ] **Step 5: States and focus.** Loading: `SkeletonLines` and `announce('Loading diff')`. Error: "Cannot load the diff.", the message, Retry. "No text changed", the binary sentence and the truncated sentence as in the spec. Activating a row moves the focus to the `h2` once it is drawn. Escape inside the diff stops the event, and on a wide window focuses the row, and on a narrow one calls `leaveDiff` and focuses the row. The default choice moves no focus.
- [ ] **Step 6: Check in Chrome** at 1440 px and 390 px, in Light, Dark, Retro Light and Retro Dark: tabs and rows on hover and focus; contrast of text and numbers on both tints and of the chosen row; no sideways page scroll with a long line and a long subject; Enter, Escape, Back and the browser's Back; History from a tree row and from the Pages sheet, with a ticket drawer open and closed; History over a changed edit; the drawer's Comments and History tabs as before.
- [ ] **Step 7: Run the checks.** The build prints an initial size within 155 KB, unchanged apart from a few bytes.

  ```
  npm --prefix web run lint
  ```

  ```
  npm --prefix web test
  ```

  ```
  npm --prefix web run build
  ```

- [ ] **Step 8: Commit:** `feat(web): show the diff of a wiki commit`

### Testing

- [ ] **Unit** · `web/tests/useEditGuard.test.js`.
- [ ] **Feature** · N/A: no browser test suite; the Manual covers the board.
- [ ] **Verification** · Spec VP-3 to VP-6.

##### Manual *(covers VP-3, VP-4, VP-5, VP-6)*

The scratch project of Phase 1, on port 7798, in headless Chrome.

1. Open the page, choose History, choose the second commit, reload, open the address in a new tab, and press Back. Expect the same tab and commit after the reload and in the new tab, and the list's first choice after Back.
2. Give a page 53 commits. Expect 50 rows, Load more, then 53 and no button.
3. Edit the page without saving, choose History in the tree row's menu, and expect the question. Keep editing and expect the text.
4. Move through tabs, rows and diff with the keyboard alone, at both widths. Expect the focus and names of AC-22 to AC-28.
5. Commit in a terminal and press Refresh. Expect the commit and no uncommitted row.
6. Delete the page's file. Expect the banner and the list, and a diff that still opens.
7. Open a new page, a project with no repository, a `--depth 2` clone, and a board started with a `PATH` that has no `git`. Expect each message.
8. Open the board over the network address without `--allow-writes`. Expect History with no pencil.
9. Stop the server and the browser, and run `diskette forget` on the projects.

## User Testing Guide

*Needs you: nothing.*

### Setup

1. The agent leaves a demo board at http://127.0.0.1:7798 on the repository's own `./diskette`, built with `make build`, in the demo Git project `/tmp/diskette-history-demo` with the key `ABC`. Its page `work/onboarding` has 4 commits by two made-up authors, one of which renamed it from `work/setup`, and an uncommitted line "Ask for a badge." It has one line of 300 characters. The page `work/draft` is new and uncommitted. `docs/wiki/home.md` is committed.

### Walkthrough *(covers VP-2 to VP-6)*

1. Open http://127.0.0.1:7798/wiki/work/onboarding and press History. Expect "Uncommitted changes", then 4 commits.
2. Expect the line "Ask for a badge." marked `+` beside the list.
3. Press the newest commit. Expect its subject as the diff's heading, with line numbers.
4. Press the copy button by the hash and paste it into any field. Expect 40 characters.
5. Expect one row to read "Renamed from work/setup".
6. Press Tab to the list, press Down twice and Enter. Expect the focus on the diff's heading.
7. Press Escape. Expect the focus back on the row.
8. Reload the window. Expect the same commit.
9. Narrow the window to 390 px. Expect the diff alone with Back.
10. Press Back. Expect the list.
11. Widen the window, press the Page tab, press E, type a word, then choose History in the tree's menu for Onboarding. Expect the question about discarding.
12. Choose to discard. Expect the History tab.
13. In a terminal, in `/tmp/diskette-history-demo`, run:

    ```
    git commit -am "docs: ask for a badge"
    ```

14. Press Refresh. Expect 5 commits and no "Uncommitted changes".
15. In the same folder, run:

    ```
    /storage/development/lioneil/diskette/diskette wiki history work/onboarding --limit 2
    ```

    Expect 2 rows and the line about `--limit`.
16. Open http://127.0.0.1:7798/wiki/work/draft?view=history. Expect "No history yet, this page has not been committed".

### Cleanup

1. The agent stops the demo board, runs `diskette forget` on the demo project and removes `/tmp/diskette-history-demo`.
