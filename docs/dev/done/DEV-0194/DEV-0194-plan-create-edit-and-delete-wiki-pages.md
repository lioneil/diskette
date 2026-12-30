# Create, edit and delete wiki pages

**Goal:** a writer creates, edits and deletes wiki pages on the board and in the terminal, and an agent writes them through MCP, with no change ever overwritten by accident.

**Architecture:** `WritePage` and `DeletePage` in the domain hold every rule, and the API, the command line and MCP call them. On the board, one shared composable says which page is to be edited, and the wiki page's column shows the ticket description's Markdown editor in place of the text. The edit follows its file through `useWikiFile`.

**Tech stack:** Go standard library and the existing `internal/store`; Vue 3 with the board's own components and the existing TipTap editor. No new dependency.

## Global constraints

- Only `docs/wiki/` is written to. A path that leaves it, by `..`, by a dotted part or by a symlinked folder, is refused before anything is created.
- A page is replaced only with the hash it was read with, and created only without one.
- MCP gets `wiki_write` and no tool that deletes.
- A viewer without write access sees the wiki exactly as today, and E and N do nothing.
- The approved look is the mockup in `docs/dev/in-progress/DEV-0194/progress/mockup/` with the first choice in every control. Any other visible difference is a regression, apart from two: New page writes the file on Create, and the image button is gone because the wiki takes no images.
- The board's first load stays within 155 KB and has about 4 KB left, so new code is imported only by the wiki's own components.
- Tests are added only for the domain's rules on files and for what the Visual tab keeps. Existing tests stay green.
- The editor opens a text on its Markdown tab when an edit on the Visual tab would lose content, and this check stays on for every text. Measured on 2026-12-29 before the fixes of Task 5: 51 of the 55 pages in `docs/wiki/` needed the Markdown tab. The causes and their page counts are in `progress/round-trip.md`.

## Code grounding

### Server

- Modify: `internal/domain/wiki.go`: `WritePage`, `DeletePage` and the rules for a new name.
  - **Reuse:** `s.mutate` in `service.go:114` takes the lock; `store.Write` in `internal/store/file.go:28` is atomic and checks the hash; `wikiFile`, `wikiRoot`, `pagePaths` and `readPage` in this file find and read pages. `WriteDoc` in `docs.go:132` is the model, but it answers Validation when a document exists, and a page answers Conflict.
  - **Tests:** `internal/domain/wiki_test.go`: these rules decide whether a file is lost or written in the wrong place.
- Modify: `internal/httpserver/writes.go`: the handlers `writePage` and `removePage`.
  - **Reuse:** `decodeBody` and `writeOver`, as `editComment` uses them. `needHash` is not called, because a request without a hash creates.
- Modify: `internal/httpserver/server.go`: two routes at `:101`, the 403 message at `:141`, and the unclean paths at `:151`.
  - **Shared defaults:** the 403 text is quoted in `internal/httpserver/writes_test.go:441` and `:620`, which change with it. `web/tests/useSprintsSetting.test.js:7` makes up its own error and stays.
- Modify: `internal/cli/wiki.go`: `wikiWriteCmd` and `wikiDeleteCmd`.
  - **Reuse:** `commentDeleteCmd` in `comment.go:74` for the question, `--yes` and `--json`; `editCmd` in `edit.go:69` for reading a file or standard input; `completePage` and `completeFile` in `complete.go`.
- Modify: `internal/mcpserver/server.go` and `tools.go`: `wiki_write` and the instructions.
  - **Reuse:** `docWrite` and `docWriteInput` in `tools.go`.
  - **Tests:** the list of tool names in `TestTheToolsAreTheseAndNoneDeletesATicket` in `server_test.go:234` gains `wiki_write`.

### Board

- Modify: `web/src/api/wiki.js`: `writePage` and `deletePage` with `send` from `client.js`, on the address `pageUrl` builds.
- Modify: `web/src/composables/useEditorKit.js`: the source of each block, the front matter and HTML atoms, the fixes to lists, linked images and alerts, and `fidelity`.
  - **Reuse:** `Hint` and `HintLine` are the model for an atom that shows grey text and saves its source; `imageMarkdown` keeps an image's `raw` in the same way; `HintMarks` is where `getMarkdown` is replaced already.
  - **Classes:** `editor-hint`, the existing class of a hint, for the new atoms too.
  - **Shared defaults:** `getMarkdown` and `fidelity` are called by `useMarkdownEditor.js` for descriptions, comments and wiki pages, and keep their signatures.
  - **Tests:** `web/tests/useEditorKit.test.js`: this logic is tricky and decides whether content is lost. The case "opens a table it would pad on the Markdown tab" changes, because such a table now opens on the Visual tab.
- Create: `web/src/composables/useWikiPageName.js`: the rules of a new page's name, its heading and its folder.
  - **Reuse:** `folderTitle` in `useWikiTree.js` capitalizes every word, and a heading takes one capital, so it does not fit.
