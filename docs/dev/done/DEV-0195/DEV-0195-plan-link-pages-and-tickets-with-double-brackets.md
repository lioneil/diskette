# Link pages and tickets with double brackets

**Goal:** `[[...]]` links to pages and tickets work on the board, in the terminal, over MCP and in the published wiki.

**Architecture:** a new pure package `internal/wikilink` finds and resolves links for the server, the command line, MCP and the publisher. The board has the same rules in JavaScript: a small marked extension in the first load marks each link, and a module loaded on first use turns the marks into links. A shared fixture file holds both resolvers to the same answers.

**Tech stack:** Go standard library; Vue 3, marked 18.4.2 and TipTap 3.35.3 as pinned. No new dependency.

## Global constraints

- This work builds on the plan that creates, edits and deletes wiki pages being built: `useWikiNewPage` (its `open` may take a name), `useWikiPageName`, `useWikiEditing`, `useWikiWrites` and the `MarkdownEditor` changes. Read those files before Task 3 and follow their real signatures.
- A link is never resolved by guessing: name first, label second, no path form.
- The board's first load stays within 155 KB (`web/scripts/compress.mjs`). `useMarkdown.js` is in the first load: a local build holds it in the `useConfirmDialog` chunk, which `index.html` preloads, with about 5 KB of the budget left. It may gain only the syntax module and a few lines. The resolver and everything that needs data is loaded with `import()`.
- `diskette check` does not change.
- A viewer without write access gets no way to create a page.
- Tests: the shared fixture read by Go and JavaScript, and the Visual tab cases. Nothing else. Existing tests stay green.
- Test data and documentation use the key `ABC`.

## Code grounding

### Go

- Create: `internal/wikilink/wikilink.go`: `Find`, `Parse`, `Resolve`, `Slug`.
  - **Reuse:** `mdlink.Find` for the text of Markdown links and the code ranges of `internal/mdlink/mdlink.go` `codeRanges` (line 228). No existing unit reads double brackets.
  - **Events and docs:** a doc comment on every exported name.
  - **Tests:** `internal/wikilink/wikilink_test.go` with `testdata/cases.json`: the two resolvers must agree.
- Modify: `internal/mdlink/mdlink.go`: `codeRanges` becomes the exported `CodeRanges`.
  - **Shared defaults:** its callers `Title`, `Sections`, `Conflicted` and `Find`, all in this file.
- Create: `internal/domain/wikilinks.go`: `ResolveWikiLink` and the `links` of a page.
  - **Reuse:** `s.pagePaths` in `wiki.go`, `s.ix.Get` as `Service.Get` in `service.go:100` uses it, `s.cfg.Keys()` in `internal/config/config.go:104`.
- Modify: `internal/domain/wiki.go`: `WikiPage` (line 48) sets `Links` on the page it returns.
  - **Shared defaults:** `replacePage` and `CheckDeletePage` call `WikiPage` and ignore the new field. `readPage` leaves it nil, so a written page has no list.
- Modify: `internal/api/api.go`: the type `WikiLink`, and `Links []WikiLink` with the tag `json:"links,omitzero"` on `WikiContent` (line 240), so a page with no link gives `[]` and a written page omits the key. Go 1.26 has `omitzero`.
- Modify: `internal/httpserver/server.go` (routes at line 100) and `internal/httpserver/api.go`: `resolveWiki`.
  - **Reuse:** `s.read`, as `wikiPage` (`api.go:86`), which also refreshes the index.
- Modify: `internal/cli/wiki.go`: `wikiResolveCmd`, the usage line of `wikiCmd`, and `wikiShowCmd`.
  - **Reuse:** `wikiShowCmd` for the form, `completePage` for `--from`. Both commands use `a.fresh()`, as `wikiDeleteCmd` does, because a ticket is looked up in the index.
- Modify: `internal/mcpserver/server.go` and `tools.go`: `wiki_resolve` and the instructions (`server.go:20`).
  - **Reuse:** `wikiGet` in `tools.go` with its input type `pageInput`.
  - **Tests:** the tool names in `server_test.go:245` gain `wiki_resolve`.
- Modify: `scripts/wikipublish/main.go`: `read` (line 110) also returns every page path, and `relink` (line 187) rewrites the links.
  - **Reuse:** `wikilink.Find`, `Resolve` and `Slug`.

### Board

