# Rename a wiki page and rewrite its links

**Goal:** a page is renamed or moved from the board, the terminal or MCP, and the links to it follow.

**Architecture:** `RenamePage` in the domain holds every rule. It computes all new texts before it moves the file, with `mdlink.Rewrite` for relative links and a new `wikilink.Rename` for double brackets. The API, the command line, MCP and a dialog on the board call it.

**Tech stack:** Go standard library; Vue 3 with the board's own components. No new dependency.

## Global constraints

- This work is built on the plans that create, edit and delete pages and that add double-bracket links. Read these files first and follow their real signatures: `internal/wikilink/wikilink.go`, `internal/domain/wikilinks.go`, `useWikiPageName.js`, `useWikiNewPage.js`, `WikiNewPageModal.vue`, `useWikiWrites.js`, `useWikiEditing.js`, `useWikiPageActions.js`, `useWikiPageMenu.js`, `useWikiShortcuts.js`, `App.vue` and `WikiMainWindow.vue`.
- Nothing is written or moved until every check has passed.
- A file is rewritten only with the hash it was read with.
- A viewer without write access gets no way to rename.
- The board's first load stays within 155 KB with about 4 KB left. New code is imported by the wiki's own components only. The one row in `useShortcutTable.js` is in the first load.
- Tests: Go, for what moves and writes files, and the MCP tool list. Existing tests stay green.

## Code grounding

### Go

- Modify: `internal/mdlink/mdlink.go` `Rewrite` (line 326): a percent-encoded target is matched, and a new target with a space stays a link.
  - **Shared defaults:** `RewriteFiles` (line 506, used by `Service.rewriteLinks`, `internal/health/fix.go` line 152 and `internal/importer/importer.go` line 437) and `internal/health/fix.go` line 271. They gain both fixes.
  - **Tests:** `internal/mdlink/mdlink_test.go`, core. Run on the current code, `[a](onboarding.md)` moved to `first week.md` became `[a](first week.md)`, which `Find` no longer reads as a link, and `[d](first%20week.md)` was not matched.
- Modify: `internal/wikilink/wikilink.go`: `Key` and `Rename`.
  - **Reuse:** `Find` and `Parse` in the same file.
  - **Events and docs:** a doc comment on both.
  - **Tests:** `internal/wikilink/wikilink_test.go`, core.
- Create: `internal/domain/wikirename.go`: `RenamePage`, `linkFiles` and `MovedTo`.
  - **Reuse:** `s.mutate` (`service.go` line 114); `newPageName`, `pagePaths`, `wikiRoot`, `readPage`, `reserved` and `refusedPage` in `wiki.go`; `store.Write` and `store.Rename` in `internal/store/file.go`. `s.rewriteLinks` (`service.go` line 194) only warns and writes each file for one kind of link, so it does not fit. `createPage`'s folder checks move into a function that both call.
  - **Tests:** `internal/domain/wiki_test.go`, core.
- Modify: `internal/domain/service.go`: the field `moved *sync.Map`, made in `newService` beside `left` and shared by `As` copies.
- Modify: `internal/api/api.go`: `WikiRename`, `LinkFailure`, `Retarget`, and `To` on `Event` with `json:"to,omitempty"`.
- Modify: `internal/httpserver/server.go` (routes near line 100) and `writes.go`: `renamePage`.
  - **Reuse:** `decodeBody` and `s.write` with an empty code, as `removePage`.
- Modify: `internal/httpserver/events.go` `announcePages` (line 169): the `To` of a removed page.
- Modify: `internal/cli/wiki.go`: `wikiRenameCmd` and the usage line of `wikiCmd`.
  - **Reuse:** `a.with` (`sprint.go` line 28), `a.info` and `a.warn` (`badge.go`), `positional(completePage)`.
- Modify: `internal/mcpserver/server.go` and `tools.go`: `wiki_rename` and the instructions (`server.go` line 20).
  - **Reuse:** `wikiWrite` in `tools.go` (line 308) and `h.call`, which holds the board's lock.
  - **Tests:** the tool names in `server_test.go` gain `wiki_rename`.

### Board

- Modify: `web/src/api/wiki.js`: `renamePage` with `send`.
- Modify: `web/src/api/events.js`: `to` in the `Event` typedef.
- Create: `web/src/composables/useWikiRename.js`: the dialog's state, the request, the toast and where the reader goes.
  - **Reuse:** `useWikiNewPage.js` for the form's shape, `useWikiPageName` for `problem`, `useWikiEditing().leave`, `useToast`, `useOverlay` with the name `wiki-rename` as `useSprintDialog.js` uses `sprint`.
  - **Composable state:** module-level refs, as `useSprintDialog.js`.