- Create: `web/src/composables/useWikiEditing.js`: which page is being edited, and the way any button, menu or key starts or leaves an edit.
  - **Composable state:** a module-level `target` ref and one registered pair of functions, released with `onScopeDispose`, as `registered` in `useWikiPageMenu.js`.
- Create: `web/src/composables/useWikiWrites.js`: create, save and delete with their toasts.
  - **Reuse:** `useConfirmDialog` for the question, `useToaster` for the messages, as `useTicketWrites.js` does.
- Create: `web/src/composables/useWikiEdit.js`: the edit in `WikiPage`: the session, the notices and the focus.
  - **Reuse:** `useEditSession`, `useEditGuard` and `useWikiFile`; `useBodyEditor.js` is the model but is tied to a ticket and its drawer.
- Modify: `web/src/composables/useEditSession.js`: the state `deleted` in the comments, and `keepMine` for it.
  - **Shared defaults:** a source without `code` is not watched today, so the wiki sets the state itself and the ticket's callers are unchanged. `web/tests/useEditSession.test.js` stays green.
- Modify: `web/src/composables/useWikiFile.js`: a function `show(page)` that puts a saved page on screen without waiting for the event.
  - **Shared defaults:** its callers `useWikiPage.js`, `useWikiFooter.js` and `useWikiRail.js` destructure what they use, so an added key changes nothing for them.
- Create: `web/src/components/wiki/WikiPageEditor.vue`: the editor with its notice.
  - **Props:** `target` and the edit, neither of which a factory holds.
  - **Tier and composition:** container; `MarkdownEditor` > `ConflictNotice` in the `notice` slot, as in `BodyEditor.vue`.
- Create: `web/src/components/wiki/WikiPageActions.vue` with `web/src/composables/useWikiPageActions.js`: the pencil and the three dots.
  - **Reuse:** `Button` with `IconPencil` as in `BodyEditor.vue`, `DropMenu` with `OverflowButton` as in `TicketMenu.vue`.
- Create: `web/src/components/wiki/WikiNewPageButton.vue`: the header's button.
  - **Reuse:** the Plan a sprint button in `PlanningHeader.vue`, with `Kbd`. `TicketsNewTicketButton.vue` is the model for a button in a file of its own.
- Create: `web/src/components/wiki/WikiNewPageModal.vue` with `web/src/composables/useWikiNewPage.js`: the dialog.
  - **Reuse:** `SprintDialog.vue` and `useSprintDialog.js`, with the overlay name `wiki-page`.
  - **Tier and composition:** `Teleport` > `FadeTransition` > `Modal` > `ModalBody` (a form) > `TextField`, then `ModalFooter` > two `Button`s.
- Create: `web/src/composables/useWikiShortcuts.js`: E and N on the wiki.
  - **Reuse:** the listener and its conditions in `useDrawerShortcuts.js`. A listener of the wiki's own is needed because `useShortcuts.js` is in the first load, and it returns early for N, which it finds in the Planning group.
- Modify: `web/src/composables/useShortcutTable.js`: the group `{ scope: 'wiki', title: 'On a wiki page' }` after the Planning group.
  - **Tests:** `web/tests/useShortcutTable.test.js` reads the groups at index 1 and 2, which keep their places.
- Create: `web/src/components/icons/IconPanelBottom.vue`: Lucide "panel-bottom", in the format of `IconPanelLeft.vue`, for Edit footer. Edit sidebar takes `IconPanelLeft`.
- Modify: `web/src/components/document/MarkdownEditor.vue`: a prop `stickyFooter`, false by default.
  - **Shared defaults:** the ticket description and the comments pass nothing and look as today.
  - **Classes:** `markdown-editor-pinned-bottom`; no such class exists.
- Modify: `web/src/components/ticket/ConflictNotice.vue`: the state `deleted`, with the event `discard`.
- Modify: `web/src/composables/useWikiPageMenu.js` and `web/src/components/wiki/WikiPageMenu.vue`: Edit and Delete in a row's menu.
  - **Shared defaults:** `items` changes from a constant to a computed list. Its one reader, `WikiPageMenu.vue`, destructures it at the top level.
- Modify: `web/src/components/wiki/WikiPageMessage.vue`: the two Create buttons, with the event `create`.
- Modify: `web/src/components/wiki/WikiPage.vue`, `WikiPageArticle.vue` and `WikiMainWindow.vue`: where the new parts go.
- Classes: `wiki-page-editor`, `wiki-page-actions` and `wiki-new-page-button` as prefixes; a search of `web/src` for them finds nothing.
- Events and docs: every `defineEmits` has a call-signature `@type`, every prop a JSDoc comment, and every composable and helper `@param` and `@returns`.
- Storage: none.

### Documents