- Create: `web/src/composables/useWikiLinkSyntax.js`: the marked extension, `parse` and `slug`. In the first load.
  - **Reuse:** `markedHints` in `useHints.js` is the model for the extension. `slug` moves here from `useMarkdown.js:55`.
  - **Events and docs:** `@returns` on the composable.
- Create: `web/src/composables/useWikiLinkResolver.js`: the rules of resolving, pure.
  - **Reuse:** `useWikiPages().resolve` answers a `/wiki` address and `resolveLink` in `useMarkdownLinks.js` a relative path; neither looks up a file name. The name `useWikiLinks` is taken by the composable that gives the tickets root and page paths.
  - **Tests:** `web/tests/useWikiLinkResolver.test.js`, reading the Go fixture.
- Create: `web/src/composables/useWikiLinkRender.js`: the data and the drawing of the links. Loaded with `import()`.
  - **Reuse:** `useWikiPages` for the pages and their `routeFor`, `listTickets(undefined, true)` in `api/tickets.js:80`, `useMeta` for `keys` and `canWrite`.
  - **Composable state:** module-level `tickets`; one detached `effectScope` that reloads on `lastEvent` and `reloaded` of `useLiveUpdates` through `useDebounce`, as `wire` in `useWikiPages.js`.
- Create: `web/src/composables/useWikiNewPageLoad.js`: loads the New page dialog on first use.
  - **Reuse:** `useSettingsModalLoad.js`, the same shape without the loading component.
- Modify: `web/src/composables/useMarkdown.js`: the extension, the drawing step, the two kinds of press and the focus on a heading.
  - **Reuse:** `routeTo` (line 136) and `ticketLocation` (line 154) make the links.
  - **Shared defaults:** `slug` changes its module, with no change of behavior.
- Modify: `web/src/components/document/Markdown.vue`: the rule for `.markdown-wiki-link-missing`.
  - **Classes:** `markdown-wiki-link-missing`, named after the component as `markdown-mention` is; a search of `web/src` for `markdown-wiki` finds nothing.
- Modify: `web/src/composables/useWikiPageFocus.js`: `toHeading` (line 38) takes the address's heading.
- Modify: `web/src/App.vue` and `web/src/components/wiki/WikiMainWindow.vue`: the New page dialog is mounted once, in `App.vue`.
- Modify: `web/src/composables/useWikiEditing.js`: `edit` waits for an editor when none is mounted.
- Modify: `web/src/composables/useEditorKit.js`: the link as text in the reader, the writer and `fidelity`.
  - **Reuse:** the `HintText` mark, which already stops the writer from escaping.
  - **Shared defaults:** `getMarkdown` and `fidelity` keep their signatures. Descriptions, comments and wiki pages all gain the change.
  - **Tests:** `web/tests/useEditorKit.test.js`.
- Storage: none. Icons: none. Props: none added.
- Layers: server, API, CLI, MCP, board and the publisher change.

### Documents

- Create: `docs/wiki/guide/linking.md`.
- Modify: `docs/wiki/home.md`, `docs/wiki/sidebar.md`, `docs/wiki/guide/ai-agents-and-mcp.md` (the tables at lines 85 and 103), `README.md` (the feature line at 28 and the command table at 503), and `docs/wiki/guide/commands.md`, which `go run ./scripts/commandpage` writes.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-14 to AC-19, AC-27, AC-30 | VP-1, VP-3 | Task 1, Task 3, the two fixture tests |
| US-2 | AC-3, AC-4, AC-5 | VP-1, VP-3 | Task 1, Task 3 |
| US-3 | AC-6, AC-7, AC-8 | VP-3 | Task 3 |
| US-4 | AC-9 to AC-13 | VP-4 | Task 3 |
| US-5 | AC-20, AC-21, AC-22 | VP-5 | Task 4, `web/tests/useEditorKit.test.js` |
| US-6 | AC-23 to AC-27 | VP-1, VP-2 | Task 1, Task 2 |
| US-7 | AC-28, AC-29 | VP-6 | Task 2 |

## Phase 1: links resolve outside the board

A script or an agent can list and resolve links, and the published wiki holds none it cannot show.

### Task 1: The package, the domain and the fixture

**Kind:** core: every other part takes its answers.

**Breaking cases:** `[[Name]](x.md)` must stay the Markdown link it is (targets a link text eaten by the new syntax); `[[a-b]]` with pages `guide/A b` and `a-b` must pick by folder before path order (targets a comparison of raw names).

**Files:**