- Create: `web/src/components/wiki/WikiRenameModal.vue`.
  - **Tier and composition:** `Teleport` > `FadeTransition` > `Modal` > `ModalBody` (a form) > `TextField`, then `ModalFooter` > two `Button`s. The result view has two `List`s under `SectionLabel`s and one `Button`.
  - **Reuse:** `WikiNewPageModal.vue`. A mode on that dialog was rejected: the title, the action, the start value and the result view all differ.
  - **Props:** none.
  - **Classes:** `wiki-rename-modal` as the prefix; a search of `web/src` finds nothing.
- Create: `web/src/components/icons/IconPencilLine.vue`: Lucide "pencil-line" in the format of `IconPencil.vue`.
- Modify: `useWikiPageMenu.js`, `useWikiPageActions.js`, `useWikiShortcuts.js`: the items and the F2 action.
- Modify: `useShortcutTable.js`: the row in the `wiki` group.
  - **Tests:** `web/tests/useShortcutTable.test.js` stays green.
- Modify: `useWikiPage.js`, `WikiPageMessage.vue`, `WikiPage.vue`, `useWikiPageFocus.js`: the view `moved`.
  - **Props:** `WikiPageMessage` gains `movedTo`, a string no factory holds.
  - **Shared defaults:** `view` gains a value. Its readers are `WikiPage.vue`, `useWikiScroll`'s condition there and `WITHOUT_PAGE` in `useWikiPageFocus.js` (line 8).
- Modify: `useWikiTree.js`: `reveal(path)`, taken out of `showPage`.
- Modify: `WikiMainWindow.vue`: mounts `WikiRenameModal`.
- Storage: none. Events: none added.

### Documents

- Modify: `README.md` (the `wiki` row near line 503), `docs/wiki/guide/linking.md`, `docs/wiki/guide/ai-agents-and-mcp.md` (the two tool tables), and `docs/wiki/guide/commands.md`, which `go run ./scripts/commandpage` writes.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-12, AC-22, AC-24 to AC-32, AC-35, AC-36, AC-39 | VP-1, VP-2, VP-3, VP-5 | Task 1, Task 3, `internal/domain/wiki_test.go` |
| US-2 | AC-13 to AC-18, AC-23, AC-35 | VP-1, VP-6 | Task 1, `mdlink_test.go`, `wikilink_test.go` |
| US-3 | AC-19, AC-20, AC-21, AC-28 | VP-2 | Task 1, Task 3 |
| US-4 | AC-33, AC-34 | VP-6 | Task 2, Task 3 |
| US-5 | AC-40, AC-41, AC-42 | VP-4 | Task 2 |
| US-6 | AC-37, AC-38 | VP-4, VP-5 | Task 2, Task 3 |
| US-1 | AC-44, AC-45, AC-46 | VP-7 | Task 4, `internal/domain/wiki_test.go` |

## Phase 1: pages are renamed from the server, the terminal and MCP

Complete without the board.

### Task 1: The links and the domain

**Kind:** core: it moves a file and rewrites others.

**Breaking cases:** `onboarding` to `welcome` while `guide/welcome` exists must rewrite `[[onboarding]]` and list the links that now open `guide/welcome` (targets a silent retarget); a rewrite of one file that fails must leave the other files written and the page moved (targets a rename that stops half way without saying so).

**Files:**

- Create: `internal/domain/wikirename.go`
- Modify: `internal/mdlink/mdlink.go`, `internal/wikilink/wikilink.go`, `internal/domain/wiki.go`, `internal/domain/service.go`, `internal/api/api.go`
- Test: `internal/mdlink/mdlink_test.go`, `internal/wikilink/wikilink_test.go`, `internal/domain/wiki_test.go`

**Interfaces:**

```go
func wikilink.Key(name string) string // the lower case of a name with each space as a hyphen
func wikilink.Rename(text string, name func(Link) (string, bool)) (string, int)
func (s *Service) RenamePage(from, to string) (api.WikiRename, error)
func (s *Service) MovedTo(page string) (string, bool) // answers once, then forgets
func (s *Service) linkFiles() ([]linkFile, error)     // linkFile: path (under cfg.Dir as written) and page, empty for a ticket file
```