- Modify: `README.md` (the feature line at `:28`, the command table at `:503`, the planned list at `:596`), `docs/wiki/guide/ticket-files.md:292-304`, `docs/wiki/guide/ai-agents-and-mcp.md:85-86`, and `docs/wiki/guide/commands.md`, which `go run ./scripts/commandpage` writes.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-7, AC-28 to AC-31 | VP-1, VP-3 | Task 1, Task 3, `internal/domain/wiki_test.go` |
| US-2 | AC-8 to AC-13, AC-27, AC-47 | VP-1, VP-4, VP-6 | Task 1, Task 4 |
| US-3 | AC-14 | VP-4 | Task 4 |
| US-4 | AC-15, AC-16, AC-17 | VP-4 | Task 3, Task 4 |
| US-5 | AC-18 to AC-21, AC-27 | VP-1, VP-5, VP-6 | Task 1, Task 4 |
| US-6 | AC-22 to AC-26 | VP-1, VP-6 | Task 1, Task 3 |
| US-7 | AC-23, AC-28 to AC-34 | VP-1, VP-2 | Task 1, Task 2 |
| US-8 | AC-23, AC-28 to AC-31, AC-35, AC-36 | VP-1, VP-2 | Task 1, Task 2, `internal/mcpserver/server_test.go` |
| US-9 | AC-37, AC-38, AC-39 | VP-7 | Task 1, Task 3, Task 4 |
| US-12 | AC-40 to AC-46 | VP-8 | Task 5, `web/tests/useEditorKit.test.js` |

## Phase 1: pages are written from the server, the terminal and MCP

This slice is complete without the board: a script or an agent can keep the wiki current with it.

### Task 1: The domain and the API

**Kind:** core: it decides which file is written, replaced or removed.

**Breaking cases:** a new page `out/plan`, where `out` is a symlink to a folder outside the wiki, must be refused with nothing written there (targets a folder created through a link); a symlinked page that is deleted must lose its link and keep the file it points to (targets a removal of the resolved path).

**Files:**

- Modify: `internal/domain/wiki.go`
- Modify: `internal/httpserver/writes.go`, `internal/httpserver/server.go`
- Test: `internal/domain/wiki_test.go`, `internal/httpserver/writes_test.go`

**Interfaces:**

- Consumes: `func (s *Service) mutate(fn func() error) error`, `func store.Write(path string, data []byte, expectedHash string) (string, error)`, `func (s *Server) writeOver(w http.ResponseWriter, file func() []byte, fn func() (int, any, error))`
- Produces: `func (s *Service) WritePage(page, content, expectedHash string) (api.WikiContent, error)`, `func (s *Service) DeletePage(page string) error`, `PUT` and `DELETE /api/v1/wiki/pages/{path...}`

- [x] **Step 1: Create a page.** With no hash, `WritePage` runs these checks in this order inside `s.mutate`, and creates nothing until all have passed:

  1. Split the name at `/` and trim the spaces around each part. An empty last part is "Page name is required", any other empty part "Page name has an empty folder name".
  2. The first character that is no letter, mark, digit, space, `-`, `_`, `.` or `/` (`unicode.IsLetter`, `IsMark`, `IsNumber`) is "Page name has a character that is not allowed: ?", with that character. A part that starts with a dot gives the same message with `.`.
  3. A name that ends in `.md`, ignoring case, is "Leave out .md".
  4. A page of that name in `pagePaths`, compared with `strings.EqualFold`, is the conflict "Page already exists", with the hint to read it and send its hash.
  5. The wiki folder. When `os.Lstat(s.cfg.WikiDir())` finds nothing it is made with `os.MkdirAll`. When it is there and `wikiRoot` still answers `fs.ErrNotExist`, the path is refused.
  6. Each folder of the name, from the wiki's root down, with `os.Lstat`. A missing one is made later, a real folder is entered, and anything else, a symlink included, is refused with "Page path is not allowed". `pagePaths` enters no symlinked folder, so a page in one would never be listed.
  7. The file itself with `os.Lstat`: anything there is the same conflict as in 4.

  Then the missing folders are made and the file is written with `store.Write` and no hash. A name the disk cannot hold (`syscall.ENAMETOOLONG`, or a name Windows refuses, which `unreachable` recognizes) is "Page name is too long".