- Create: `internal/wikilink/wikilink.go`, `internal/wikilink/testdata/cases.json`, `internal/domain/wikilinks.go`
- Modify: `internal/mdlink/mdlink.go`, `internal/domain/wiki.go`, `internal/api/api.go`
- Test: `internal/wikilink/wikilink_test.go`

**Interfaces:**

```go
type Link struct {
	Start, End                   int // the offsets of the whole link, from [[ to after ]]
	Target, Name, Anchor, Label  string
}
func Parse(inner string) Link                 // inner is the text between the brackets
func Find(text string) []Link
type Result struct{ Kind, Page, Ticket string } // Kind: page, ticket, heading, missing-ticket, missing-page
func Resolve(name, from string, pages, keys []string, isTicket func(code string) bool) Result
func Slug(heading string) string
func (s *Service) ResolveWikiLink(inner, from string) (api.WikiLink, error)
```

`api.WikiLink` is `Target`, `Label` (omitempty), `Page` (omitempty), `Ticket` (omitempty), `Anchor` (omitempty) and `Found`. `Target` is the name with `#` and the heading as written. `Anchor` is the slug.

- [x] **Step 1: Parse.** The pattern is `\[\[([^\[\]\n]+)\]\]`. In the captured text `\|` becomes `|`. Cut at the first `|` into target and label, the target at the first `#` into name and heading, and trim the three.
- [x] **Step 2: Find.** Return each match in order, leaving out one that:

  - is inside `mdlink.CodeRanges` or the front matter, matched by `^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n?` at the start;
  - starts inside the `Open` to `Close` range of a link `mdlink.Find` returns;
  - follows `!` or an odd number of `\`, or is followed by `(`;
  - has an empty name and heading, or a name that holds `/`;
  - holds a `|` with no `\` before it on a line whose first character after spaces, tabs and `>` is `|`.

- [x] **Step 3: Resolve.** The key of a name is `strings.ToLower` of it with each space replaced by `-`. In order: empty name is `heading` with `Page` set to `from`; `isTicket(strings.ToUpper(name))` is `ticket`; the pages whose last part has the same key, ordered by (not in `from`'s folder, number of `/`, path) with the folder rule skipped when `from` is empty, give `page`; `^KEY-[0-9]+$` for one of `keys`, ignoring case, is `missing-ticket`; otherwise `missing-page`.
- [x] **Step 4: Slug.** Trim, lower case, drop every rune that is not a letter, a number, a space, `_` or `-`, and replace each run of white space with `-`.
- [x] **Step 5: The domain.** `ResolveWikiLink` reads the page paths, calls `Resolve` with `s.cfg.Keys()` and a lookup in the index, and fills `Found` for `page`, `ticket`, and a `heading` whose `from` is not empty. `WikiPage` sets `Links` to a non-nil slice with one entry per link of the content, from the page it read.
- [x] **Step 6: The fixture.** Two lists. `find`: `{"text", "links"}`, where `links` holds the inner text of each link found, with `\|` as `|`. `resolve`: `{"inner", "from", "pages", "tickets", "keys", "want": {"kind", "page", "ticket", "anchor", "label"}}`. Cases:

  - find: each of the four forms and `[[#Props]]`; two links on one line; inside a fence, a code span and an HTML comment; inside `[see [[x]]](y.md)`; `[[x]](y.md)`; `![[x]]`; `\[[x]]`; `[[a/b]]`; `[[]]`; `[[|x]]`; a table cell with `\|` and one without; `[[x\|y]]` in a paragraph.
  - resolve: case, space against hyphen, an underscore that does not match a space; the folder rule, the fewest folders and path order; from a ticket; a `README` by name and a folder's name that finds nothing; `home` and `sidebar`; a ticket in lower case; a page named like a code with and without that ticket; a missing ticket code and a code of an unknown key; a repeated heading `props-1`; a heading with punctuation; `[[#Props]]` with and without a page.

- [x] **Step 7: Run the tests, then break the folder rule once and watch the fixture fail, and restore it.**

  ```
  go test ./internal/wikilink/ ./internal/mdlink/ ./internal/domain/
  ```

- [x] **Step 8: Commit:** `feat: resolve double-bracket links to pages and tickets`

### Task 2: API, command line, MCP, publisher and documents

**Kind:** peripheral: each calls Task 1.

**Breaking cases:** `diskette wiki resolve ABC-0001` in a shell that has not refreshed the index must find a ticket just created (targets a stale index); publishing a page with `[[#Props]]` must give `[Props](#props)` (targets a heading link sent to another page).

**Files:**

- Modify: `internal/httpserver/server.go`, `internal/httpserver/api.go`, `internal/cli/wiki.go`, `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`, `scripts/wikipublish/main.go`
- Modify: `README.md`, `docs/wiki/home.md`, `docs/wiki/sidebar.md`, `docs/wiki/guide/ai-agents-and-mcp.md`, `docs/wiki/guide/commands.md`
- Create: `docs/wiki/guide/linking.md`
- Test: `internal/mcpserver/server_test.go`

**Interfaces:** consumes `ResolveWikiLink(inner, from)`; produces `GET /api/v1/wiki/resolve?name=&from=`, `diskette wiki resolve NAME [--from PAGE]` and the tool `wiki_resolve` with `name` and `from`.

- [x] **Step 1: The route.** `resolveWiki` answers `ResolveWikiLink(q.Get("name"), q.Get("from"))` through `s.read`.
- [x] **Step 2: The command.** Short text "Show what a double-bracket link opens". Long text: "NAME is what a link holds between its brackets, such as Components or Components#Props. --from is the page the link is on, which wins between pages of one name." It prints the page's path, with `#anchor` when there is one, or the ticket's code, or `No page or ticket is named NAME`, and exits 0. `--json` prints the `api.WikiLink`. The usage line of `wiki` becomes `wiki list|show|write|delete|resolve`. `wiki show` uses `a.fresh()`.
- [x] **Step 3: The tool.** Description: "Show what a double-bracket link such as [[Components]] or [[ABC-0001]] opens." The input descriptions are "the text between the brackets" and "the path of the page the link is on". The instructions gain: "A page links with [[Name]] or [[ABC-0001]]; wiki_get lists a page's links and wiki_resolve resolves one name." Add the tool to the test's list.
- [x] **Step 4: The publisher.** After the relative links are rewritten, replace each `wikilink.Find` match of that text, resolved with no keys and no tickets and with `from` set to the page's path. The text is the label, else the name, else the heading. A `page` result whose `docs/wiki/<page>.md` is in `names` becomes `[text](address)`, where the address is `wikiURL` for Home and `wikiURL + "/" + name` otherwise, with `#anchor` when set. A `heading` result becomes `[text](#anchor)`. Anything else becomes the text.
- [x] **Step 5: The documents.** `linking.md` has front matter `publish: true`, the title `# Linking pages`, and these parts: the forms in a table inside code spans (`[[Name]]`, `[[Name|label]]`, `[[Name#heading]]`, `[[#heading]]`, `[[ABC-0001]]`); how a name is found; the `\|` rule in a table, in a fenced block; missing links; and "Markdown links are the portable form: GitHub and VS Code show double brackets as text." A pipe inside a code span in a table of that page is written `\|`. Add `[Linking pages](guide/linking.md)` after Ticket files in the sidebar, and with the line "link pages and tickets by name." in the home page. Add `wiki_resolve` to both tables of the MCP guide. The README's wiki line says that pages also link with `[[Name]]`, and the `wiki` row becomes "Read, write, delete and resolve links in the wiki pages under `docs/wiki`". Then:

  ```
  go run ./scripts/commandpage
  ```

- [x] **Step 6: Run the tests.**

  ```
  go test ./...
  ```

- [x] **Step 7: Commit:** `feat: resolve wiki links from the command line, the API, MCP and the publisher`

### Testing

- [x] **Unit** · `internal/wikilink/wikilink_test.go` on the fixture.
- [x] **Feature** · the MCP tool list; the existing suites stay green.
- [x] **Verification** · Spec VP-2 and VP-6.

##### Manual *(covers VP-2, VP-6)*

In a scratch project with the key `ABC`, its own `XDG` folders, and the board on port 7798.

1. Create `coding/components.md` with `## Props`, `vue/components.md`, two tickets, and archive one.
2. Run `wiki resolve Components --from vue/home`. Expect `vue/components`; without `--from`, `coding/components`.
3. Run it for `components#Props`, both ticket codes, `ABC-9999` and `Nothing`. Expect the path with `#props`, each code, and the "No page or ticket" line twice.
4. Send the same names to `/api/v1/wiki/resolve` with curl and to `wiki_resolve` through `diskette mcp`. Expect the same answers.
5. Run `wiki show PAGE --json` on a page with three links. Expect three entries in `links`, and `[]` on a page with none.
6. Run `go run ./scripts/wikipublish` into an empty scratch folder from the repository root. Expect `_Sidebar.md` to list Linking pages, and `Linking-pages.md` to keep its examples in code.
7. In a copy of `docs/wiki` in the scratch folder, mark a page published that links to a published page, to an unpublished one and to `[[#Props]]`, and publish it. Expect a link, plain text and `(#props)`.

## Phase 2: links on the board

Both tasks can be tested in a browser on their own. Task 3 comes first because the guide shows its links.

### Task 3: Draw and follow the links

**Kind:** peripheral: the rules are held by the fixture.

**Breaking cases:** a heading `## See [[Components]]` must keep one anchor before and after its link resolves (targets an anchor made from the raw brackets); a ticket whose column is hidden must not be red (targets resolving from the board's own ticket list).

**Files:**

- Create: `web/src/composables/useWikiLinkSyntax.js`, `web/src/composables/useWikiLinkResolver.js`, `web/src/composables/useWikiLinkRender.js`, `web/src/composables/useWikiNewPageLoad.js`
- Modify: `web/src/composables/useMarkdown.js`, `web/src/composables/useWikiPageFocus.js`, `web/src/components/document/Markdown.vue`, `web/src/App.vue`, `web/src/components/wiki/WikiMainWindow.vue`
- Test: `web/tests/useWikiLinkResolver.test.js`

**Interfaces:**

- `useWikiLinkSyntax(): { markedWikiLinks, parse(inner): { name, heading, anchor, label }, slug(text): string }`
- `useWikiLinkResolver(): { resolve(name, from, pages, keys, isTicket): { kind, page, ticket } }`, with the kinds of the Go `Result`
- `useWikiLinkRender(): { signature: ComputedRef<string>, draw(frag, from, links): void, create(name): Promise<void> }`, where `links` is `{ page(a, path, anchor), ticket(a, code), heading(a, anchor) }`, three functions that `useMarkdown` gives

- [x] **Step 1: The extension.** An inline extension named `wikiLink`, with `start: (src) => src.search(/!?\[\[/)` and the pattern `^(!?)\[\[([^\[\]\n]+)\]\](?!\()`. With `!` it returns a token that renders the raw text, so the brackets after an image mark stay text. It returns nothing for a `/` in the name or an empty name and heading. The renderer gives `<span data-wiki-link="INNER">RAW</span>` with both escaped as `useHints` escapes. marked itself handles code, `\[` and table cells. `useMarkdown` adds it beside `markedHints`.
- [x] **Step 2: The resolver** follows Task 1's steps 1, 3 and 4. Its test runs both lists of the fixture: `find` renders each text with a `Marked` that has the extension, in a happy-dom element, and reads `[data-wiki-link]` elements that are not inside `a`, `code` or `pre`, with `\|` as `|`; `resolve` calls `parse` and `resolve`.
- [x] **Step 3: The slug of a heading.** `anchorHeadings` slugs a clone of the heading in which each `[data-wiki-link]` span, or drawn wiki link (marked with `data-wiki-text`, its label or name), holds that text.
- [x] **Step 4: Draw.** After `wrapTables` and before `markMentions`, when the fragment holds `[data-wiki-link]`: without the render module, start `import('@/composables/useWikiLinkRender.js')` and leave the spans; with it, call `draw`. A module-level `shallowRef` holds the module, and the watch in `useMarkdown` gains its `signature` for a text that holds links, so a text repaints when the module or its data arrives. `draw` first turns a span inside `a`, `code` or `pre` back into text. It draws nothing until `useWikiPages().state` is `ready` or `empty` (calling `load()` when nothing has), the meta is there, and, for a name shaped like `^[A-Za-z][A-Za-z0-9]*-\d+$`, the tickets have loaded. A failed load leaves the text.
- [x] **Step 5: Each kind.**

  | Kind | Text | Result |
  |---|---|---|
  | page | label, else name | `links.page` |
  | ticket | label, else `CODE title` | `links.ticket`, which also sets `data-ticket` in a wiki page |
  | heading | label, else heading | `links.heading`, which sets `data-jump` |
  | missing-page | label, else name | `class="markdown-wiki-link-missing"`, `href` of `routeFor` of the folder and name, the title and `aria-description` of the spec, and `data-wiki-new` for a writer or `data-wiki-inert` for a reader |
  | missing-ticket | label, else name | the same class, `href="/board/CODE"`, title "Ticket not found", `data-wiki-inert` |

  The folder is `useWikiPageName().folderOf` of the page in `from`, matched by `^docs/wiki/(.+)\.md$`, and empty otherwise. `from` is that page path for `resolve` too.
- [x] **Step 6: Presses.** In `onClick`, `data-wiki-inert` and `data-wiki-new` call `preventDefault`, and the second calls `create(name)`. A `data-jump` press also focuses the heading with `tabIndex = -1` and `preventScroll`.
- [x] **Step 7: Focus on another page.** `toHeading` in `useWikiPageFocus` takes `[data-anchor]` of the address's hash when the page has it, else the `h1`.
- [x] **Step 8: The dialog on every view.** `useWikiNewPageLoad` gives `WikiNewPageModal` as an async component and a module-level `isWanted`. `App.vue` renders it with `v-if`, and `WikiMainWindow` no longer mounts it. `create` sets `isWanted`, waits for the dialog to mount, then calls `useWikiNewPage().open(name)`. `name` is the folder and the name. `open(given)` in `useWikiNewPage.js:59` puts exactly the given name in the field. `WikiNewPageButton` and the N key keep calling `open()` and also need the dialog mounted, so the loading is where `open` is called, or `App.vue` renders the dialog while the overlay `wiki-page` is active.

  Create from a ticket drawer has no `WikiPage` mounted when `edit(path)` in `useWikiEditing.js:13` runs after the move, so `registered` is null and the edit would be dropped without a word. `edit` then keeps the path until an editor registers, which opens it once; a path that is still waiting is dropped when `router.push` was refused or another page opens. When a guard refuses the move, the new page exists, the toast says so, and the reader stays where they were.
- [x] **Step 9: The style,** in `Markdown.vue`:

  ```
  .markdown :deep(.markdown-wiki-link-missing)
    color: var(--error)
    text-decoration: underline dashed
  ```

- [x] **Step 10: Check in Chrome** at 1440 px and 390 px, in Light, Dark, Retro Light and Retro Dark: hover and focus of a found and a missing link; the title under a real pointer (`document.elementFromPoint`); contrast of the missing color; Enter on each kind; a missing link pressed inside the ticket drawer and the document drawer, then Tab inside the dialog, Escape, and where the focus goes; a long label in a paragraph, a table and the sidebar; no sideways scroll.
- [x] **Step 11: Run the checks.** The build must print an initial size within 155 KB. Break the folder rule once, watch the JavaScript fixture test fail, restore it.

  ```
  npm --prefix web run lint
  ```

  ```
  npm --prefix web test
  ```

  ```
  npm --prefix web run build
  ```

- [x] **Step 12: Commit:** `feat(web): follow double-bracket links to pages and tickets`

### Task 4: Keep the links on the Visual tab

**Kind:** core: it decides whether a save changes the text.

**Breaking cases:** a table cell `[[a\|b]]` edited in another cell must come back with its `\` (targets a writer that unescapes); `[[my_page]]` in an edited list item must gain no backslash (targets the underscore escape).

**Files:**

- Modify: `web/src/composables/useEditorKit.js`
- Test: `web/tests/useEditorKit.test.js`

**Interfaces:** `createEditor` and `fidelity` keep their signatures.

- [x] **Step 1: Read a link as text.** An extension `wikiLinkText` with an inline `markdownTokenizer`, `start: (src) => src.indexOf('[[')` and `^\[\[[^\[\]\n]+\]\](?!\()`, whose `parseMarkdown` returns `{ type: 'text', text: token.raw }`. The backslashes stay in the document and show on the Visual tab. In a table cell marked has already removed the `\` before the pipe, and the table writer adds it back.
- [x] **Step 2: Write it unescaped.** In `writtenAsText`, return a `codeBlock` as it is, and after the children are mapped split each text node that has no `code` or `hintText` mark at `/\[\[[^\[\]\n]+\]\]/g`, giving each match the `hintText` mark. Text typed into the editor passes here too.
- [x] **Step 3: Fidelity.** `isMarkdownNeeded` is also true when the body matches `/^[ \t>]*\|.*\[\[[^\[\]\n]*(?<!\\)\|[^\[\]\n]*\]\]/m`.
- [x] **Step 4: Tests.** One word added to a paragraph, a list item, a numbered list item, a heading, a quote and a table that each hold `[[Name]]`, `[[Name|label]]` (`\|` in the table), `[[Name#Some Heading]]` and `[[my_page]]` changes nothing else in them; `[[a\|b]]` in a paragraph keeps its backslash; `[[Name]](x.md)` stays a link; a typed link in a table cell gets `\|`; the unescaped pipe in a table needs the Markdown tab. Break step 2 once and watch them fail, then restore it.

  ```
  npm --prefix web test
  ```

- [x] **Step 5: Commit:** `fix(web): keep double-bracket links as written on the Visual tab`

### Testing

- [x] **Unit** · `web/tests/useWikiLinkResolver.test.js` on the fixture, and the cases of Task 4 in `web/tests/useEditorKit.test.js`.
- [x] **Feature** · N/A: no browser test suite; the Manual covers the board.
- [x] **Verification** · Spec VP-1, VP-3, VP-4 and VP-5.

##### Manual *(covers VP-3, VP-4, VP-5)*

The scratch project of Phase 1, on port 7798, in headless Chrome.

1. Put every form in a page, the sidebar, the footer, a description, a comment and a document. Expect the stated text and target for each, and the code forms as text.
2. With a page and then a drawer open, create and delete the linked page from a terminal, and retitle the linked ticket. Expect each link to follow without a reload.
3. Press a missing link on a page in a folder, then one in a ticket. Expect the folder and the name, then the name alone. Press Escape and expect the focus on the link. Press Create and expect the editor on the new page.
4. Open the board over the network address without `--allow-writes`. Expect the title "Page not found" and a press that does nothing.
5. Add one word to each block of a page with links on the Visual tab and save. Expect `git diff` to show the words only.
6. Stop the server and the browser, and run `diskette forget` on the project.

## User Testing Guide

*Rehearsed 2026-12-29: driven once, 5 steps corrected and re-driven.*
*Needs you: nothing.*

### Setup

1. The agent leaves a demo board at http://127.0.0.1:7798 on the project `/tmp/diskette-demo`, with the build of this work installed as `diskette`. The demo is shared by all the wiki tickets of this sprint and has the key `ABC`. For this guide it holds the tickets `ABC-0001` "Ship the linking guide" and `ABC-0002` "Retire the old notes" (archived), and these pages: `coding/components.md` with a `## Props` heading, `coding/vue/components.md`, `work/onboarding.md` with the links below, a sidebar with `[[Onboarding]]`, and a footer with `[[ABC-0001]]`. `ABC-0001`'s description links `[[Components]]` and `[[Release notes]]`.

### Walkthrough *(covers VP-2, VP-3, VP-4, VP-5)*

1. Open http://127.0.0.1:7798/wiki/work/onboarding. Expect the links "Components", "the props", "the guide", "ABC-0001 Ship the linking guide" and "ABC-0002 Retire the old notes", and "Release notes" in red with a dashed underline.
2. Press "Components". Expect the page `coding/components`, the one with the fewest folders.
3. Go back and press "the props". Expect the same page scrolled to Props.
4. Go back and press "ABC-0001 Ship the linking guide". Expect the ticket in the drawer over the page.
5. In the drawer, press "Release notes". Expect the New page dialog with `Release notes` in its field.
6. Press Escape. Expect the focus back on the red link.
7. Close the drawer and press "Release notes" on the page. Expect `work/Release notes` in the field.
8. Press Enter. Expect the editor on the new page.
9. Press Escape, then press Onboarding in the sidebar. Expect "Release notes" as a normal link.
10. Press E. In the Who to ask table, click after "calendar" in the second row, type a word, and press Ctrl and Enter. Expect the page with your word, and the toast "Saved work/onboarding".
11. Press E, then press the Markdown button (`</>`) at the right of the toolbar. Expect every `[[...]]` as before, with `\|` in the table. Press Escape.
12. In a terminal, in any folder, run:

    ```
    diskette -C /tmp/diskette-demo wiki resolve "Components#Props" --from coding/vue/components
    ```

    Expect `coding/vue/components#props`.
13. Right-click Release notes under Work in the tree, choose Delete, and press Delete. Expect "Release notes" on Onboarding in red again.

Renaming a page with its links rewritten is DEV-0196, and listing who links to a page is DEV-0199.

### Cleanup

1. The demo stays until all the wiki tickets are reviewed. The agent then stops its board and runs `diskette forget` on it.