`api.WikiRename` is `From`, `Page` (`WikiContent`), `Links` (int), `Updated` ([]string), `Failed` ([]`LinkFailure{Path, Error}`) and `Retargeted` ([]`Retarget{Path, Link, Opens}`). Paths are relative to the project folder.

- [x] **Step 1: `Rewrite`.** Resolve the target's path after `url.PathUnescape`, keeping the text as written when that fails. Write the new relative path with spaces as `%20` when the old target had a percent escape; else, when it holds a space and no `<` is before `Start`, put the target and its anchor between `<` and `>`.
- [x] **Step 2: `Rename`.** For each link of `Find` for which the callback answers, replace only the name inside the source: the part after `[[` up to the first `#`, `|` or `\|`, keeping its spaces. Return the text and the number of replacements.
- [x] **Step 3: `linkFiles`.** `mdlink.Files(cfg.TicketsDir())`, then `filepath.Join(cfg.WikiDir(), page+".md")` for each of `pagePaths`. A symlinked wiki folder is then covered, since `mdlink.Files` does not walk a symlinked root. A file in both lists appears once.
- [x] **Step 4: The checks,** inside `s.mutate`, in this order, with the spec's messages:

  1. `from` is reserved.
  2. `WikiPage(from)`.
  3. The wiki's own entry for `from` is a symlink (`os.Lstat`).
  4. Another page is a symlink that resolves to that file.
  5. `to = newPageName(to)`.
  6. Each folder of `to` from the wiki's root down: a symlink or a non-folder is `refusedPage()`; a name the disk cannot hold is "Page name is too long". An entry that matches a part ignoring case but not exactly gives `to` its own spelling, as `createPage` does since the last ticket, unless `from`'s file is the only file below it: then the folder is renamed too.
  7. `to == from`, then `to` equal to `home`, `sidebar` or `footer` ignoring case. Then a page other than `from` equal to `to` ignoring case: `fail.Conflict`.
  8. Everything after this uses the `to` of step 6, the answer and the board included.
  9. Something at the new file that `os.SameFile` does not report as the old file: the conflict of 7.

- [x] **Step 5: Plan the texts.** For each of `linkFiles`, read it; an unreadable file goes to `Failed`. `oldDir` is its folder; for the page itself `newDir` is the new folder, else `oldDir`. Apply `mdlink.Rewrite` with `mdlink.Moves{oldFile: newFile}.Map`, and count the targets of `mdlink.Find` that differ before and after. Then `wikilink.Rename` with this rule for a link `l`, where `resolve` is `wikilink.Resolve` with `s.cfg.Keys()` and the index, `oldFrom` and `newFrom` are the file's page path before and after (empty for a ticket file):

  ```
  before = resolve(l.Name, oldFrom, old pages)
  stop unless before is a page
  name = l.Name
  if before.Page == from and Key(base(from)) != Key(base(to))
      name = base(to)
  expected = to if before.Page == from else before.Page
  after = resolve(name, newFrom, new pages)
  if after is not the page expected
      add {file, l as written, after's page or code} to Retargeted
  answer name when it differs from l.Name
  ```

  A symlinked file is never written. When its text would change and the file it points to is not one of `linkFiles`, it goes to `Failed` with "is a symlink".

- [x] **Step 6: Move.** When `strings.EqualFold(from, to)`, rename to a `.diskette-rename-*.tmp` file made with `os.CreateTemp` in the wiki's root, remove the emptied folders, make the new folder and rename the file there, moving it back if that fails. Otherwise `os.MkdirAll` and `store.Rename`; on an error remove the folders just made. Then store `from` to `to` in `s.moved`.
- [x] **Step 7: Write.** `store.Write(path, text, hash of the bytes read)` for each changed file, the page at its new path. A failure goes to `Failed` and the loop goes on. Then remove the old folder and each parent while `os.Remove` succeeds, stopping at the wiki's root. `Page` is `readPage(to)`.
- [x] **Step 8: Tests.**

  - `TestRewriteKeepsSpacedTargetsAsLinks` in `mdlink_test.go`: plain, `<>`, `%20`, with an anchor and a title.
  - `wikilink_test.go`: the four forms and `\|` in a table renamed; code, a comment and `[[a/b]]` left.
  - `TestRenamePageRewritesLinks`: a move rewrites the page's own links and a ticket's, a name change rewrites `[[...]]`, a move keeps them and lists a retargeted one.
  - `TestRenamePageRefusalsChangeNothing`: reserved, taken in another case, symlinked, a name with `..`.
  - `TestRenamePageChangesLetterCase`: `work/onboarding` to `Work/Onboarding`, with the old folder gone and the file listed once.

  Break the `%20` decoding, the retarget comparison and the temporary-file branch in turn, watch a test fail, and restore.

  ```
  go test ./internal/mdlink/ ./internal/wikilink/ ./internal/domain/ ./internal/health/ ./internal/importer/
  ```