- [x] **Step 2: Replace a page.** With a hash, the page is found as `WikiPage` finds it. One that is not there is a conflict, "Page no longer exists: work/onboarding", with the hint to send no hash. A file whose hash differs is the conflict `store.Write` gives. A file that is not valid UTF-8 (`utf8.Valid`) is refused with "Page is not valid UTF-8, so it cannot be edited here", after the hash was checked. When the new bytes equal the file's, the page is returned and nothing is written.
- [x] **Step 3: Prepare the content for both.** It must be valid UTF-8, and is written as `strings.TrimRight(content, "\n") + "\n"`.
- [x] **Step 4: Delete a page.** `home`, `sidebar` and `footer` are refused with "Home, sidebar and footer cannot be deleted". A page `WikiPage` does not find gives its not found error. The file removed is the wiki's own entry, the root joined with the page's path and `.md`, never the path its symlink leads to.
- [x] **Step 5: Add the handlers.** `writePage` takes `{content, expected_hash}` with `content` as a pointer, and answers 422 "content is required" without it, 201 for a new page and 200 for a replaced one. On a conflict `writeOver` gets the bytes of the page now on disk, or nil when it is gone. `removePage` answers 204. In `ServeHTTP`, the rule that hands an unclean page path straight to `wikiPage` covers `PUT` and `DELETE` with their handlers. The 403 message becomes "only the machine serving this board can change its tickets and wiki pages", in the two tests that quote it too.
- [x] **Step 6: Add the domain tests** to `internal/domain/wiki_test.go`:

  - `TestWritePageNeverOverwritesAChange`: a create over an existing page and one that differs only in case are conflicts; a stale hash is a conflict and leaves the file as it was; a hash for a page that is gone is a conflict.
  - `TestWritePageStaysInTheWiki`: `../secret`, `.hidden`, `a/.b`, `a//b` and a name in a symlinked folder are refused, and the folder outside the wiki stays empty.
  - `TestWritePageLeavesAnUnchangedFile`: the same text with its hash keeps the file's modification time, which the test sets to an old date first; a file that is not UTF-8 is refused and keeps its bytes.
  - `TestDeletePageRemovesOnlyThePage`: `home` is refused, and a symlinked page loses its link while its target stays.

- [x] **Step 7: Run the tests of the two packages.**

  ```
  go test ./internal/domain/ ./internal/httpserver/
  ```

- [x] **Step 8: Commit:** `feat: write and delete wiki pages through the API`

### Task 2: The commands and the MCP tool

**Kind:** peripheral: both call the domain and add no rule.

**Breaking cases:** `diskette wiki delete --json` without `--yes` must refuse and print no question (targets a script that waits for ever); `wiki write` with an empty standard input must write a page that holds one newline (targets a crash on empty input).

**Files:**

- Modify: `internal/cli/wiki.go`
- Modify: `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`
- Modify: `README.md`, `docs/wiki/guide/ticket-files.md`, `docs/wiki/guide/ai-agents-and-mcp.md`, `docs/wiki/guide/commands.md`
- Test: `internal/mcpserver/server_test.go`

**Interfaces:**

- Consumes: `func (s *Service) WritePage(page, content, expectedHash string) (api.WikiContent, error)`, `func (s *Service) DeletePage(page string) error`
- Produces: `diskette wiki write PAGE [--file FILE] [--expected-hash HASH]`, `diskette wiki delete PAGE [--yes]`, the MCP tool `wiki_write` with `page`, `content` and `expected_hash`

- [x] **Step 1: Add `wiki write`.** It prints the page's path, a tab and the file's path, or the page with `--json`. A file it cannot read is a validation error, as in `editCmd`. When the domain says the page exists and no hash was given, the hint names the option: "read it with diskette wiki show work/onboarding --json and send its hash with --expected-hash".
- [x] **Step 2: Add `wiki delete`.** It checks that the page exists and is not reserved before it asks "Delete page work/onboarding? [y/N]", and prints `deleted work/onboarding` or `kept work/onboarding`. With `--json` it prints `{"deleted": "work/onboarding"}`.
- [x] **Step 3: Update the help.** The short text of `wiki` becomes "Read, write and delete the wiki pages under docs/wiki", and its usage line `wiki list|show|write|delete`.
- [x] **Step 4: Add `wiki_write`** with the description "Write a wiki page. Replacing one needs the hash wiki_get returned; a new one needs none." The instructions say: "The project's wiki pages are listed by wiki_list, read by wiki_get and written by wiki_write, which needs the hash wiki_get returns to replace a page. Nothing here deletes a page." The description of `wiki_get` says that `wiki_write` needs its hash. The test's list of names gains the tool.
- [x] **Step 5: Update the documents.** The README's sentence that says pages can only be edited as files goes, and its planned item keeps the history and the search. `docs/wiki/guide/ai-agents-and-mcp.md` gains a row for the tool. The commands page is generated:

  ```
  go run ./scripts/commandpage
  ```

- [x] **Step 6: Run the tests of the two packages.**

  ```
  go test ./internal/cli/ ./internal/mcpserver/
  ```

- [x] **Step 7: Commit:** `feat: add wiki write and wiki delete, and wiki_write for agents`

### Testing

- [x] **Unit** · `internal/domain/wiki_test.go`, with the four tests of Task 1.
- [x] **Feature** · `internal/httpserver` and `internal/mcpserver` stay green with the new message and the new tool.
- [x] **Verification** · Spec VP-1 and VP-2. Both passed on 2026-12-29, with the Manual run on a scratch project. The refusal of a viewer without write access was not sent by hand; the tests of that guard in `internal/httpserver/writes_test.go` cover it.

##### Manual *(covers VP-1, VP-2)*