- [x] **Step 9: Commit:** `feat: rename a wiki page and rewrite the links to it`

### Task 2: API, command line, MCP and documents

**Kind:** peripheral: each calls `RenamePage`.

**Breaking cases:** a rename through `/mcp` on a running board must send `to` in the removed event (targets a map that a copy made by `As` does not share); a taken name must answer 409 with no file content (targets the ticket conflict path).

**Files:**

- Modify: `internal/httpserver/server.go`, `writes.go`, `events.go`, `internal/cli/wiki.go`, `internal/mcpserver/server.go`, `tools.go`, `README.md`, the three guide pages
- Test: `internal/mcpserver/server_test.go`

**Interfaces:** produces `POST /api/v1/wiki/rename` with `{from, to}` and 200 with `api.WikiRename`, `diskette wiki rename FROM TO`, and `wiki_rename` with `from` and `to`.

- [x] **Step 1: The route and the event.** `renamePage` answers through `s.write`. In `announcePages`, a removed page takes `MovedTo(page)` when `now` holds that path.
- [x] **Step 2: The command.** Short: "Rename or move a wiki page and rewrite the links to it". Long: "FROM and TO are page paths under docs/wiki without .md. Relative links to the page are rewritten, and double-bracket links when the file's name changes. Git sees the move once you stage it." It prints `renamed FROM to TO` with `a.info`, then `updated PATH` per file, warns `could not update PATH: ERROR` and `LINK in PATH now opens OPENS`, exits 0, and prints the `api.WikiRename` with `--json`. The usage line of `wiki` gains `rename`.
- [x] **Step 3: The tool.** Description: "Rename or move a wiki page and rewrite the links to it." The instructions gain "wiki_rename moves a page and rewrites the links to it; report the files it lists as failed or retargeted."
- [x] **Step 4: Documents.** `linking.md` gains: "Renaming a page rewrites the links to it. Relative Markdown links follow every rename and move. A double-bracket link changes only when the file's name changes, and diskette lists any link that then opens another page. Rename in diskette: a rename made with Git or a file manager rewrites nothing." Add the tool to both MCP tables and the README row, then run:

  ```
  go run ./scripts/commandpage
  ```

- [x] **Step 5: Run the tests.**

  ```
  go test ./...
  ```

- [x] **Step 6: Commit:** `feat: add wiki rename to the command line, the API and MCP`

### Testing

- [x] **Unit** · the cases of Task 1.
- [x] **Feature** · the MCP tool list; the existing suites stay green.
- [x] **Verification** · Spec VP-1 to VP-4. For VP-3 on a disk that ignores case, run the CI workflow on the branch, which adds Windows:

  ```
  gh workflow run ci.yml --ref BRANCH
  ```

##### Manual *(covers VP-1, VP-2, VP-4)*

In a scratch Git project with the key `ABC` and its own `XDG` folders, the board on port 7798.

1. Create `work/onboarding`, `work/plan`, `guide/welcome` and a ticket, each linking to Onboarding by path and by name, one link inside a code block. Commit.
2. Run `wiki rename work/onboarding team/welcome`. Expect each rewritten file, a warning for a link that now opens another page, and the code block unchanged in `git diff`.
3. Run `diskette check`. Expect no broken link.
4. Commit, then run `git log --follow --oneline -- docs/wiki/team/welcome.md`. Expect both commits.
5. Try `home`, an existing name, `..` and a symlinked page. Expect each message and an empty `git status`.
6. Make one linking file's folder read-only and rename. Expect it listed and unchanged, then restore the permission.
7. Send `POST /api/v1/wiki/rename` with curl, and call `wiki_rename` through `diskette mcp`. Expect the same fields.

## Phase 2: pages are renamed on the board

### Task 3: The dialog, the menus, F2 and the moved message

**Kind:** peripheral: the server checks every name again.

**Breaking cases:** the tab that renames must never show "This page was moved", although the event arrives before the answer (targets a flash); Rename pressed twice must rename once and show no "Page not found" (targets a second request).

**Files:**

- Create: `web/src/composables/useWikiRename.js`, `web/src/components/wiki/WikiRenameModal.vue`, `web/src/components/icons/IconPencilLine.vue`
- Modify: `web/src/api/wiki.js`, `web/src/api/events.js`, `useWikiPageMenu.js`, `useWikiPageActions.js`, `useWikiShortcuts.js`, `useShortcutTable.js`, `useWikiPage.js`, `useWikiPageFocus.js`, `useWikiTree.js`, `WikiPageMessage.vue`, `WikiPage.vue`, `WikiMainWindow.vue`

**Interfaces:**

- `renamePage(from: string, to: string): Promise<WikiRename>`
- `useWikiRename(): { isOpen, from, name, error, isBusy, result, renaming, open(path: string): Promise<void>, close(): void, submit(): Promise<void> }`

- [x] **Step 1: Opening.** `open` calls `leave()` first when `path` is the edit's target or the open page, and stops when it answers false. The field holds `path`, all selected (`autofocus="select"` on `TextField`). `home`, `sidebar` and `footer` open nothing.
- [x] **Step 2: Submit.** An unchanged name closes the dialog with no request. Then `problem(name, the other pages)`, then "The names home, sidebar and footer are reserved", then the request with `renaming = from`. A 404 sets "Page not found", any other error its message, and the focus stays in the field.
- [x] **Step 3: After a rename.** Await `load()` of the pages. When `from` was the open page, `router.replace(routeFor(to))`. Else `reveal(to)` and focus the row with `[data-key]` of `to`, or of its folder with `/` for a `README`. Clear `renaming`.
- [x] **Step 4: Messages.** With both lists empty, close and `toast("Renamed FROM to TO, N links updated")`, with "1 link updated", and without the count for none. Else `toast(..., 'warning', { long: true })` with "Renamed, but 1 file could not be updated: PATH" for one failure, "Renamed, but N files could not be updated", "Renamed, but 1 link now opens another page", "N links now open another page", or both joined by " and ". The dialog stays with the title "Page renamed", the success line, "Could not be updated" (one path per row), "Now open another page" (rows "LINK in PATH opens OPENS") and Close, which takes the focus.
- [x] **Step 5: Menus and F2.** Rename after Edit in a row's menu, "Rename page" before "Delete page" in the page's menu with a divider before the pair, both with `IconPencilLine` and left out for reserved pages. The row is `{ keys: ['F2'], label: 'Rename page', key: 'F2', action: 'rename', write: true }`; the action returns false with no page or a reserved one. From the Pages sheet, close the sheet first, as Delete does.
- [x] **Step 6: The moved message.** `useWikiPage` keeps `movedTo`: a `flush: 'sync'` watcher of `lastPage` sets it from a removed event of the followed path that has `to`, and follows a later move of that path. A new address clears it. `view` is `loading` while `renaming` is the followed path, and `moved` when it would be `deleted` and `movedTo` is set. `WikiPageMessage` shows the title `This page was moved to PATH`, a `Button` with `to` reading `Open PATH`, and "Back to the wiki home". Add `moved` to `WITHOUT_PAGE`.
- [x] **Step 7: Check in Chrome** at 1440 px and 390 px, in Light, Dark, Retro Light and Retro Dark: the dialog selected, refused, busy and with both lists; long paths; F2 with a modal, the palette, the Pages sheet and the drawer open and while typing; Tab out of the last control; the focus after Escape, Cancel, Close and each rename; no sideways scroll.
- [x] **Step 8: Run the checks.** The build must print an initial size within 155 KB.

  ```
  npm --prefix web run lint
  ```

  ```
  npm --prefix web test
  ```

  ```
  npm --prefix web run build
  ```

- [x] **Step 9: Commit:** `feat(web): rename wiki pages on the board`

### Testing

- [x] **Unit** · N/A: the rules are the server's. Existing tests stay green.
- [x] **Feature** · N/A: no browser test suite; the Manual covers the board.
- [x] **Verification** · Spec VP-5 and VP-6.

##### Manual *(covers VP-5, VP-6)*

The scratch project of Phase 1, in headless Chrome with two browser contexts.

1. Rename the open page from its menu, from its tree row and with F2. Expect the new address, the focus on the heading and the toast.
2. Rename a page that is not open from the tree. Expect the same page on screen and the focus on the moved row.
3. Enter each refused name. Expect its message and the focus in the field.
4. With the second browser reading the page, rename it. Expect the moved message there, and its button to open the page.
5. With the second browser editing the page, rename it. Expect "This page was deleted on disk", the text kept and no file at the old path.
6. Open the board without write access. Expect no Rename, and F2 to do nothing.
7. Stop the server and the browser, and run `diskette forget` on the project.