The agent runs this in a scratch project with its own `XDG_CONFIG_HOME`, on port 7794.

1. Make a page from standard input and one from a file. Expect both files, with their folders, ending in one newline.
2. Write the first page again without a hash. Expect the refusal that names `--expected-hash`.
3. Write it with its hash, then with the old hash. Expect the change, then a conflict and an unchanged file.
4. Run `wiki delete`, answer `n`, then `y`. Expect the file kept, then gone.
5. Send `PUT` and `DELETE` with curl for each row of the spec's table of cases. Expect each status, and the file on disk as the table says.
6. Send `PUT` to a path that holds `..` with `--path-as-is`. Expect 422 and no redirect.
7. Call `wiki_write` through `diskette mcp`, without a hash and then with the one `wiki_get` returns. Expect a new page and a replaced one, and no delete tool in the list.

## Phase 2: the Visual tab keeps what it was given

This slice improves every text the editor opens, ticket descriptions included, and can be tested before the wiki uses the editor. Its task was added after Tasks 3 and 4 were written and is built before them.

### Task 5: Save untouched blocks as they were written

**Kind:** core: it decides whether a save loses content.

**Breaking cases:** a page with front matter, a table and a `<details>` block, where one word is added to the last paragraph, must differ from its source in that paragraph only (targets a block that is rewritten without an edit); a numbered list with two code blocks in one item, where a word is added to that item, must keep both blocks and their indent (targets the four commands that `docs/wiki/work/releases.md` loses today).

**Files:**

- Modify: `web/src/composables/useEditorKit.js`
- Test: `web/tests/useEditorKit.test.js`

**Interfaces:**

- Consumes: `createEditor(text, element, resolveImage, images, handles): Editor`, TipTap 3.35.3 and marked 18.4.2 as the repository pins them
- Produces: the same functions with the same signatures: `editor.getMarkdown(): string` and `fidelity(body: string): { serialized: string, isMarkdownNeeded: boolean }`

- [x] **Step 1: Remember the source of each block.** When a text is read, each top-level node is paired with the exact source it came from and the blank lines after it. `getMarkdown` writes that source for a node that is unchanged, and the writer's Markdown for any other. Between two unchanged neighbors that were neighbors in the source the original gap is kept, and anywhere else one blank line. ProseMirror's nodes are immutable, so an unchanged node can be recognized by identity, or by `eq` after an undo. The source is never read from pasted HTML. An unchanged text comes back byte for byte apart from trailing whitespace.
- [x] **Step 2: Keep front matter and HTML.** Front matter at the very start of a text, and each run of HTML tags in a block or in a line, become atoms that show their source with the `editor-hint` class and save it exactly. The Markdown between an opening and a closing tag stays editable. Pasted HTML never becomes such an atom, as `isKept` ensures for hints.
- [x] **Step 3: Keep the content of an edited block.** Code and paragraphs in a numbered list item keep their indent and none is dropped; the cause is `contentIndent` in `@tiptap/extension-list`. A linked image keeps its link, `[!NOTE]` and the other four alert markers are not escaped, and a code span keeps a leading space.
- [x] **Step 4: Judge fidelity by meaning.** `isMarkdownNeeded` is true when the unchanged text would not come back as it was, or when any block, sent through the writer, means something else than its source. Two texts mean the same when plain GitHub Flavored Markdown renders both to the same HTML, with whitespace between tags and the paragraphs of a loose list left out of the comparison. `serialized` stays the text that a save with no edit would write.
- [x] **Step 5: Extend the tests** in `web/tests/useEditorKit.test.js`: one word added to a text with front matter, an unpadded table and `<details>` changes one line; the list with two code blocks, a linked image and an alert keep their content when their own block is edited; undo gives the source back; content the editor cannot hold still needs the Markdown tab.
- [x] **Step 6: Measure** every page in `docs/wiki/` and every ticket in `docs/dev/`: which tab each opens on before and after the change, and what one added word changes in each block.
- [x] **Step 7: Run the frontend checks.**

  ```
  npm --prefix web run lint
  ```

  ```
  npm --prefix web test
  ```

- [x] **Step 8: Commit:** `fix(web): keep the Markdown of blocks the visual editor did not change`

### Testing

- [x] **Unit** · `web/tests/useEditorKit.test.js`, with the cases of Task 5.
- [x] **Feature** · N/A: the Manual measures the real pages.
- [x] **Verification** · Spec VP-8. Passed on 2026-12-29: all 55 wiki pages and all 297 tickets open on the Visual tab, and one added word in each of 10,957 blocks changed no other block and lost no content.

##### Manual *(covers VP-8)*

1. Run the measurement of Step 6 again on the committed code. Expect all 55 wiki pages on the Visual tab, and no ticket that moved to the Markdown tab.
2. In a scratch project on port 7794, give a ticket the text of `docs/wiki/work/releases.md` as its description. Open the description's editor, add one word in the first paragraph on the Visual tab and save. Expect the ticket's file to differ in that paragraph only.
3. Add a word inside the numbered list that holds the four Git commands, and save. Expect all four commands with their indent.
4. Look at the front matter and a `<details>` tag on the Visual tab in the light and the dark theme. Expect grey text that takes no typing.

## Phase 3: pages are edited on the board

The two tasks share files, so they are built one after the other.

### Task 3: Edit a page

**Kind:** peripheral: the rules on files are the server's.

**Breaking cases:** the editor's own save must never flash "This page changed on disk", although its event arrives before the answer to the request (targets a comparison made while a save is running); a page removed and written again by another editor within a second must end as changed or unchanged, never as deleted (targets a state that is set and never cleared).

**Files:**

- Create: `web/src/composables/useWikiEditing.js`, `web/src/composables/useWikiWrites.js`, `web/src/composables/useWikiEdit.js`, `web/src/composables/useWikiPageActions.js`, `web/src/composables/useWikiShortcuts.js`
- Create: `web/src/components/wiki/WikiPageEditor.vue`, `web/src/components/wiki/WikiPageActions.vue`, `web/src/components/icons/IconPanelBottom.vue`
- Modify: `web/src/api/wiki.js`, `web/src/composables/useWikiFile.js`, `web/src/composables/useEditSession.js`, `web/src/composables/useShortcutTable.js`
- Modify: `web/src/components/document/MarkdownEditor.vue`, `web/src/components/ticket/ConflictNotice.vue`, `web/src/components/wiki/WikiPage.vue`, `web/src/components/wiki/WikiPageArticle.vue`

**Interfaces:**

- Consumes: `useEditSession(source): { state, base, theirs, start, save, settled, keepMine, takeTheirs, copyMine, confirmDiscard, reload, finish }`, `useEditGuard(session, changed)`, `useWikiFile(path): { page, state, reload }`, `send(method, url, body)`
- Produces: `writePage(path: string, content: string, hash?: string): Promise<WikiPage & { hash: string, content: string }>`, `deletePage(path: string): Promise<null>`, `useWikiEditing(): { target: Ref<string>, edit: (path: string) => Promise<void>, leave: () => Promise<boolean>, register }`, where `leave` resolves whether the edit is closed or may be dropped

- [x] **Step 1: Add the API calls, the icon and the shortcut group.** The rows are `{ keys: ['E'], label: 'Edit the page', key: 'e', action: 'edit', write: true }` and `{ keys: ['N'], label: 'New page', key: 'n', action: 'newPage', write: true }`.
- [x] **Step 2: Pin the editor's bottom.** With `stickyFooter`, `MarkdownEditor` wraps its notice slot, its failure banner and its footer in one block with `position: sticky; bottom: 0`, the editor's surface color and a `z-index` under the toolbar's. The block keeps the frame's bottom corners. Without the prop the markup and the look are today's.
- [x] **Step 3: Add the `deleted` state to `ConflictNotice`:** the error banner with the title `${code} was deleted on disk` and the buttons Copy mine, Discard mine and Keep mine, which send `copy`, `discard` and `keep`.
- [x] **Step 4: Build `useWikiEdit`.** It runs one `useEditSession` for `target`, whose source reads the page that `useWikiFile(target)` holds, or an empty text with an empty hash for a sidebar or footer that does not exist. Opening follows `useBodyEditor.js`: import `useEditorKit.js` first, start the session, show the editor, focus it, and restore the scroll position. A sidebar or footer opens at the top.

  The file's state sets the session's, in one watcher over the file's `state` and `hash`:

  ```
  while an edit is open, on any change of the file:
    wait for the save in flight (session.settled)
    stop if the edit has closed
    file deleted                          -> 'deleted'
    file ready, state is 'conflict'       -> stay, unless it was 'deleted' before
    file ready, hash equals the base hash -> 'editing'
    file ready, any other hash            -> 'changed'
  ```

  A refused save whose error has an empty `hash` means the page is gone, so the state becomes `deleted`. Keep mine in that state saves with an empty hash, which creates the page. Discard mine closes the edit.