## Phase 3: the heading follows the name

### Task 4: The heading and the hint

**Kind:** core on the server, peripheral on the board.

**Breaking cases:** a heading the writer worded must never change; front matter, a byte order mark, Windows line endings, and the same words in code or a comment must stay as written.

**Files:**

- Modify: `internal/mdlink/mdlink.go`: `Retitle` beside `Title`, both on `findTitle`.
  - **Reuse:** the scan that `Title` had, so the heading replaced is the one the board shows.
- Modify: `internal/domain/wikirename.go`: `retitled` and `headingOf`, called in `planRename` so the page is written once.
  - **Reuse:** nothing in Go makes a heading of a name; the rule mirrors `headingOf` in `useWikiPageName.js`, which New page uses.
  - **Tests:** the existing `TestRenamePageRewritesLinks` in `internal/domain/wiki_test.go` expects the new heading. No test is added.
- Modify: `web/src/composables/useWikiPageName.js`: `wordsOf` and `isNamedAfter`.
  - **Shared defaults:** `headingOf` now also writes several spaces as one, which `useWikiWrites.js` gets for a new page.
- Modify: `web/src/composables/useWikiRename.js` and `web/src/components/wiki/WikiRenameModal.vue`: `hint`.
  - **Props:** `hint` of `TextField` comes from `makeHintProps`.
- Modify: the help text in `internal/cli/wiki.go`, `docs/wiki/guide/commands.md` (generated), `linking.md` and `ai-agents-and-mcp.md`.
- Unchanged layers: the API and the MCP tool call `RenamePage`, and their answer already holds the page with its title.

- [x] **Step 1:** Replace the heading on the server.
- [x] **Step 2:** Name a title that stays in the dialog's hint.
- [x] **Step 3:** Update the documents.

### Testing

- [x] **Unit** · `TestRenamePageRewritesLinks`.
- [x] **Feature** · N/A: no browser test suite; the Manual covers the board.
- [ ] **Verification** · Spec VP-7.

##### Manual *(covers VP-7)*

1. In a scratch project, rename a page whose heading is its name, with front matter, Windows line endings, and the heading's words in a comment and a code block. Expect only the heading and the page's own links to change.
2. Rename pages with another heading, with none, from `api` to `API`, from `release-notes` to `release_notes`, and to `README`. Expect only `API` to get a new heading.
3. Do the walkthrough below in Chrome, at 1440 px and 390 px, light and dark.

## User Testing Guide

### Setup

1. In the folder of this branch, build diskette:

   ```
   npm --prefix web ci
   npm --prefix web run build
   go build -o /tmp/diskette-heading ./cmd/diskette
   ```

2. Make a demo project:

   ```
   mkdir /tmp/heading-demo
   cd /tmp/heading-demo
   git init -q
   /tmp/diskette-heading init --key ABC --name Demo
   mkdir -p docs/wiki/work
   printf '# Home\n\n[[Onboarding]] and [[Intro]]\n' > docs/wiki/home.md
   printf '# Onboarding\n\nYour first day.\n' > docs/wiki/work/onboarding.md
   printf '# Getting started\n\nRead this first.\n' > docs/wiki/work/intro.md
   ```

3. Start the board, and leave it running:

   ```
   /tmp/diskette-heading serve --port 7798
   ```

### Walkthrough *(covers VP-7)*

1. Open http://127.0.0.1:7798/wiki/work/onboarding and press F2. Expect the hint "Use / for folders, such as work/onboarding", with nothing after it.
2. Type `work/first-week` and press Enter. Expect the heading "First week" on the page, "First week" in the tree under Work, and the toast "Renamed work/onboarding to work/first-week, 1 link updated".
3. Open http://127.0.0.1:7798/wiki/work/intro and press F2. Expect the hint to end with `The title "Getting started" will not change.`
4. Type `work/start` and press Enter. Expect the address `/wiki/work/start`, and "Getting started" on the page and in the tree.
5. In a second terminal, in `/tmp/heading-demo`, run:

   ```
   /tmp/diskette-heading wiki rename work/first-week team/first-month
   head -1 docs/wiki/team/first-month.md
   ```

   Expect `# First month`.

### Cleanup

1. Press Ctrl+C in the board's terminal, then run:

   ```
   cd /tmp
   /tmp/diskette-heading forget /tmp/heading-demo
   rm -rf /tmp/heading-demo /tmp/diskette-heading
   ```