- [x] **Step 5: Close an edit.** After a save, `useWikiFile`'s `show` puts the saved page on screen before the editor closes, so the old text never appears for a moment. The toast is `Saved work/onboarding`, or `Created sidebar` for a page that did not exist. The focus goes to the page's heading through `focusHeading`. A refused save returns the cursor to the text, as `send` in `useBodyEditor.js` does. Moving to another page closes an unchanged edit, and `useEditGuard` asks about a changed one.
- [x] **Step 6: Put the editor in `WikiPage.vue`.** While an edit is open, the column shows `WikiPageEditor` in place of `WikiPageArticle` whatever `view` says, so a page deleted on disk keeps its editor. The outline is hidden and the footer page stays. The editor's `aria-label` is "Page", "Sidebar" or "Footer", and `ConflictNotice` gets the code "This page", "The sidebar" or "The footer".
- [x] **Step 7: Build `WikiPageActions`** at the top right of the article, floated as `.body-editor-edit` is, so a long heading wraps beside it. The pencil has the accessible name "Edit the page" and the title "Edit the page (E)". The menu, "More actions", lists Copy link, Copy file path, a divider, Edit sidebar and Edit footer. Nothing of it is drawn for a viewer without write access.
- [x] **Step 8: Run the E key** in `useWikiShortcuts`, which `WikiMainWindow.vue` calls. It is quiet with Ctrl, Cmd or Alt held, on a repeated key, while something is typed, while a dialog, a menu, the palette or the Pages sheet is open, and while a ticket is open over the page.
- [x] **Step 9: Check in Chrome** at 1440 px and 390 px, in Light, Dark, Retro Light and Retro Dark: hover, focus and the open menu; a page longer than the window, scrolled from top to end; the link box and the list of mentions over the pinned bar; every notice with Show changes open; E while the ticket drawer, the palette and the Pages sheet are open; no sideways scroll.
- [x] **Step 10: Run the frontend checks.**

  ```
  npm --prefix web run lint
  ```

  ```
  npm --prefix web test
  ```

- [x] **Step 11: Commit:** `feat(web): edit wiki pages on the board`

### Task 4: Create and delete pages

**Kind:** peripheral: the server checks every name and every removal again.

**Breaking cases:** Create pressed twice at once must create one page and show no refusal (targets a dialog that sends twice); New page pressed while another page has unsaved changes must ask about them before the dialog opens (targets a new file left behind by a move that was then refused).

**Files:**

- Create: `web/src/composables/useWikiPageName.js`, `web/src/composables/useWikiNewPage.js`
- Create: `web/src/components/wiki/WikiNewPageButton.vue`, `web/src/components/wiki/WikiNewPageModal.vue`
- Modify: `web/src/composables/useWikiWrites.js`, `web/src/composables/useWikiPageMenu.js`, `web/src/composables/useWikiPageActions.js`, `web/src/composables/useWikiShortcuts.js`
- Modify: `web/src/components/wiki/WikiMainWindow.vue`, `web/src/components/wiki/WikiPageMenu.vue`, `web/src/components/wiki/WikiPageMessage.vue`, `web/src/components/wiki/WikiPage.vue`

**Interfaces:**

- Consumes: `writePage(path: string, content: string, hash?: string)`, `deletePage(path: string)`, `useWikiEditing(): { target, edit, leave }`, `useWikiPages(): { pages, load, routeFor }`, `ask(options): Promise<boolean>`
- Produces: `useWikiPageName(): { problem: (name: string, pages: WikiPage[]) => string, tidy: (name: string) => string, headingOf: (path: string) => string, folderOf: (path: string) => string }`, `useWikiNewPage(): { isOpen, name, error, isBusy, open, close, submit }`, and `create(path: string): Promise<boolean>` and `remove(path: string): Promise<void>` from `useWikiWrites`

- [x] **Step 1: Add the name's rules** with the server's messages in the server's order: "Page name is required", "Page name has an empty folder name", "Page name has a character that is not allowed: ?", "Leave out .md", "Page already exists". The allowed characters are `/[\p{L}\p{M}\p{N} _.\-/]/u`. `headingOf('work/release-notes')` is "Release notes".
- [x] **Step 2: Create a page.** `create` writes `# ${headingOf(path)}` with no hash, waits for `load` of the page list, goes to the page's address, opens the editor on it and shows the toast `Created work/onboarding`. It resolves false on a refusal, which the dialog shows in its field and the other callers show as a toast.
- [x] **Step 3: Build the dialog and its button.** The title is "New page", the field "Name", required, with `hint` "Use / for folders, such as work/onboarding". It opens with the open page's folder, such as `work/`, and the cursor after it; on "Page not found" it takes the folder of the missing address. The first message appears once the user types or presses Create. The button is a plus icon with the accessible name "New page" at 760 px and narrower, and shows `N` in wider windows.
- [x] **Step 4: Add the other ways in.** "Page not found" gets a primary button "Create this page" before "Back to the wiki home". "No home page yet" and "No wiki pages yet" get "Create home page". A viewer without write access sees none.
- [x] **Step 5: Delete a page.** `remove` first asks about an unsaved edit of the same page through `leave`. It then asks with the title `Delete work/onboarding?`, the message `The file docs/wiki/work/onboarding.md is removed. Links to it stop working.`, the action "Delete" and `actionColor: 'error'`. Afterwards it shows the toast `Deleted work/onboarding`. When the page was the open one it goes to the wiki home and focuses its heading; otherwise the board stays, with the focus on the open page's heading.
- [x] **Step 6: Complete the menus.** A row's menu becomes Edit, Copy link, Copy file path, a divider and Delete, with `IconPencil`, `IconTrash2` and `danger: true`. The page's own menu ends with a divider and "Delete page". Neither offers it for `home`. On a phone, picking an item closes the Pages sheet first. The N key opens the dialog under the same conditions as E.
- [x] **Step 7: Check in Chrome** at 1440 px and 390 px, in Light, Dark, Retro Light and Retro Dark: the dialog empty, refused and busy; the focus after each dialog closes, by Escape, Cancel, Create and Delete; the row's menu by right click, by Shift+F10 and in the Pages sheet; N while the ticket drawer, the palette and the Pages sheet are open; a wiki with no pages and one with no home; a very long name; no sideways scroll.
- [x] **Step 8: Run the frontend checks.**

  ```
  npm --prefix web run lint
  ```

  ```
  npm --prefix web test
  ```

- [x] **Step 9: Commit:** `feat(web): create and delete wiki pages on the board`

### Testing

- [x] **Unit** · N/A: the project adds frontend tests only for tricky logic, and the server repeats every check. The existing suites stay green.
- [x] **Feature** · N/A: no browser test suite exists; the Manual covers the board.
- [x] **Verification** · Spec VP-3, VP-4, VP-5, VP-6 and VP-7. Passed on 2026-12-29 in headless Chrome, VP-7 with a viewer from another address. The final review's 16 findings and three of its second round were fixed and tested again.

##### Manual *(covers VP-3, VP-4, VP-5, VP-6, VP-7)*

The agent runs this with headless Chrome on a scratch project, on port 7794, with its own `XDG_CONFIG_HOME`.

1. Edit one word in a page of more than two screens and save with Ctrl+Enter. Expect `git diff` to show that line only.
2. With an edit open, append a line to the file in a terminal. Expect "This page changed on disk", and Show changes with the new line.
3. Press Save. Expect "This page changed since you started editing", and each of its three buttons to do what it says in three separate runs.
4. With an edit open, remove the file. Expect "This page was deleted on disk" and the text still there; Keep mine writes the file again.
5. Remove the file and write the same bytes again within a second. Expect the editor with no notice.
6. Save ten times in a row with a watcher on the page's notices. Expect none.
7. Create a page in one browser with a second one open. Expect it in the second tree within 2 seconds, and gone again after a delete.
8. Open the board through the machine's network address with `--host 0.0.0.0` and no `--allow-writes`. Expect no control for writing, and E and N to do nothing.
9. Load `/board` and compare the size of its first load with the 155 KB budget. Expect it within the budget.
10. Stop the server and the browser, and run `diskette forget` on the scratch project.

## User Testing Guide

*Rehearsed 2026-12-29: driven once, 1 step corrected and re-driven.*
*Needs you: nothing.*

### Setup

1. The agent leaves a demo board running at http://127.0.0.1:7798/wiki on the project `/tmp/diskette-demo`, with the build of this work installed as `diskette`. The demo is shared by all the wiki tickets of this sprint.

### Walkthrough *(covers VP-2, VP-3, VP-4, VP-5, VP-6)*

1. Open http://127.0.0.1:7798/wiki/work/onboarding. Expect a pencil and three dots at the top right of the text.
2. Press E. Expect the editor in place of the text, with Cancel and Save at the bottom of the window.
3. Scroll to the end of the page. Expect the toolbar and the two buttons to stay in view.
4. Add a word on the Visual tab and press Ctrl and Enter. Expect the page with your word, and the toast "Saved work/onboarding".
5. Press N. Expect the New page dialog with `work/` in its field.
6. Type `what?` after it. Expect "Page name has a character that is not allowed: ?".
7. Replace the name with `work/Reviews`. Expect "Page already exists".
8. Replace it with `work/2027 plans/first-week` and press Enter. Expect the editor on a page headed "First week", and the page in the tree.
9. Press Escape. Expect the new page.
10. Open http://127.0.0.1:7798/wiki/work/glossary-of-terms. Expect "Page not found" with Create this page.
11. Press Create this page. Expect the editor on "Glossary of terms".
12. Press Escape, then the three dots, then Edit sidebar. Expect the editor on the sidebar's text.
13. Add a line and press Save. Expect the page you came from, and your line in the sidebar.
14. Right-click Glossary of terms in the tree and choose Delete. Expect the question that names the file.
15. Press Delete. Expect the wiki home and the toast "Deleted work/glossary-of-terms".
16. Open Onboarding, press E and type a word. Then run this in a terminal, in any folder:

    ```
    diskette -C /tmp/diskette-demo wiki delete work/onboarding --yes
    ```

    Expect "This page was deleted on disk", with your text still in the editor.
17. Press Keep mine. Expect the page again, with your word.
18. Press F12, then Ctrl+Shift+M, set the width to 390, and press the pencil. Expect the same editor, with Cancel and Save at the bottom.

Renaming a page is DEV-0196 and its history DEV-0197, so neither can be tried yet.

### Cleanup

1. The agent stops the demo board and runs `diskette forget` on its project.
