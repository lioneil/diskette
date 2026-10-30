# Web board editing: Implementation Plan

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes.

**Code:** DEV-0016 · **Date:** 2026-10-30 · **Spec:** [DEV-0016-spec-web-board-editing-drag-and-drop-moves-ticket-and-comment.md](DEV-0016-spec-web-board-editing-drag-and-drop-moves-ticket-and-comment.md)

**Goal:** Make the web board edit tickets: create, edit every field and the body, move by drag and drop and from the keyboard, link, unlink, add a document, archive and delete, through a versioned `/api/v1` JSON API with hash-checked saves, a 409 that returns the current file, and a write guard that keeps other devices read-only unless the person serving allows writes.

**Architecture:** Three phases. Phase 1 builds a clickable static mockup of every editing element from DEV-0004's mockup and ends with the user's approval. Phase 2, which does not wait on the mockup, moves every JSON route under `/api/v1/`, adds the write routes in a new `internal/httpserver/writes.go` over the existing domain calls (`Create`, `Update`, `Move`, `Link`, `Unlink`, `Doc`, `Archive`, `Remove`), each through one `write` helper that refreshes, locks, writes and refreshes again so the change is announced on `/api/v1/events`, plus `Column` on `domain.NewTicket`, `diskette new --column`, MCP `column`, the remote-address write guard with `serve --allow-writes`, and `can_write` and `doc_kinds` on `Meta`. Phase 3 starts only after the Phase 1 approval box is ticked and builds the Vue side: a versioned client, an optimistic store, two pure composables under Vitest (the drop position and the editor fidelity check), TipTap as a lazily loaded chunk, SortableJS on the lanes, and the drawer's controls, modals, menu and conflict notices, with markup and styles taken from the approved mockup.

**Tech stack:** Go 1.26, `net/http` method patterns, `encoding/json` with `DisallowUnknownFields` and `http.MaxBytesReader`, `github.com/spf13/cobra`, `github.com/modelcontextprotocol/go-sdk`, `github.com/rogpeppe/go-internal/testscript`. Node 22 through nvm, Vue 3.5.44, Vite 8.3.4, and new exact pins checked to be at least two weeks old on 2026-10-30: `@tiptap/core`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-table`, `@tiptap/extension-list` and `@tiptap/markdown` at 3.32.0 (published 2026-10-13), `sortablejs` 1.15.7 (2026-02-11), dev `vitest` 5.0.4 (2026-10-12) and `happy-dom` 21.0.1 (2026-10-12). No new Go dependencies.

## Global constraints

- Repo: `/storage/development/lioneil/diskette`, branch `feature/DEV-0016-web-board-editing` (exists and is checked out). The repo's git config already commits as `John Lioneil Dionisio <john.dionisio1@gmail.com>`, so a plain `git commit -m "<subject>"` is right.
- Commit messages are a Conventional Commits subject line only: no body, no trailer of any kind, no `Co-Authored-By`, no "Generated with", no AI attribution.
- Source files, comments, test names, fixtures and commit messages that touch source never mention ticket codes such as DEV-0016, phases, tasks, acceptance criteria, VP numbers, the spec, the plan, or `docs/dev` paths. Go fixture projects use the key `ABC`. A commit whose diff is only the mockup or this plan may name the ticket.
- No em dashes or en dashes anywhere: code, comments, docs, fixtures, mockup, commit messages. Web source and comments use US spelling (`neighbor`, `serialized`): cspell runs `en-US` over `web/src`.
- The ticket board is diskette. Build it with `cd /storage/development/lioneil/diskette && go build -o dist/ ./cmd/diskette` and run ticket commands as `./dist/diskette ...` from the repo root, for example `./dist/diskette move DEV-0016 review`.
- Manual checks never touch this repo's own tickets. They run in a scratch repo under `/tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board/` and serve on port 7701.
- Go tests: TDD, happy paths plus a test where it guards a real invariant, real temp directories and real SQLite, no mocks. `httptest.NewRequest` gives a request the remote address `192.0.2.1:1234`, which is not loopback, so a test of a write sets `r.RemoteAddr` itself.
- Web tests: Vitest covers exactly two composables, `useDropPosition` and `useEditorKit`, under `web/tests/`. Everything else in the UI is proven in the browser.
- Before every commit: `gofmt -l .` prints nothing, `go vet ./...` exits 0 and the package's tests pass. A commit that changes `web/` also passes `npm --prefix web run lint`, `npm --prefix web test` (once Vitest exists) and `npm --prefix web run build`, whose last line reads `initial JavaScript: N KB gzipped (budget 150 KB)` with N at most 150. Before the last code commit, `go test -count=1 ./...` passes.
- API errors are `{"error":{"code","message","hint"}}` with the status from the `fail` kind: `validation` 422, `not_found` 404, `conflict` 409, `lock_busy` 503, `internal` 500. Added here: a body the decoder refuses is 400 with code `validation`; a `PATCH` without `expected_hash` is 428 with code `validation`; a refused write from another device is 403 with code `forbidden`; a 409 from a ticket write adds `hash` and `content`, the ticket file's current hash and full text.
- The web code follows the house style guide that ESLint enforces (`/storage/development/lioneil/coding.wiki/`): `src/` holds only `api/`, `composables/useX.js` (one named export, `useX`), `directives/`, `pages/`, `layouts/` and `components/<folder>/PascalCase.vue`; there is no `lib/`. Only composables and `api/` import from `@/api/`. A component's `<script setup>` is wiring only (imports, macros, composable calls, `ref`/`computed`), template handlers are a method reference or one call, and native `button`, `input`, `select` and `textarea` appear only under `components/controls/`. Icons are Lucide SVGs copied verbatim, one `components/icons/IconName.vue` each, with `aria-hidden="true"` and `currentColor`.
- Node 22 is on `PATH` after `source ~/.nvm/nvm.sh`. npm 10.9.3 can crash on `npm install`; add `--legacy-peer-deps`. `npm ci` from the lockfile is fine.
- **Phase 3 starts only after the box `Approved by the user on YYYY-MM-DD` at the end of Phase 1 is ticked with a date.** Phase 2 does not wait for it.

## Code grounding

- Modify: `internal/domain/create.go:21-95`: `NewTicket.Column`; `Create` checks the column, writes into it, and stamps `resolved` in a resolved column.
- Modify: `internal/domain/docs.go`: add `DocKinds`, the sorted kinds of every ticket's documents.
- Test: `internal/domain/domain_test.go`: `TestCreateInAColumnPutsTheTicketAtTheBottomOfItsLane`, `TestDocKindsListsTheKindsOfEveryTicketsDocuments`.
- Modify: `internal/api/api.go:32-40, 138-147`: `Error.Hash`, `Error.Content`; `Meta.DocKinds`, `Meta.CanWrite`.
- Modify: `internal/httpserver/server.go:20-108`: the `writes` field, `AllowWrites`, the `/api/v1` routes, the write guard in `ServeHTTP`, `writing`, `canWrite`.
- Modify: `internal/httpserver/api.go:12-26`: `meta` fills `DocKinds` and `CanWrite`.
- Create: `internal/httpserver/writes.go`: request shapes, `decodeBody`, `write`, `ticketFile` and the handlers `create`, `edit`, `move`, `link`, `unlink`, `doc`, `remove`.
- Create: `internal/httpserver/writes_test.go`: the write routes, the CLI contract for writes, 400/404/409/422/428, the guard, the announced event.
- Modify: `internal/httpserver/server_test.go:34-44, 105-130`, `api_test.go`, `events_test.go`, `assets_test.go`, `internal/cli/serve_test.go`: paths under `/api/v1/`, the loopback remote address in `get`, `can_write` and `doc_kinds` in the meta test, the unversioned 404.
- Modify: `internal/cli/new.go:11-49`: `--column`. `internal/cli/serve.go:50-167`: `--allow-writes`, `editWarning`, `announce` with the second warning.
- Modify: `internal/mcpserver/tools.go:57-68, 116-120`, `internal/mcpserver/server.go:37`: `column` on `ticket_create`. Test: `internal/mcpserver/server_test.go`.
- Create: `cmd/diskette/testdata/column.txtar`: `diskette new --column` end to end.
- Modify: `web/src/api/client.js`, `web/src/api/meta.js`, `web/src/api/events.js`, `web/src/api/tickets.js`: `/api/v1` paths, `send`, the write calls. Create: `web/src/api/sprints.js`.
- Create: `web/src/composables/useDropPosition.js`, `useHints.js`, `useEditorKit.js` (Vitest), `useTicketWrites.js` (the optimistic store), `useSprints.js`, `useConfirm.js`, `useAnnounce.js`, `useTicketFields.js`, `useEditSession.js`, `useTitleEdit.js`, `useBodyEditor.js`, `useLaneSortable.js`, `useCardMoves.js`, `useNewTicket.js`, `useAddLink.js`, `useAddDocument.js`, `useTicketActions.js`.
- Modify: `web/src/composables/useMarkdown.js` (hints in the rendered view), `web/src/styles/app.css` (the `.dk-hint` rule), `web/src/composables/useLiveUpdates.js` (`lastEvent`), `useMeta.js` (`canWrite`), `useFocusTrap.js` and `useDropMenu.js` (a menu inside a trapped panel), `useBoardLoad.js` (preload the editor), `useTicketPanel.js` (the store for the open ticket).
- Create: `web/src/components/controls/TextField.vue`, `TextArea.vue`, `ConfirmDialog.vue`; `web/src/components/shells/LiveRegion.vue`; `web/src/components/ticket/TicketTitle.vue`, `BodyEditor.vue`, `ConflictNotice.vue`, `TicketMenu.vue`, `AddDocumentModal.vue`; `web/src/components/board/NewTicketModal.vue`; the Lucide icons the approved mockup uses.
- Modify: `web/src/components/ticket/ItemDetail.vue`, `TicketMeta.vue`, `TicketLinks.vue`; `web/src/components/board/KanbanBoard.vue`, `KanbanColumn.vue`, `KanbanCard.vue`; `web/src/App.vue`.
- Modify: `web/package.json`, `web/package-lock.json`, `web/vite.config.js`, `web/.prettierignore`, `web/cspell.json`, `.github/workflows/ci.yml`.
- Create: `web/tests/useDropPosition.test.js`, `web/tests/useHints.test.js`, `web/tests/useEditorKit.test.js`, `web/tests/fixtures/plain.md`, `table.md`, `tasks.md`, `template-feature.md`, `template-bug.md`, `template-task.md`.
- Create: `docs/dev/review/DEV-0016/progress/mockup/` (copied from `docs/dev/done/DEV-0004/progress/mockup/`) with `styles/editing.css` and `editor.js` added.

Reuse and confidence:

- Writes call the domain methods the CLI and MCP already call (`internal/domain/create.go:29`, `update.go:21`, `move.go:18`, `links.go:16, 49`, `docs.go:24`, `move.go:155, 158`). Rejected: any HTTP-side file handling, which would drift from the CLI's files.
- `write` mirrors `read` (`internal/httpserver/server.go:111-124`): refresh, take `s.mu`, run, answer, then refresh again so `publish` (`events.go:119`) announces the change before the response is written. Rejected: leaving the announcement to the one-second `Watch`, which adds up to a second of lag to every board.
- The guard reuses `bare` (`server.go:93`) on `r.RemoteAddr` and is in `ServeHTTP` beside the Host and Origin guards. Rejected: a per-handler check, which a new route could forget.
- The 409 body adds `hash` and `content` to `api.Error` with `omitempty`, so every other envelope prints as before. `content` is the whole ticket file, the bytes the hash is of. Rejected: a second envelope type, which `writeError` and the client would both have to branch on.
- `Column` on `NewTicket` reuses `checkColumn` (`validate.go:40`) and the resolved stamp of `prepareRelocate` (`move.go:98-103`). A new ticket has no `order`, and `index.less` (`internal/index/index.go:417-430`) puts unordered tickets after ordered ones by code, so the new, highest code is at the bottom of its lane. Rejected: writing an `order`, which would renumber the lane.
- `doc_kinds` reuses `docsOf` (`docs.go:141`), which `Tickets` already calls per ticket (`list.go:44`). Rejected: one `GET /tickets/{code}` per ticket from the browser, and a fixed list, which cannot show the project's own kinds.
- The contract test for writes runs the same operation through the API in one project and through `cli.Execute` in a twin and compares the files without their time stamps, mirroring `TestTheAPIReturnsWhatTheCLIPrints` (`internal/httpserver/api_test.go:29-77`). Rejected: one shared project, where the CLI and the API would race on codes and stamps.
- Pure logic lives in composables because the style guide bans `lib/` and makes pure logic shared by two composables a composable of its own (`coding.wiki/Composables.md`, "Pure logic is a private function in the composable's file"). `useDropPosition` is shared by drag and drop and the keyboard moves; `useEditorKit` is the one file that imports TipTap, so a dynamic `import()` of it is TipTap's whole chunk. Rejected: `web/src/lib/`, which `local/folder-structure` reports.
- The optimistic store mirrors the module-level refs of `useBoard` (`web/src/composables/useBoard.js:20-35`) and changes `tickets` in place, so the board, the palette and the drawer all see one copy. Rejected: Pinia, a dependency for one array.
- Field menus reuse `DropMenu.vue` and `useDropMenu.js`, which already lead a row with an avatar that the tick replaces. Modals reuse `Modal.vue` and `useOverlay.js`. Search in Add link reuses `useTicketSearch.js`. Copying reuses `useCopy().copy`.
- TipTap round trips Markdown through `@tiptap/markdown` (`contentType: 'markdown'`, `editor.getMarkdown()`), checked on 2026-10-30 under Vitest 5.0.4 and happy-dom 21.0.1. On its own it drops `<!-- -->` comments, escapes a template's `<placeholders>` to `&lt;...&gt;`, takes `<link or reference>` for a `<link>` element and escapes the `[ ]` of a numbered criterion to `\[ \]`. A `hint` inline atom with its own marked tokenizer (inline for any comment or placeholder, block for a comment alone on its line) keeps each of these exactly, so the feature, bug and task templates, a plain body and a task list all come back byte for byte after trailing whitespace is trimmed; an unpadded table is padded and opens on the Markdown tab. The block tokenizer gives an explicit `start` because the one `@tiptap/markdown` builds when `start` is missing creates a second marked lexer, which empties every other paragraph. Rejected: a block node, which a list item cannot hold first, and the bug template puts its hints in list items. The build puts the editor in `useEditorKit-<hash>.js` (154 KB gzipped) and leaves the initial JavaScript at 66 KB.
- The rendered view shows the same hints through marked extensions in `useHints.js` that turn each comment and placeholder into `<span class="dk-hint">` holding its words as escaped text, before DOMPurify runs as today; DOMPurify's defaults already allow `span` and `class`, so its configuration is unchanged. The extensions live on a `new Marked(...)` instance in `useMarkdown.js`, apart from the copy of marked inside `@tiptap/markdown`. Rejected: a regular expression over the text before marked, which would also rewrite comments inside code.

Decisions taken while planning, for the user to see:

- **`doc_kinds` on `Meta`.** The Add document modal lists "the document kinds other tickets in the project use", and no route in the spec returns them. `GET /api/v1/meta` gains `doc_kinds`, a sorted array, read when the board loads and on reconnect.
- **Template guidance is kept and shown.** At the user's request, the editor and the drawer show a template's `<!-- -->` comments as greyed hints and the editor saves them back unchanged, so a template body opens on the visual tab. The same atom also keeps the templates' `<placeholders>` (shown greyed, without the brackets) and the `[ ]` of the feature template's numbered criteria, since without them the feature and bug templates still could not round trip. Only a body TipTap reshapes, such as an unpadded table, opens on the Markdown tab.
- **The no-handle warning.** When other devices can write and this clone has no handle, the second warning reads `devices on your network can edit tickets, and the tickets they create have no reporter`.
- **A cross-lane drop under another sort** goes to the bottom of the target lane, since the lane on screen is not in manual order.
- **Points cannot be cleared**, because `domain.Edit` has no way to remove the field (`update.go:83-85`); an empty Points field restores the old value.
- **Show changes** expands the version on disk, rendered, under the notice; **Reload** replaces the draft with it, after a confirm when the draft differs from the text the edit started with.

---

## Phase 1: Mockups (gated)

A clickable static mockup of every editing element, built from DEV-0004's mockup so it matches the board, served from the mockup folder and reviewed by the user. It is independent of the server and of Vue. The phase ends with the user's approval, recorded with a date; no Vue UI work in Phase 3 starts before that.

Every task in this phase works in `/storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup/` and opens the mockup at http://127.0.0.1:7701/ from a static server started with `python3 -m http.server 7701 --bind 127.0.0.1 --directory /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup` (a module script cannot load from `file://`). DEV-0004's mockup is plain ES2020 in `app.js` with data in `data.js`, renders the board with `renderBoard()` (`app.js:313`), cards with `cardHtml()` (`app.js:300`), the drawer with `renderDrawer()` (`app.js:788`), field menus through `PICKS`, `pickBtn()` and `openPick()` (`app.js:689-737`), toasts with `toast(msg, kind)` (`app.js:52`), and lists "Mockup:" commands in the palette (`app.js:570`). New behaviour goes into `app.js` next to the code it extends; every new CSS rule goes into the new `styles/editing.css`, on Gesso tokens only and with the `dk-` prefix, so Phase 3 can lift it whole.

### Task 1: Copy the read-only mockup and add the editing scaffolding

**Files:**
- Create: `docs/dev/review/DEV-0016/progress/mockup/` (copy of `docs/dev/done/DEV-0004/progress/mockup/`)
- Create: `docs/dev/review/DEV-0016/progress/mockup/styles/editing.css`, `docs/dev/review/DEV-0016/progress/mockup/editor.js`
- Modify: the copied `index.html`, `app.js`, `data.js`

- [x] **Step 1: Copy.** `mkdir -p /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress && cp -r /storage/development/lioneil/diskette/docs/dev/done/DEV-0004/progress/mockup /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/`. The relative `REPO_UP = '../../../../../../'` in `app.js` still reaches the repo root, since both folders are six levels down.
- [x] **Step 2: Load the libraries.** In `index.html`, after `<link rel="stylesheet" href="styles/app.css" />` add `<link rel="stylesheet" href="styles/editing.css" />`. Before `<script src="data.js"></script>` add `<script src="https://cdn.jsdelivr.net/npm/sortablejs@1.15.7/Sortable.min.js"></script>`, and after `<script src="app.js"></script>` add `<script type="module" src="editor.js"></script>`.
- [x] **Step 3: The TipTap loader.** Create `editor.js`. esm.sh serves each package with its dependencies as shared absolute paths, so `@tiptap/pm` is loaded once:

```js
// The description editor for the mockup: TipTap 3.32.0 from esm.sh, reading and writing Markdown, with a template's
// comments, placeholders and written checkboxes kept as greyed hints that save back exactly as written.
import { Editor, Extension, Node } from 'https://esm.sh/@tiptap/core@3.32.0';
import StarterKit from 'https://esm.sh/@tiptap/starter-kit@3.32.0';
import { TableKit } from 'https://esm.sh/@tiptap/extension-table@3.32.0';
import { TaskItem, TaskList } from 'https://esm.sh/@tiptap/extension-list@3.32.0';
import { Markdown } from 'https://esm.sh/@tiptap/markdown@3.32.0';

const COMMENT = '<!--[\\s\\S]*?-->';
const PLACEHOLDER = '<(?![a-z][a-z0-9+.-]*:)(?!(?:b|i|u|s|em|strong|code|kbd|sub|sup|mark|small|del|ins|span|br)>)[a-z][^<>=@\\n]*>';
const KEPT = new RegExp(`^(?:${COMMENT}|${PLACEHOLDER})|^\\[[ xX]\\](?= )`, 'i');
const LINE = new RegExp(`^ {0,3}(${COMMENT})[ \\t]*(?:\\n+|$)`);
const NEXT_LINE = new RegExp(`\\n {0,3}${COMMENT}[ \\t]*(?:\\n|$)`);
const shown = (raw) => (raw.startsWith('[') ? raw : (raw.startsWith('<!--') ? raw.slice(4, -3) : raw.slice(1, -1)).trim());

const Hint = Node.create({
  name: 'hint',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ raw: { default: '<!-- -->' } }),
  renderHTML: ({ node }) => ['span', { class: 'dk-hint', 'data-raw': node.attrs.raw }, shown(node.attrs.raw)],
  markdownTokenizer: {
    name: 'hint',
    level: 'inline',
    start: (src) => src.indexOf('<'),
    tokenize: (src) => (KEPT.test(src) ? { type: 'hint', raw: KEPT.exec(src)[0] } : undefined),
  },
  parseMarkdown: (token) => ({ type: 'hint', attrs: { raw: token.raw } }),
  renderMarkdown: (node) => node.attrs.raw,
});

const HintLine = Extension.create({
  name: 'hintLine',
  markdownTokenizer: {
    name: 'hintLine',
    level: 'block',
    start: (src) => (NEXT_LINE.test(src) ? src.search(NEXT_LINE) + 1 : -1),
    tokenize: (src) => (LINE.test(src) ? { type: 'hintLine', raw: LINE.exec(src)[0], text: LINE.exec(src)[1] } : undefined),
  },
  parseMarkdown: (token) => ({ type: 'paragraph', content: [{ type: 'hint', attrs: { raw: token.text } }] }),
});

const extensions = () => [
  StarterKit.configure({ link: { openOnClick: false } }),
  TableKit,
  TaskList,
  TaskItem.configure({ nested: true }),
  Hint,
  HintLine,
  Markdown,
];
const trimEnd = (text) => text.replace(/\s+$/, '');
const createEditor = (text, element = null) =>
  new Editor({ element, extensions: extensions(), content: text, contentType: 'markdown' });

function fidelity(body) {
  const editor = createEditor(body);
  const serialized = editor.getMarkdown();
  editor.destroy();
  return { serialized, needsMarkdown: trimEnd(serialized) !== trimEnd(body) };
}

window.DKEditor = { createEditor, fidelity };
window.dispatchEvent(new Event('dk-editor-ready'));
```

The `Hint` node and the `HintLine` extension are the same as the board's in `web/src/composables/useEditorKit.js` and `useHints.js`, in one file for the mockup. A template's `<!-- ... -->` comments, its `<placeholders>` and the `[ ]` of its numbered criteria each become an inline atom that shows its words greyed and saves back exactly what was written; a comment alone on its line is a paragraph holding one. Without them, TipTap 3.32.0 drops the comments and escapes the rest (`&lt;`, `\[`), so a new ticket would open on the Markdown tab.

- [x] **Step 4: Data for every case.** DEV-0004's `data.js` has tickets DEV-0001 to DEV-0017 in backlog, in-progress and done, one active sprint `Sprint 1`, and `PICKS.priority` in `app.js` lists only High, Medium and Low. In `data.js`: set `meta.canWrite = true`; add `{ handle: 'ada', name: 'Ada Lovelace', kind: 'person' }` to `team`; add the planned sprint `{ id: 2, name: 'Sprint 2', state: 'planned', start: '2026-11-10', end: '2026-11-23' }`; set `meta.docKinds = ['design', 'plan', 'spec']`; and add five `todo` tickets with `order` 1 to 5 through the file's `T()` helper: `T('DEV-0018', 'todo', 'Cache the config', 'feature', 'High', { order: 1, body: <the text of internal/domain/templates/feature.md>, docs: [<a design document shaped like the existing doc entries>] })`, `T('DEV-0019', 'todo', 'Fix the parser', 'bug', 'Medium', { order: 2, body: '| A | B |\n|---|---|\n| 1 | 2 |\n' })`, `T('DEV-0020', 'todo', 'Write the docs', 'task', 'Low', { order: 3, body: '- [ ] one\n- [x] two\n' })`, `T('DEV-0021', 'todo', 'Fix the logger', 'bug', 'Low', { order: 4, body: 'Logs lose their last line.\n\nFlush before exit.\n' })` and `T('DEV-0022', 'todo', 'Ship the release', 'feature', 'Medium', { order: 5 })`. A type filter of feature and task then shows DEV-0018, DEV-0020 and DEV-0022 and hides the two bugs. In `app.js`, make `PICKS.priority.values` return `['Highest', 'High', 'Medium', 'Low', 'Lowest']`.
- [x] **Step 5: Mockup switches.** Append to the palette list in `app.js:570`: `Mockup: open as another device (read-only)` (toggles `meta.canWrite` and re-renders), `Mockup: change this ticket on disk` (marks the open ticket changed, which shows the changed-on-disk notice over an open title or body edit), `Mockup: make the next save conflict` (the next title or body save answers as a 409), and `Mockup: make the next change fail` (the next field change is refused with the toast `priority "Hihg" is not valid`, and the old value is shown again).
- [x] **Step 6: Check.** Start the static server: `python3 -m http.server 7701 --bind 127.0.0.1 --directory /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup`. Open http://127.0.0.1:7701/ in Chrome. Expect DEV-0004's board unchanged, the DevTools console free of errors, and `window.DKEditor` defined in the console once `dk-editor-ready` has fired.
- [x] **Step 7: Commit.** `git add docs/dev/review/DEV-0016/progress/mockup && git commit -m "docs: start the DEV-0016 editing mockup from the read-only board"`.

### Task 2: Drawer fields and the inline title

**Files:**
- Modify: `docs/dev/review/DEV-0016/progress/mockup/app.js` (`PICKS`, `openPick`, `renderDrawer`), `styles/editing.css`

- [x] **Step 1: The four dropdowns.** Keep DEV-0004's `PICKS` dropdowns for Type (feature, task, bug, epic), Priority (the five priorities), Column (the non-hidden columns) and Assignee (each team member, then Unassigned): borderless until hovered, the value's glyph in the fixed `dk-slot`, and in the Assignee menu the chosen person's avatar replaced by the tick. Each choice changes the card and the drawer at once, then shows a toast in the words of the change: `DEV-0016 is now a bug`, `DEV-0016 priority set to High`, `Moved DEV-0016 to review`, `DEV-0016 assigned to ada`, `DEV-0016 unassigned`.
- [x] **Step 2: The inline controls.** In `renderDrawer()` replace the static Points, Due, Labels, Sprint and Parent rows with controls of the same borderless kind, each row shown even when empty: Points, a number field that saves on Enter or leaving it with a whole number of zero or more and restores the old value when emptied (`DEV-0016 set to 5 points`); Due, a date field where clearing it removes the date (`DEV-0016 due 2026-11-02`, `DEV-0016 has no due date`); Labels, the chips with a remove button each and an "Add label" field that adds on Enter (`Labels of DEV-0016 set to perf, ui`); Sprint, a dropdown of the active and planned sprints and "No sprint" (`DEV-0016 added to Sprint 2`, `DEV-0016 taken out of its sprint`); Parent, shown for a non-epic, a dropdown of the epics (DEV-0001 and DEV-0002 in the data) by code and title and "No parent" (`DEV-0016 parent set to DEV-0001`, `DEV-0016 has no parent`).
- [x] **Step 3: A failed change.** With `Mockup: make the next change fail` chosen, a change shows its new value, then the old value again and a warning toast `priority "Hihg" is not valid`.
- [x] **Step 4: The inline title.** The drawer title is a borderless button inside the `h2.kd-title`. Click or Enter turns it into a text field with the text selected. Enter or leaving the field saves (`Renamed DEV-0016`); Escape restores the old title and leaves the field; an empty title stays in the field with the message `A ticket needs a title` under it, and nothing is saved.
- [x] **Step 5: Check.** With the static server running (`python3 -m http.server 7701 --bind 127.0.0.1 --directory /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup`), open http://127.0.0.1:7701/#/board/DEV-0004. Tab from the close button through every field; each opens or edits from the keyboard (Enter or Space opens a menu, arrows move, Enter picks, Escape closes the menu only). Expect each toast above and the card on the board updating with the drawer.
- [x] **Step 6: Commit.** `git add docs/dev/review/DEV-0016/progress/mockup && git commit -m "docs: mock the editable drawer fields and title"`.

### Task 3: The description editor

**Files:**
- Modify: `docs/dev/review/DEV-0016/progress/mockup/app.js` (`inline()` and the `renderDrawer` body section), `styles/editing.css`

- [x] **Step 1: Hints in the rendered body.** In `app.js`'s `inline(text, base)` (`app.js:129` in DEV-0004's copy), set each comment and placeholder aside the way code spans are, right after the code spans and before `esc(t)`:

```js
    const hints = [];
    t = t.replace(/<!--([\s\S]*?)-->|<([a-z][^<>=@\n]*)>/gi, (m, comment, placeholder) => {
      hints.push((comment ?? placeholder).trim());
      return '\u0001' + (hints.length - 1) + '\u0001';
    });
```

and put them back as hints at the end, chained after the line that puts the code spans back:

```js
      .replace(/\u0001(\d+)\u0001/g, (m, n) => `<span class="dk-hint">${esc(hints[+n])}</span>`);
```

A comment alone on its line is then a paragraph holding one hint. In `styles/editing.css` add the one hint rule the drawer and the editor share: `.dk-hint { color: var(--text-dim); font-style: italic; }`, plus `.ProseMirror .dk-hint.ProseMirror-selectednode { outline: var(--focus-width) solid var(--accent); border-radius: var(--radius-sm); }` so a selected hint shows it is selected; Backspace or Delete removes it. Opening DEV-0018 shows its section guidance as greyed lines under each heading and its `<placeholders>` greyed inline.
- [x] **Step 2: Open the editor.** Clicking the rendered body (anywhere but a link), or an **Edit description** button at the end of the body section reachable with Tab, replaces the body with the editor at the same scroll position of `.drawer-body`. The editor runs `window.DKEditor.fidelity(body)`. When `needsMarkdown` is false it opens on the **Visual** tab, a TipTap editor from `window.DKEditor.createEditor(body, element)`. When it is true the bar `Some formatting here can't be edited visually` shows above the editor and it opens on the **Markdown** tab, a plain textarea of the source; the Visual tab stays available with the bar shown. The two tabs are a `role="tablist"`. There is no formatting toolbar: TipTap's Markdown input rules (`**`, `#`, `- [ ]`) and shortcuts format text.
- [x] **Step 3: Save and discard.** Ctrl+Enter (Cmd+Enter on a Mac), or focus leaving the editor area, saves and closes it with the toast `Saved the description of DEV-0016`. A body the user did not change closes without a toast and without a save. Escape closes it at once when nothing changed, and otherwise opens the confirm `Discard your changes?` with **Discard** and **Keep editing**.
- [x] **Step 4: Check every body.** With the static server running (`python3 -m http.server 7701 --bind 127.0.0.1 --directory /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup`), open http://127.0.0.1:7701/#/board/DEV-0021 (plain body): the Visual tab, no bar. Open DEV-0018 (feature template): its hints show greyed in the rendered body, and the editor opens on the Visual tab, no bar, with the same greyed hints; click one hint and press Backspace: it is gone. Open DEV-0020 (task list): the Visual tab, no bar. Open DEV-0019 (table): the bar and the Markdown tab, the only one of the four. In each, press Escape without typing: it closes with no toast.
- [x] **Step 5: Commit.** `git add docs/dev/review/DEV-0016/progress/mockup && git commit -m "docs: mock the description editor and the template hints"`.

### Task 4: Drag and drop, keyboard moves and the lane's New ticket

**Files:**
- Modify: `docs/dev/review/DEV-0016/progress/mockup/app.js` (`renderBoard`, `cardHtml`, the board's keydown handler at `app.js:384`), `index.html`, `styles/editing.css`

- [x] **Step 1: Drag and drop.** After each `renderBoard()`, destroy the previous `Sortable` instances and create one per `.kcol-body` with `Sortable.create(el, { group: 'dk-lanes', draggable: '.kcard', animation: 150, delay: 150, delayOnTouchOnly: true, ghostClass: 'dk-ghost', chosenClass: 'dk-chosen', dragClass: 'dk-drag', onEnd })`. Style the three states in `editing.css`. In `onEnd`, read the visible card before and after the dropped one, put the dropped element back with `e.item.remove(); e.from.insertBefore(e.item, e.from.children[e.oldIndex] ?? null)`, change the data and re-render. Under the Manual sort a drop reorders and moves; under any other sort a drop into another lane moves the card to the bottom of that lane, and a drop inside its own lane puts it back with the info toast `Switch to Manual order to reorder`. The position counts the cards a filter hides, with this function in `app.js` (the same function Phase 3 puts in `web/src/composables/useDropPosition.js`), where `lane` is every code of the target lane in manual order and `after` or `before` is the visible card next to the drop:

```js
function dropPosition(lane, code, { after = null, before = null } = {}) {
  const others = lane.filter((c) => c !== code);
  if (after !== null && others.includes(after)) return others.indexOf(after) + 1;
  if (before !== null && others.includes(before)) return others.indexOf(before);
  return others.length;
}
```

- [x] **Step 2: Keyboard moves.** With a card focused, Alt+Up and Alt+Down move it one visible place in its lane under the Manual sort (under another sort they announce `Switch to Manual order to reorder`), and Alt+Left and Alt+Right move it to the bottom of the next lane on screen. Each move keeps the focus on the card and is announced in the existing `#live-msg` region: `DEV-0016 moved to position 2 of 5 in Todo`, `DEV-0016 moved to Review`. Add both to the shortcuts list in `index.html` (`Move the focused card`: Alt plus an arrow).
- [x] **Step 3: The New ticket button.** Each lane's `section.kcol` gains, after `.kcol-body` and outside its scrolling area, a full-width ghost button **New ticket** with a plus glyph (Lucide `plus`), always visible at the lane's bottom.
- [x] **Step 4: The New ticket modal.** The button opens a modal at once with the focus in **Title**, then **Type** (feature preselected), **Priority** (Medium), **Assignee** (Unassigned), **Points** (empty) and **Sprint** (No sprint), each reachable with Tab, then **Create** and **Cancel**. Enter in any field creates; Escape closes. An empty title shows `A ticket needs a title` and creates nothing. Creating adds the card at the bottom of that lane with the type's template body, shows the toast `Created DEV-0023` (one past DEV-0022, the highest code in `data.js`), closes the modal and opens the new ticket in the drawer.
- [x] **Step 5: Check.** Apply the type filter feature and task on the board at http://127.0.0.1:7701/ (static server: `python3 -m http.server 7701 --bind 127.0.0.1 --directory /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup`). The Todo lane shows DEV-0018, DEV-0020 and DEV-0022. Drag DEV-0022 between DEV-0018 and DEV-0020, clear the filter, and expect the lane DEV-0018, DEV-0022, DEV-0019, DEV-0020, DEV-0021: the hidden bugs keep their places. Repeat the move with Alt+Down and hear or read the announcement in `#live-msg`. Open the New ticket modal in Review and create `Try the modal` with Tab and Enter only.
- [x] **Step 6: Commit.** `git add docs/dev/review/DEV-0016/progress/mockup && git commit -m "docs: mock drag and drop, keyboard moves and new tickets"`.

### Task 5: Links, documents and the header menu

**Files:**
- Modify: `docs/dev/review/DEV-0016/progress/mockup/app.js` (`renderDrawer` links, documents and header), `styles/editing.css`

- [x] **Step 1: Add link and remove.** The Links section is always shown and ends with **Add link**: a kind menu (blocks, relates to, duplicates) and a search field that lists tickets matching the code or title as the palette does, Enter or a click linking (`Linked DEV-0016 to DEV-0004`). Each link row gains a remove button (Lucide `x`, label `Remove the link to DEV-0004`) that unlinks it (`Unlinked DEV-0016 and DEV-0004`); a blocked-by row removes the link from the other ticket.
- [x] **Step 2: Add document.** The Documents section is always shown and ends with **Add document**, which opens a modal listing, as a `role="listbox"`, the kinds in `meta.docKinds` this ticket lacks with spec and plan always offered, and a field **New kind** that takes one lowercase word (`^[a-z][a-z0-9]*$`, never `ticket` or `comment`; anything else shows `Use one lowercase word, such as design`). Arrow keys move between kinds, Enter picks. The new document shows as a section headed with the ticket's title (`Added a design to DEV-0016`).
- [x] **Step 3: The header menu.** The drawer head gains a menu button (Lucide `ellipsis`, label `More actions`) before the close button, with **Archive** (Lucide `archive`) and **Delete permanently** (Lucide `trash-2`). Archive asks `Archive DEV-0016?` / `It moves to the archived column, hidden from the board.` with **Archive** and **Cancel**, then closes the drawer (`Archived DEV-0016`). Delete asks `Delete DEV-0016 permanently?` / `This removes the ticket's folder with its documents and comments.` with a field `Type DEV-0016 to confirm`, and its **Delete** button stays disabled until the field holds the code exactly (`Deleted DEV-0016`).
- [x] **Step 4: Check.** At http://127.0.0.1:7701/#/board/DEV-0004 (static server: `python3 -m http.server 7701 --bind 127.0.0.1 --directory /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup`), add and remove a link, add a design document from the keyboard, archive one ticket and delete another, each from the keyboard alone.
- [x] **Step 5: Commit.** `git add docs/dev/review/DEV-0016/progress/mockup && git commit -m "docs: mock links, documents, archive and delete"`.

### Task 6: Notices and the read-only board

**Files:**
- Modify: `docs/dev/review/DEV-0016/progress/mockup/app.js`, `styles/editing.css`

- [x] **Step 1: Changed on disk.** With a title or body edit open, `Mockup: change this ticket on disk` shows a warning callout above the field: `DEV-0004 changed on disk`, with **Show changes** (expands the version on disk, rendered, under the notice) and **Reload** (replaces the draft with that version, after the confirm `Replace your edit with the version on disk?` when the draft changed). The edit stays open.
- [x] **Step 2: The 409.** With `Mockup: make the next save conflict` chosen, saving the title or body keeps the edit open and shows an error callout above it: `DEV-0004 changed since you started editing`, with **Keep mine** (saves the draft over the new version, `Saved the description of DEV-0004`), **Take theirs** (closes the edit and shows the version on disk) and **Copy mine** (copies the draft, `Copied your edit`, then shows the version on disk).
- [x] **Step 3: The read-only board.** With `Mockup: open as another device (read-only)` chosen: no New ticket buttons, cards cannot be dragged and Alt+arrows do nothing, the fields render as DEV-0004's static rows, the title and body are plain text, Add link, the remove buttons, Add document and the header menu are gone, and the app bar shows a `Read-only` badge whose tooltip reads `Only the machine serving this board can change tickets`.
- [x] **Step 4: Check at both widths.** In Chrome DevTools' device toolbar, check every element of this phase (the field menus and inline controls, the title, the description editor, drag and drop, the New ticket button and modal, Add link, Add document, the header menu and confirms, the notices and the read-only board) at 1440 and at 390 pixels wide: no sideways page scroll at 390, the modals fit the screen, and the drawer is a sheet with its menu reachable.
- [x] **Step 5: Commit.** `git add docs/dev/review/DEV-0016/progress/mockup && git commit -m "docs: mock the conflict notices and the read-only board"`.

### Task 7: Review and approval

**Files:**
- Modify: this plan (this task's approval box)

- [x] **Step 1: Hand the mockup to the user.** Start the static server: `python3 -m http.server 7701 --bind 127.0.0.1 --directory /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup`, and give the user http://127.0.0.1:7701/ with the four `Mockup:` palette commands (Ctrl+Shift+P): `Mockup: open as another device (read-only)`, `Mockup: change this ticket on disk`, `Mockup: make the next save conflict`, `Mockup: make the next change fail`.
- [x] **Step 2: The user reviews it** at 1440 and 390 pixels wide. Each change they ask for is made in the mockup, committed with `git commit -m "docs: <what changed> in the DEV-0016 mockup"`, and shown again until they approve.
- [x] **Approved by the user on 2026-10-30.** Approved after one round of changes: the description is clickable like the title with no Edit description button, the editor has a Lucide toolbar and an icon-only Visual and Markdown switch, Save and Cancel at its bottom right with no key hints, leaving the editor does not save, and every dialog right-aligns its buttons with the main action right-most.

### Testing

- [x] **Unit** · N/A: a static mockup with no build has no units to test.
- [x] **Feature** · N/A: the mockup has no server; Phase 2 and Phase 3 test the real behaviour.
- [x] **Verification** · Spec VP-7, first half: the approval of the mockup is recorded in this plan with a date before Phase 3 starts. The comparison of the built board with the mockup is in Phase 3.

##### Manual *(covers VP-7, the approval)*

1. Start the static server: `python3 -m http.server 7701 --bind 127.0.0.1 --directory /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup`.
2. Open http://127.0.0.1:7701/#/board/DEV-0004 in Chrome. Expect the board with the drawer open and no console errors.
3. Change Priority to High from the keyboard. Expect the toast `DEV-0004 priority set to High` and the card's priority changed.
4. Click the title, type `Mock title`, press Enter. Expect `Renamed DEV-0004`.
5. Open http://127.0.0.1:7701/#/board/DEV-0018. Expect its section guidance as greyed hint lines in the rendered body. Click the body. Expect the Visual tab with no bar and the same greyed hints. Open DEV-0019 and click its body. Expect the bar `Some formatting here can't be edited visually` and the Markdown tab.
6. Filter the board to the types feature and task, drag DEV-0022 between DEV-0018 and DEV-0020, clear the filter. Expect the Todo lane DEV-0018, DEV-0022, DEV-0019, DEV-0020, DEV-0021.
7. Open the New ticket modal in Review, type a title, press Enter. Expect the new card at the bottom of Review and the drawer open on it.
8. Run `Mockup: open as another device (read-only)` from the palette. Expect no New ticket buttons, no menus and the `Read-only` badge.
9. Expect the box `Approved by the user on YYYY-MM-DD` in this phase ticked with a date.
10. Cleanup: stop the static server with Ctrl+C.

---
## Phase 2: Server

The versioned API with every write, the write guard, `--column` on `new` and MCP, and `--allow-writes` on `serve`. It ships and is tested on its own with `go test`, `curl` and the CLI, and it does not wait on the mockup. The SPA's three read calls move to `/api/v1` here so the board keeps working.

### Task 8: A ticket can start in any column

**Files:**
- Modify: `internal/domain/create.go:21-95`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `(*Service).checkColumn(value string) error` (`validate.go:40`, a `fail.Validation` `column "X" is not valid` with a "did you mean" hint), `(*config.Config).IsResolved(name string) bool`, `(*store.Doc).SetTime(key, value string)`, and in tests `setup(t *testing.T) *Service` (clock fixed at `2026-10-27T14:02:00+08:00`), `read(t *testing.T, s *Service, rel string) string`, `(*Service).Move(code, column string, pos *int) (api.Ticket, error)`, `(*Service).List(q index.Query) ([]api.Ticket, error)`.
- Produces: `domain.NewTicket.Column string`; `(*Service).Create(in NewTicket) (api.Ticket, error)` writes into `in.Column`, or the first column when it is empty.

- [x] **Step 1: Write the failing test.** Append to `internal/domain/domain_test.go` (its imports already hold `slices`, `strings`, `fail` and `index`):

```go
func TestCreateInAColumnPutsTheTicketAtTheBottomOfItsLane(t *testing.T) {
	s := setup(t)
	for _, title := range []string{"Cache the config", "Fix the parser"} {
		if _, err := s.Create(NewTicket{Title: title, Column: "todo"}); err != nil {
			t.Fatal(err)
		}
	}
	top := 0
	if _, err := s.Move("ABC-0002", "todo", &top); err != nil {
		t.Fatal(err)
	}
	third, err := s.Create(NewTicket{Title: "Write the docs", Column: "todo"})
	if err != nil {
		t.Fatal(err)
	}
	if third.Column != "todo" || third.Path != "docs/dev/todo/ABC-0003/ABC-0003-ticket-write-the-docs.md" {
		t.Fatalf("got %+v", third)
	}
	lane, err := s.List(index.Query{Columns: []string{"todo"}})
	if err != nil {
		t.Fatal(err)
	}
	var codes []string
	for _, l := range lane {
		codes = append(codes, l.Code)
	}
	if !slices.Equal(codes, []string{"ABC-0002", "ABC-0001", "ABC-0003"}) {
		t.Errorf("lane %v", codes)
	}
	done, err := s.Create(NewTicket{Title: "Ship it", Column: "done"})
	if err != nil {
		t.Fatal(err)
	}
	if file := read(t, s, done.Path); !strings.Contains(file, "resolved: 2026-10-27T14:02:00+08:00\n") {
		t.Errorf("not stamped resolved:\n%s", file)
	}
	_, err = s.Create(NewTicket{Title: "Lost", Column: "doing"})
	if f := fail.As(err); err == nil || f.Kind != fail.Validation || f.Message != `column "doing" is not valid` || f.Hint != "did you mean done?" {
		t.Errorf("unknown column: %v (hint %q)", err, f.Hint)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `cd /storage/development/lioneil/diskette && go test ./internal/domain/ -run TestCreateInAColumn` fails to compile: `unknown field Column in struct literal of type NewTicket`.
- [x] **Step 3: Implement.** In `internal/domain/create.go`, replace the `NewTicket` type and the comment above `Create` with:

```go
// NewTicket is a ticket to create. Body, when not blank, replaces the type's template. Column, when set, is the
// column the ticket starts in instead of the first.
type NewTicket struct {
	Title, Type, Priority, Assignee, Due, Parent, Sprint, Column, Body string
	Points                                                             *int
	Labels                                                             []string
}

// Create mints the next code and writes the ticket at the bottom of its column's lane, with the body from its type's
// template. A ticket that starts in a resolved column is stamped resolved.
```

After `if in.Priority == "" { in.Priority = "Medium" }` add:

```go
	if in.Column == "" {
		in.Column = s.cfg.Workflow.Columns[0]
	}
```

Add `s.checkColumn(in.Column)` as the last argument of the `first(...)` call. After `d.SetTime("updated", now)` add:

```go
		if s.cfg.IsResolved(in.Column) {
			d.SetTime("resolved", now)
		}
```

and change `dir := filepath.Join(s.cfg.TicketsDir(), s.cfg.Workflow.Columns[0], code)` to `dir := filepath.Join(s.cfg.TicketsDir(), in.Column, code)`.

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/domain/` → `ok`.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add internal/domain && git commit -m "feat(domain): create a ticket in any column"`.

### Task 9: `new --column` and the MCP `column`

**Files:**
- Modify: `internal/cli/new.go:11-49`, `internal/mcpserver/tools.go:57-68, 116-120`, `internal/mcpserver/server.go:37`
- Create: `cmd/diskette/testdata/column.txtar`
- Test: `internal/mcpserver/server_test.go`

**Interfaces:**
- Consumes: `domain.NewTicket.Column string`; in MCP tests `connect(t *testing.T) (*domain.Service, *mcp.ClientSession)`, `call(t, cs, name string, args any) (any, bool)`, `errorCode(v any) string`.
- Produces: `diskette new "Title" --column NAME`; the `ticket_create` tool's `column` argument.

- [x] **Step 1: Write the failing script.** Create `cmd/diskette/testdata/column.txtar`:

```
# new --column starts a ticket in that column, at the bottom of its lane
exec git init -q
exec git config user.email ada@example.com
exec git config user.name 'Ada Lovelace'
diskette init --key ABC
diskette new 'Cache the config' --column todo
stdout '^ABC-0001\tdocs/dev/todo/ABC-0001/ABC-0001-ticket-cache-the-config.md$'
diskette new 'Fix the parser' --column todo
diskette move ABC-0002 todo --index 0
diskette new 'Write the docs' --column todo
diskette list status=todo
stdout '(?s)ABC-0002.*ABC-0001.*ABC-0003'

# a resolved column stamps the ticket resolved
diskette new 'Ship it' --column done
grep '^resolved: ' docs/dev/done/ABC-0004/ABC-0004-ticket-ship-it.md

# an unknown column is refused with the nearest one
! diskette new 'Lost' --column doing
stderr 'column "doing" is not valid'
stderr 'did you mean done\?'
! exists docs/dev/doing
```

and append to `internal/mcpserver/server_test.go`:

```go
func TestCreateStartsInTheColumnItNames(t *testing.T) {
	_, cs := connect(t)
	got, isError := call(t, cs, "ticket_create", map[string]any{"title": "Fix the parser", "column": "todo"})
	if m, _ := got.(map[string]any); isError || m["column"] != "todo" || m["path"] != "docs/dev/todo/ABC-0001/ABC-0001-ticket-fix-the-parser.md" {
		t.Errorf("create in todo: %v", got)
	}
	if got, isError := call(t, cs, "ticket_create", map[string]any{"title": "Lost", "column": "doing"}); !isError || errorCode(got) != "validation" {
		t.Errorf("unknown column: %v", got)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./cmd/diskette/ -run TestScripts/column` fails at `diskette new 'Cache the config' --column todo` with `unknown flag: --column`; `go test ./internal/mcpserver/ -run TestCreateStartsInTheColumnItNames` fails with `create in todo: map[...column:backlog...]`.
- [x] **Step 3: Implement.** In `internal/cli/new.go`, change `Short` to `"Create a ticket in the first column, or the one --column names"` and after the `--label` flag add:

```go
	f.StringVar(&in.Column, "column", "", "the column to start in, at the bottom of its lane (default the first)")
```

In `internal/mcpserver/tools.go`, add as the last field of `createInput`:

```go
	Column   string   `json:"column,omitempty" jsonschema:"the workflow column to start in, at the bottom of its lane; the first when left out"`
```

and pass it in `ticketCreate`: `h.svc.Create(domain.NewTicket{Title: in.Title, Type: in.Type, Priority: in.Priority, Assignee: in.Assignee, Due: in.Due, Parent: in.Parent, Sprint: in.Sprint, Column: in.Column, Body: in.Body, Points: in.Points, Labels: in.Labels})`. In `internal/mcpserver/server.go:37`, change the tool's description to `"Create a ticket in the first column, or the one column names, with you as its reporter."`.
- [x] **Step 4: Run them, watch them pass.** `gofmt -w internal && go test ./cmd/diskette/ ./internal/mcpserver/ ./internal/cli/` → `ok` three times.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add internal cmd && git commit -m "feat: start a new ticket in a chosen column from the CLI and MCP"`.

### Task 10: The reads move to `/api/v1`

**Files:**
- Modify: `internal/httpserver/server.go:53-58`, `internal/httpserver/api.go:50`
- Modify: `internal/httpserver/server_test.go:124-130`, `api_test.go`, `events_test.go`, `assets_test.go`, `internal/cli/serve_test.go`
- Modify: `web/src/api/meta.js`, `web/src/api/tickets.js`, `web/src/api/events.js`

**Interfaces:**
- Consumes: `get(h http.Handler, target string, header ...string) *httptest.ResponseRecorder` (`server_test.go:35`).
- Produces: `GET /api/v1/meta`, `GET /api/v1/tickets`, `GET /api/v1/tickets/{code}`, `GET /api/v1/sprints`, `GET /api/v1/events`; every other path under `/api/` is the JSON 404 `{"error":{"code":"not_found","message":"no route <METHOD> <PATH>"}}`.

- [x] **Step 1: Write the failing test.** Replace `TestAnUnknownAPIPathIsNotFound` in `internal/httpserver/server_test.go` with:

```go
func TestAnUnknownAPIPathIsNotFound(t *testing.T) {
	_, h := open(t, fstest.MapFS{})
	for _, target := range []string{"/api/x", "/api/tickets", "/api/meta", "/api/v1/x"} {
		w := get(h, target)
		if w.Code != http.StatusNotFound || w.Body.String() != `{"error":{"code":"not_found","message":"no route GET `+target+`"}}`+"\n" {
			t.Errorf("%s: %d %s", target, w.Code, w.Body)
		}
	}
}
```

and point every other test at the new paths: `sed -i 's#"/api/\(meta\|tickets\|sprints\|events\)#"/api/v1/\1#g' internal/httpserver/*_test.go internal/cli/serve_test.go`. Then `grep -n '"/api/' internal/httpserver/*_test.go internal/cli/serve_test.go | grep -v '/api/v1/'` lists only the `/api/x`, `/api/tickets` and `/api/meta` of the test above.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/httpserver/ ./internal/cli/` → FAIL: `/api/tickets: 200 [...]` from the new test, and 404s from every test that now asks for `/api/v1/...`.
- [x] **Step 3: Implement.** In `internal/httpserver/server.go`, replace the five read routes with:

```go
	s.mux.HandleFunc("GET /api/v1/meta", s.meta)
	s.mux.HandleFunc("GET /api/v1/tickets", s.tickets)
	s.mux.HandleFunc("GET /api/v1/tickets/{code}", s.ticket)
	s.mux.HandleFunc("GET /api/v1/sprints", s.sprints)
	s.mux.HandleFunc("GET /api/v1/events", s.events)
	s.mux.HandleFunc("/api/", s.noRoute)
```

In the SPA, `web/src/api/meta.js` becomes `export const getMeta = () => json('/api/v1/meta');`, `web/src/api/events.js` opens `new EventSource('/api/v1/events')`, and in `web/src/api/tickets.js` the two reads become:

```js
export function listTickets(q, all) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (all) params.set('all', '1');
  const qs = params.toString();
  return json(`/api/v1/tickets${qs ? `?${qs}` : ''}`);
}

export const getTicket = (code) => json(`/api/v1/tickets/${encodeURIComponent(code)}`);
```

The Vite dev proxy's `'/api'` entry in `web/vite.config.js` already covers `/api/v1`.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/httpserver/ ./internal/cli/` → `ok` twice. Then the SPA's paths, the lint and the build:

```sh
cd /storage/development/lioneil/diskette
grep -rnE "['\`]/api/" web/src | grep -v '/api/v1/'   # prints nothing; before this step it listed meta.js, events.js and two lines of tickets.js
npm --prefix web run lint && npm --prefix web run build   # exits 0; the build ends with: initial JavaScript: 66 KB gzipped (budget 150 KB)
```
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add internal web/src/api && git commit -m "feat(api)!: serve the JSON API under /api/v1"`.

### Task 11: Strict bodies, the write helper, create and edit

**Files:**
- Modify: `internal/api/api.go:32-36`, `internal/httpserver/server.go` (routes)
- Create: `internal/httpserver/writes.go`, `internal/httpserver/writes_test.go`

**Interfaces:**
- Consumes: `(*Server).refresh() error`, `s.mu sync.Mutex`, `writeJSON(w, status int, v any)`, `writeError(w, err error)`, `status(f *fail.Error) int` (`server.go:126-154`); `(*domain.Service).Create(in domain.NewTicket) (api.Ticket, error)`, `(*domain.Service).Update(code string, e domain.Edit) (api.Ticket, error)` (its conflict is `fail.Conflict` `<CODE> changed since it was read` with hint `its current hash is <H>`), `(*domain.Service).Get(code string) (api.Ticket, error)`, `store.HashBytes(data []byte) string`; in tests `open(t, assets fs.FS) (*domain.Service, *httpserver.Server)` (a project with key ABC and `ada` on the team) and `decode(t, data []byte) any`.
- Produces: `api.Error{Code, Message, Hint, Hash, Content string}` (`hash` and `content` with `omitempty`); `decodeBody(w, r, v any) bool`; `(*Server).write(w, code string, fn func() (int, any, error))`; `(*Server).ticketFile(code string) []byte`; `POST /api/v1/tickets` (201, `Ticket`); `PATCH /api/v1/tickets/{code}` (200, `Ticket`; 428 without `expected_hash`; 409 with `hash` and `content`). In tests: `local = "127.0.0.1"`, `lan = "192.168.1.30"`, `request(h http.Handler, from, method, target, body string) *httptest.ResponseRecorder`.

- [x] **Step 1: Write the failing tests.** Create `internal/httpserver/writes_test.go`:

```go
package httpserver_test

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/store"
)

// local is this machine's address; lan is another device's on the network.
const (
	local = "127.0.0.1"
	lan   = "192.168.1.30"
)

// request sends h a request with a JSON body, or none when body is empty, from the address from. A request from
// another device names the board by its LAN address, which the test allows with AllowHosts("192.168.1.20").
func request(h http.Handler, from, method, target, body string) *httptest.ResponseRecorder {
	var reader io.Reader
	if body != "" {
		reader = strings.NewReader(body)
	}
	r := httptest.NewRequest(method, target, reader)
	r.Host = "127.0.0.1:7700"
	if from != local {
		r.Host = "192.168.1.20:7700"
	}
	r.RemoteAddr = from + ":50123"
	if body != "" {
		r.Header.Set("Content-Type", "application/json")
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}

func TestAStaleEditGetsTheCurrentFile(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	ticket, err := svc.Create(domain.NewTicket{Title: "Cache the config"})
	if err != nil {
		t.Fatal(err)
	}
	high := "High"
	if _, err := svc.Update("ABC-0001", domain.Edit{Priority: &high}); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(svc.Config().Dir, filepath.FromSlash(ticket.Path)))
	if err != nil {
		t.Fatal(err)
	}
	current := store.HashBytes(data)

	w := request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"title":"Cache it once","expected_hash":"`+ticket.Hash+`"}`)
	var got struct {
		Error struct{ Code, Message, Hint, Hash, Content string }
	}
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	e := got.Error
	if w.Code != http.StatusConflict || e.Code != "conflict" || e.Message != "ABC-0001 changed since it was read" || e.Hint != "its current hash is "+current || e.Hash != current || e.Content != string(data) {
		t.Fatalf("stale: %d %s", w.Code, w.Body)
	}

	// Keep mine: the same edit again with the hash the conflict returned.
	w = request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"title":"Cache it once","expected_hash":"`+e.Hash+`"}`)
	if saved, _ := decode(t, w.Body.Bytes()).(map[string]any); w.Code != http.StatusOK || saved["title"] != "Cache it once" || saved["priority"] != "High" {
		t.Errorf("keep mine: %d %s", w.Code, w.Body)
	}

	for _, body := range []string{`{"title":"Overwrite"}`, `{"title":"Overwrite","expected_hash":""}`} {
		w := request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", body)
		if w.Code != http.StatusPreconditionRequired || w.Body.String() != `{"error":{"code":"validation","message":"an edit needs expected_hash","hint":"send the hash the edit started from"}}`+"\n" {
			t.Errorf("%s: %d %s", body, w.Code, w.Body)
		}
	}
}

func TestBadWritesAreRefusedWithTheirStatus(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config"}); err != nil {
		t.Fatal(err)
	}
	huge := `{"title":"` + strings.Repeat("a", 1<<20) + `"}`
	for _, c := range []struct {
		method, target, body string
		status               int
		want                 string
	}{
		{"POST", "/api/v1/tickets", `{"title":"A","colour":"red"}`, 400, `{"error":{"code":"validation","message":"unknown field \"colour\""}}`},
		{"POST", "/api/v1/tickets", huge, 400, `{"error":{"code":"validation","message":"the request body is over 1 MiB"}}`},
		{"POST", "/api/v1/tickets", `{"title":`, 400, `{"error":{"code":"validation","message":"the request body is not valid JSON: unexpected EOF"}}`},
		{"POST", "/api/v1/tickets", `{"title":"A"} {}`, 400, `{"error":{"code":"validation","message":"the request body is not valid JSON: more than one JSON value"}}`},
		{"POST", "/api/v1/tickets", "", 400, `{"error":{"code":"validation","message":"the request needs a JSON body"}}`},
		{"POST", "/api/v1/tickets", `{"title":"A","priority":"Hihg"}`, 422, `{"error":{"code":"validation","message":"priority \"Hihg\" is not valid","hint":"did you mean High?"}}`},
		{"PATCH", "/api/v1/tickets/ABC-0099", `{"title":"A","expected_hash":"x"}`, 404, `{"error":{"code":"not_found","message":"no ticket ABC-0099","hint":"run diskette list --all to see every code"}}`},
		{"PUT", "/api/v1/tickets/ABC-0001", `{}`, 404, `{"error":{"code":"not_found","message":"no route PUT /api/v1/tickets/ABC-0001"}}`},
	} {
		w := request(h, local, c.method, c.target, c.body)
		if w.Code != c.status || w.Body.String() != c.want+"\n" {
			t.Errorf("%s %s %.40s: %d %s", c.method, c.target, c.body, w.Code, w.Body)
		}
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/httpserver/ -run 'TestAStaleEdit|TestBadWrites'` → FAIL: `stale: 404 {"error":{"code":"not_found","message":"no route PATCH /api/v1/tickets/ABC-0001"}}` and a 404 for each POST.
- [x] **Step 3: The conflict fields.** In `internal/api/api.go`, replace `type Error struct {...}` with:

```go
// Error is an error a user can act on. Hash and Content are set on a conflict over a ticket's file in the HTTP API:
// the file's current hash and text.
type Error struct {
	Code    string `json:"code"`
	Message string `json:"message"`
	Hint    string `json:"hint,omitempty"`
	Hash    string `json:"hash,omitempty"`
	Content string `json:"content,omitempty"`
}
```

- [x] **Step 4: The helper and the two routes.** Create `internal/httpserver/writes.go`:

```go
package httpserver

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

// maxBody is the largest request body the API reads, 1 MiB.
const maxBody = 1 << 20

type createRequest struct {
	Title    string `json:"title"`
	Type     string `json:"type"`
	Priority string `json:"priority"`
	Assignee string `json:"assignee"`
	Points   *int   `json:"points"`
	Sprint   string `json:"sprint"`
	Column   string `json:"column"`
	Body     string `json:"body"`
}

// editRequest names the fields to change; a field left out is kept.
type editRequest struct {
	Title        *string   `json:"title"`
	Type         *string   `json:"type"`
	Priority     *string   `json:"priority"`
	Assignee     *string   `json:"assignee"`
	Due          *string   `json:"due"`
	Parent       *string   `json:"parent"`
	Sprint       *string   `json:"sprint"`
	Points       *int      `json:"points"`
	Labels       *[]string `json:"labels"`
	Body         *string   `json:"body"`
	ExpectedHash string    `json:"expected_hash"`
}

// decodeBody reads r's body, one JSON value, into v. A body over maxBody, a field v does not have, or anything but
// one JSON value is answered here with 400, and decodeBody reports false.
func decodeBody(w http.ResponseWriter, r *http.Request, v any) bool {
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody))
	dec.DisallowUnknownFields()
	err := dec.Decode(v)
	if err == nil && dec.More() {
		err = errors.New("more than one JSON value")
	}
	if err == nil {
		return true
	}
	message := "the request body is not valid JSON: " + err.Error()
	var tooBig *http.MaxBytesError
	switch {
	case errors.As(err, &tooBig):
		message = "the request body is over 1 MiB"
	case errors.Is(err, io.EOF):
		message = "the request needs a JSON body"
	case strings.HasPrefix(err.Error(), "json: unknown field "):
		message = strings.TrimPrefix(err.Error(), "json: ")
	}
	writeJSON(w, http.StatusBadRequest, api.ErrorEnvelope{Error: api.Error{Code: string(fail.Validation), Message: message}})
	return false
}

// write refreshes the index, runs fn holding the lock and answers with the status and value fn returns, or with no
// body for a nil value. It then refreshes again, which announces the change to every open board before this answer
// is written. A conflict over the ticket code includes that ticket file's current hash and text.
func (s *Server) write(w http.ResponseWriter, code string, fn func() (int, any, error)) {
	if err := s.refresh(); err != nil {
		writeError(w, err)
		return
	}
	s.mu.Lock()
	done, v, err := fn()
	var current []byte
	if err != nil && code != "" && fail.As(err).Kind == fail.Conflict {
		current = s.ticketFile(code)
	}
	s.mu.Unlock()
	if err != nil {
		f := fail.As(err)
		e := api.Error{Code: string(f.Kind), Message: f.Message, Hint: f.Hint}
		if current != nil {
			e.Hash, e.Content = store.HashBytes(current), string(current)
		}
		writeJSON(w, status(f), api.ErrorEnvelope{Error: e})
		return
	}
	// A refresh that fails here is reported by the next read; the change itself was made.
	_ = s.refresh()
	if v == nil {
		w.WriteHeader(done)
		return
	}
	writeJSON(w, done, v)
}

// ticketFile reads the indexed ticket code's file, or returns nil when it cannot. The caller holds mu.
func (s *Server) ticketFile(code string) []byte {
	t, err := s.svc.Get(code)
	if err != nil {
		return nil
	}
	data, err := os.ReadFile(filepath.Join(s.svc.Config().Dir, filepath.FromSlash(t.Path)))
	if err != nil {
		return nil
	}
	return data
}

// create makes a ticket, as diskette new does, in the column the request names or the first one.
func (s *Server) create(w http.ResponseWriter, r *http.Request) {
	var in createRequest
	if !decodeBody(w, r, &in) {
		return
	}
	s.write(w, "", func() (int, any, error) {
		t, err := s.svc.Create(domain.NewTicket{Title: in.Title, Type: in.Type, Priority: in.Priority, Assignee: in.Assignee, Points: in.Points, Sprint: in.Sprint, Column: in.Column, Body: in.Body})
		return http.StatusCreated, t, err
	})
}

// edit changes the fields the request names, as diskette edit does. It needs the hash the edit started from, so the
// board never overwrites a ticket it has not read.
func (s *Server) edit(w http.ResponseWriter, r *http.Request) {
	var in editRequest
	if !decodeBody(w, r, &in) {
		return
	}
	if in.ExpectedHash == "" {
		writeJSON(w, http.StatusPreconditionRequired, api.ErrorEnvelope{Error: api.Error{Code: string(fail.Validation), Message: "an edit needs expected_hash", Hint: "send the hash the edit started from"}})
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		t, err := s.svc.Update(code, domain.Edit{Title: in.Title, Type: in.Type, Priority: in.Priority, Assignee: in.Assignee, Due: in.Due, Parent: in.Parent, Sprint: in.Sprint, Points: in.Points, Labels: in.Labels, Body: in.Body, ExpectedHash: in.ExpectedHash})
		return http.StatusOK, t, err
	})
}
```

The local variable is `done`, since `status` is the function that maps a `fail` kind. In `internal/httpserver/server.go`, after `s.mux.HandleFunc("GET /api/v1/tickets", s.tickets)` add `s.mux.HandleFunc("POST /api/v1/tickets", s.create)`, and after the `GET /api/v1/tickets/{code}` route add `s.mux.HandleFunc("PATCH /api/v1/tickets/{code}", s.edit)`.
- [x] **Step 5: Run them, watch them pass.** `go test ./internal/httpserver/` → `ok`.
- [x] **Step 6: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add internal && git commit -m "feat(api): create and edit tickets, with a 409 that returns the current file"`.

### Task 12: Move, links, documents, archive and delete, the same as the CLI

**Files:**
- Modify: `internal/httpserver/writes.go`, `internal/httpserver/server.go` (routes)
- Test: `internal/httpserver/writes_test.go`

**Interfaces:**
- Consumes: `(*Server).write(w, code string, fn func() (int, any, error))`, `decodeBody(w, r, v any) bool`, `request(h, from, method, target, body string)`, `local`; `(*domain.Service).Move(code, column string, pos *int) (api.Ticket, error)`, `Link(code, kind, target string) (api.Ticket, error)`, `Unlink(code, kind, target string) (api.Ticket, error)`, `Doc(code, kind string) (api.DocFile, bool, error)`, `Archive(code string) (api.Ticket, error)`, `Remove(code string) error`; `cli.Execute(args []string, stdin io.Reader, stdout, stderr io.Writer) int`; `config.Init(dir, key, name string) (*config.Config, error)`, `config.Load(dir string) (*config.Config, error)`, `config.TeamFile`; `(*domain.Service).SetMe(handle string) (api.Me, error)`; `httpserver.PingInterval *time.Duration`.
- Produces: `POST /api/v1/tickets/{code}/move` (200, `Ticket`), `POST /api/v1/tickets/{code}/links` (200, `Ticket`), `DELETE /api/v1/tickets/{code}/links` (200, `Ticket`), `POST /api/v1/tickets/{code}/docs` (201 or 200, `DocFile`), `DELETE /api/v1/tickets/{code}` (200, archived `Ticket`) and `DELETE /api/v1/tickets/{code}?hard=1` (204).

- [x] **Step 1: Write the failing tests.** In `internal/httpserver/writes_test.go`, replace the import block with:

```go
import (
	"bufio"
	"bytes"
	"encoding/json"
	"io"
	"io/fs"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"regexp"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/lioneil/diskette/internal/cli"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/httpserver"
	"github.com/lioneil/diskette/internal/store"
)
```

and append:

```go
// twins makes two projects with the key ABC and Ada on the team, both acting as Ada: one served by the returned
// server, the other the working directory, where the command line runs.
func twins(t *testing.T) (*domain.Service, *httpserver.Server, string, string) {
	t.Helper()
	var dirs [2]string
	for i := range dirs {
		dirs[i] = t.TempDir()
		if _, err := config.Init(dirs[i], "ABC", "Shop"); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(filepath.Join(dirs[i], config.TeamFile), []byte("- {handle: ada, name: Ada Lovelace}\n"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	cfg, err := config.Load(dirs[0])
	if err != nil {
		t.Fatal(err)
	}
	svc, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	svc.GitEmail = func() string { return "" }
	svc.GitName = func() string { return "" }
	t.Cleanup(func() { svc.Close() })
	if _, err := svc.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	t.Chdir(dirs[1])
	if code := cli.Execute([]string{"whoami", "ada"}, strings.NewReader(""), io.Discard, io.Discard); code != 0 {
		t.Fatalf("whoami exit %d", code)
	}
	return svc, httpserver.New(svc, fstest.MapFS{}), dirs[0], dirs[1]
}

// stamps matches the frontmatter lines holding the time of a write, which differ between two projects.
var stamps = regexp.MustCompile(`(?m)^(created|updated|resolved): .*\n`)

// files reads every file under dir's docs/dev by its path from there, without the time stamps.
func files(t *testing.T, dir string) map[string]string {
	t.Helper()
	out := map[string]string{}
	root := filepath.Join(dir, "docs", "dev")
	err := filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(root, path)
		out[filepath.ToSlash(rel)] = stamps.ReplaceAllString(string(data), "")
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	return out
}

// unstamped decodes one JSON value, without the time stamps and the hash, which differ between two projects.
func unstamped(t *testing.T, data []byte) any {
	t.Helper()
	v := decode(t, data)
	if m, ok := v.(map[string]any); ok {
		for _, key := range []string{"created", "updated", "resolved", "hash"} {
			delete(m, key)
		}
	}
	return v
}

func TestWritesChangeTheFilesAsTheCLIDoes(t *testing.T) {
	svc, h, served, here := twins(t)
	for _, c := range []struct {
		method, target, body string
		status               int
		args                 []string
		// same is set when the command prints with --json what the API answers.
		same bool
	}{
		{"POST", "/api/v1/tickets", `{"title":"Cache the config","priority":"High","assignee":"ada","points":3,"column":"todo"}`, 201, []string{"new", "Cache the config", "--priority", "High", "--assignee", "ada", "--points", "3", "--column", "todo", "--json"}, true},
		{"POST", "/api/v1/tickets", `{"title":"Fix the parser","type":"bug"}`, 201, []string{"new", "Fix the parser", "--type", "bug", "--json"}, true},
		{"PATCH", "/api/v1/tickets/ABC-0001", `{"title":"Cache the resolved config","labels":["perf"],"body":"Read it once.","expected_hash":"HASH"}`, 200, []string{"edit", "ABC-0001", "--title", "Cache the resolved config", "--label", "perf", "--body", "Read it once.", "--json"}, true},
		{"POST", "/api/v1/tickets/ABC-0002/move", `{"column":"todo","position":0}`, 200, []string{"move", "ABC-0002", "todo", "--index", "0", "--json"}, true},
		{"POST", "/api/v1/tickets/ABC-0001/links", `{"kind":"blocks","target":"ABC-0002"}`, 200, []string{"link", "ABC-0001", "blocks", "ABC-0002"}, false},
		{"POST", "/api/v1/tickets/ABC-0001/docs", `{"kind":"spec"}`, 201, []string{"doc", "ABC-0001", "spec"}, false},
		{"POST", "/api/v1/tickets/ABC-0001/docs", `{"kind":"spec"}`, 200, []string{"doc", "ABC-0001", "spec"}, false},
		{"DELETE", "/api/v1/tickets/ABC-0001/links", `{"kind":"blocks","target":"ABC-0002"}`, 200, []string{"unlink", "ABC-0001", "blocks", "ABC-0002"}, false},
		{"DELETE", "/api/v1/tickets/ABC-0002", "", 200, []string{"delete", "ABC-0002", "--json"}, true},
		{"DELETE", "/api/v1/tickets/ABC-0001?hard=1", "", 204, []string{"delete", "ABC-0001", "--hard", "--yes"}, false},
	} {
		body := c.body
		if strings.Contains(body, "HASH") {
			ticket, err := svc.Get("ABC-0001")
			if err != nil {
				t.Fatal(err)
			}
			body = strings.ReplaceAll(body, "HASH", ticket.Hash)
		}
		w := request(h, local, c.method, c.target, body)
		var out, errOut bytes.Buffer
		if code := cli.Execute(c.args, strings.NewReader(""), &out, &errOut); code != 0 || w.Code != c.status {
			t.Fatalf("%s %s: %d %s\ncli exit %d %s", c.method, c.target, w.Code, w.Body, code, errOut.String())
		}
		if c.same && !reflect.DeepEqual(unstamped(t, w.Body.Bytes()), unstamped(t, out.Bytes())) {
			t.Errorf("%s %s answered\n%s\nthe command printed\n%s", c.method, c.target, w.Body, out.String())
		}
		if api, cmd := files(t, served), files(t, here); !reflect.DeepEqual(api, cmd) {
			t.Errorf("%s %s left the files\n%v\nthe command left\n%v", c.method, c.target, api, cmd)
		}
	}
}

func TestAMoveNeedsATicketAndAColumn(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config"}); err != nil {
		t.Fatal(err)
	}
	for _, c := range []struct {
		target, body string
		status       int
		want         string
	}{
		{"/api/v1/tickets/ABC-0099/move", `{"column":"todo"}`, 404, `{"error":{"code":"not_found","message":"no ticket ABC-0099","hint":"run diskette list --all to see every code"}}`},
		{"/api/v1/tickets/ABC-0001/move", `{"column":"doing"}`, 422, `{"error":{"code":"validation","message":"column \"doing\" is not valid","hint":"did you mean done?"}}`},
	} {
		w := request(h, local, "POST", c.target, c.body)
		if w.Code != c.status || w.Body.String() != c.want+"\n" {
			t.Errorf("%s: %d %s", c.target, w.Code, w.Body)
		}
	}
}

func TestAWriteIsAnnouncedToOpenBoardsAtOnce(t *testing.T) {
	*httpserver.PingInterval = 50 * time.Millisecond
	t.Cleanup(func() { *httpserver.PingInterval = 15 * time.Second })
	_, h := open(t, fstest.MapFS{})
	ts := httptest.NewServer(h)
	defer ts.Close()

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Get(ts.URL + "/api/v1/events")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	lines := make(chan string, 16)
	go func() {
		stream := bufio.NewReader(resp.Body)
		for {
			line, err := stream.ReadString('\n')
			if err != nil {
				close(lines)
				return
			}
			lines <- strings.TrimSuffix(line, "\n")
		}
	}()

	created, err := client.Post(ts.URL+"/api/v1/tickets", "application/json", strings.NewReader(`{"title":"Cache the config"}`))
	if err != nil {
		t.Fatal(err)
	}
	data, err := io.ReadAll(created.Body)
	created.Body.Close()
	if err != nil {
		t.Fatal(err)
	}
	ticket, _ := decode(t, data).(map[string]any)
	if created.StatusCode != http.StatusCreated {
		t.Fatalf("create: %d %s", created.StatusCode, data)
	}
	// No watcher runs here, so only the write's own refresh can announce the ticket.
	want := `data: {"kind":"added","code":"ABC-0001","hash":"` + ticket["hash"].(string) + `"}`
	deadline := time.After(time.Second)
	for {
		select {
		case line := <-lines:
			if line == want {
				return
			}
		case <-deadline:
			t.Fatalf("no %s", want)
		}
	}
}
```

`json` stays used by `TestAStaleEditGetsTheCurrentFile`. An `httptest.Server` client connects from 127.0.0.1, so its POST is a loopback write.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/httpserver/ -run 'TestWritesChange|TestAMoveNeeds|TestAWriteIsAnnounced'` → FAIL: `POST /api/v1/tickets/ABC-0002/move: 404 ... no route POST /api/v1/tickets/ABC-0002/move`, and the move cases answer 404 `no route`. `TestAWriteIsAnnouncedToOpenBoardsAtOnce` already passes, since the `create` route refreshes after its write; it stays as the guard on that behaviour.
- [x] **Step 3: Implement.** Append to `internal/httpserver/writes.go`:

```go
type moveRequest struct {
	Column   string `json:"column"`
	Position *int   `json:"position"`
}

type linkRequest struct {
	Kind   string `json:"kind"`
	Target string `json:"target"`
}

type docRequest struct {
	Kind string `json:"kind"`
}

// move puts a ticket in a column and, when the request gives a position, at that 0-based place in its lane.
func (s *Server) move(w http.ResponseWriter, r *http.Request) {
	var in moveRequest
	if !decodeBody(w, r, &in) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		t, err := s.svc.Move(code, in.Column, in.Position)
		return http.StatusOK, t, err
	})
}

// link records a link on the ticket's file, as diskette link does.
func (s *Server) link(w http.ResponseWriter, r *http.Request) {
	var in linkRequest
	if !decodeBody(w, r, &in) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		t, err := s.svc.Link(code, in.Kind, in.Target)
		return http.StatusOK, t, err
	})
}

// unlink removes a link, as diskette unlink does.
func (s *Server) unlink(w http.ResponseWriter, r *http.Request) {
	var in linkRequest
	if !decodeBody(w, r, &in) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		t, err := s.svc.Unlink(code, in.Kind, in.Target)
		return http.StatusOK, t, err
	})
}

// doc adds a document of a kind to the ticket's folder, as diskette doc does: 201 with the new one, or 200 with the
// one the ticket already has.
func (s *Server) doc(w http.ResponseWriter, r *http.Request) {
	var in docRequest
	if !decodeBody(w, r, &in) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		d, created, err := s.svc.Doc(code, in.Kind)
		if created {
			return http.StatusCreated, d, err
		}
		return http.StatusOK, d, err
	})
}

// remove archives a ticket, as diskette delete does, or with hard=1 deletes its folder and answers 204.
func (s *Server) remove(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	hard := r.URL.Query().Get("hard") == "1"
	s.write(w, code, func() (int, any, error) {
		if hard {
			return http.StatusNoContent, nil, s.svc.Remove(code)
		}
		t, err := s.svc.Archive(code)
		return http.StatusOK, t, err
	})
}
```

In `internal/httpserver/server.go`, the routes in `New` become:

```go
	s.mux.HandleFunc("GET /api/v1/meta", s.meta)
	s.mux.HandleFunc("GET /api/v1/tickets", s.tickets)
	s.mux.HandleFunc("POST /api/v1/tickets", s.create)
	s.mux.HandleFunc("GET /api/v1/tickets/{code}", s.ticket)
	s.mux.HandleFunc("PATCH /api/v1/tickets/{code}", s.edit)
	s.mux.HandleFunc("DELETE /api/v1/tickets/{code}", s.remove)
	s.mux.HandleFunc("POST /api/v1/tickets/{code}/move", s.move)
	s.mux.HandleFunc("POST /api/v1/tickets/{code}/links", s.link)
	s.mux.HandleFunc("DELETE /api/v1/tickets/{code}/links", s.unlink)
	s.mux.HandleFunc("POST /api/v1/tickets/{code}/docs", s.doc)
	s.mux.HandleFunc("GET /api/v1/sprints", s.sprints)
	s.mux.HandleFunc("GET /api/v1/events", s.events)
	s.mux.HandleFunc("/api/", s.noRoute)
```

- [x] **Step 4: Run them, watch them pass.** `go test ./internal/httpserver/` → `ok`.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add internal && git commit -m "feat(api): move, link, unlink, add documents, archive and delete tickets"`.

### Task 13: The write guard, `can_write` and `doc_kinds`

**Files:**
- Modify: `internal/httpserver/server.go:20-108`, `internal/httpserver/api.go:12-26`, `internal/api/api.go:138-147`, `internal/domain/docs.go`
- Test: `internal/httpserver/server_test.go:34-44, 105-122`, `internal/httpserver/writes_test.go`, `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `bare(host string) string` (`server.go:93`, strips a port and brackets), `forbidden`'s envelope shape, `(*Service).docsOf(t api.Ticket) ([]api.DocFile, error)` (`docs.go:141`), `(*Service).List(q index.Query) ([]api.Ticket, error)`, `request`, `local`, `lan`, `(*Server).AllowHosts(hosts ...string)`.
- Produces: `(*Server).AllowWrites()`; `writing(r *http.Request) bool`; `(*Server).canWrite(r *http.Request) bool`; `(*domain.Service).DocKinds() ([]string, error)` (never nil); `api.Meta.DocKinds []string` (`doc_kinds`) and `api.Meta.CanWrite bool` (`can_write`); a refused write is 403 `{"error":{"code":"forbidden","message":"only the machine serving this board can change its tickets","hint":"restart diskette serve with --allow-writes"}}`.

- [x] **Step 1: Write the failing tests.** In `internal/httpserver/server_test.go`, make `get` send from this machine: after `r.Host = "127.0.0.1:7700"` add `r.RemoteAddr = "127.0.0.1:50123"`, and change its comment to `// get sends h a GET for target from the board's own origin on this machine, with header holding name and value pairs.` In `TestMetaDescribesTheProject`, the first `want` ends with `,"me":null,"doc_kinds":[],"can_write":true}` + "\n" and the second with `,"me":{"handle":"ada","name":"Ada Lovelace","source":"set"},"doc_kinds":[],"can_write":true}` + "\n". Append to `internal/httpserver/writes_test.go`:

```go
func TestOnlyThisMachineWritesUntilWritesAreAllowed(t *testing.T) {
	_, h := open(t, fstest.MapFS{})
	h.AllowHosts("192.168.1.20")
	canWrite := func(from string) any {
		t.Helper()
		meta, _ := decode(t, request(h, from, "GET", "/api/v1/meta", "").Body.Bytes()).(map[string]any)
		return meta["can_write"]
	}
	w := request(h, lan, "POST", "/api/v1/tickets", `{"title":"From the phone"}`)
	if w.Code != http.StatusForbidden || w.Body.String() != `{"error":{"code":"forbidden","message":"only the machine serving this board can change its tickets","hint":"restart diskette serve with --allow-writes"}}`+"\n" {
		t.Errorf("another device: %d %s", w.Code, w.Body)
	}
	if got := canWrite(lan); got != false {
		t.Errorf("can_write for another device: %v", got)
	}
	if w := request(h, lan, "GET", "/api/v1/tickets", ""); w.Code != http.StatusOK {
		t.Errorf("a read from another device: %d %s", w.Code, w.Body)
	}
	if w := request(h, local, "POST", "/api/v1/tickets", `{"title":"From the laptop"}`); w.Code != http.StatusCreated {
		t.Errorf("this machine: %d %s", w.Code, w.Body)
	}
	if got := canWrite(local); got != true {
		t.Errorf("can_write for this machine: %v", got)
	}

	h.AllowWrites()
	if w := request(h, lan, "POST", "/api/v1/tickets", `{"title":"From the phone"}`); w.Code != http.StatusCreated {
		t.Errorf("another device, writes allowed: %d %s", w.Code, w.Body)
	}
	if got := canWrite(lan); got != true {
		t.Errorf("can_write for another device, writes allowed: %v", got)
	}
}
```

and append to `internal/domain/domain_test.go`:

```go
func TestDocKindsListsTheKindsOfEveryTicketsDocuments(t *testing.T) {
	s := setup(t)
	for _, title := range []string{"Cache the config", "Fix the parser"} {
		if _, err := s.Create(NewTicket{Title: title}); err != nil {
			t.Fatal(err)
		}
	}
	for _, d := range [][2]string{{"ABC-0001", "spec"}, {"ABC-0001", "plan"}, {"ABC-0002", "design"}, {"ABC-0002", "spec"}} {
		if _, _, err := s.Doc(d[0], d[1]); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := s.Archive("ABC-0002"); err != nil {
		t.Fatal(err)
	}
	kinds, err := s.DocKinds()
	if err != nil || !slices.Equal(kinds, []string{"design", "plan", "spec"}) {
		t.Errorf("kinds %v %v", kinds, err)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/httpserver/ ./internal/domain/` fails to compile: `h.AllowWrites undefined` and `s.DocKinds undefined`.
- [x] **Step 3: `DocKinds`.** In `internal/domain/docs.go`, add `"github.com/lioneil/diskette/internal/index"` to the imports and, above `Show`:

```go
// DocKinds lists the kinds of the documents every ticket in the project has, the archived ones included, sorted.
// Callers refresh first.
func (s *Service) DocKinds() ([]string, error) {
	tickets, err := s.List(index.Query{All: true})
	if err != nil {
		return nil, err
	}
	kinds := []string{}
	for _, t := range tickets {
		docs, err := s.docsOf(t)
		if err != nil {
			return nil, err
		}
		for _, d := range docs {
			if !slices.Contains(kinds, d.Kind) {
				kinds = append(kinds, d.Kind)
			}
		}
	}
	slices.Sort(kinds)
	return kinds, nil
}
```

- [x] **Step 4: `Meta`.** In `internal/api/api.go`, replace the `Meta` comment and type with:

```go
// Meta describes the project to the web board. Dir is the project folder's absolute path, which the board
// joins to a ticket's path to copy it. Me is null when this clone has no handle. DocKinds are the kinds of the
// documents the project's tickets have, which the board offers when adding one. CanWrite reports whether the board
// asking may change tickets.
type Meta struct {
	Name     string   `json:"name"`
	Key      string   `json:"key"`
	Dir      string   `json:"dir"`
	Columns  []Column `json:"columns"`
	Team     []Member `json:"team"`
	Me       *Me      `json:"me"`
	DocKinds []string `json:"doc_kinds"`
	CanWrite bool     `json:"can_write"`
}
```

In `internal/httpserver/api.go`, the comment on `meta` becomes `// meta describes the project, its columns and team, me, which is null when whoami would fail, the kinds of document its tickets have, and whether the asking board may change tickets.` (wrapped at 120 columns like its neighbors), the `api.Meta{...}` literal gains `CanWrite: s.canWrite(r)`, and after the `s.svc.Me()` block add:

```go
		kinds, err := s.svc.DocKinds()
		if err != nil {
			return nil, err
		}
		m.DocKinds = kinds
```

- [x] **Step 5: The guard.** In `internal/httpserver/server.go`, add to `Server` after `hosts`:

```go
	// writes lets a client on another address change tickets, set once by AllowWrites before serving.
	writes bool
```

above `New`:

```go
// AllowWrites lets a client on another address change tickets, which only this machine may do otherwise. Call it
// before serving.
func (s *Server) AllowWrites() { s.writes = true }
```

change the comment on `ServeHTTP` to `// ServeHTTP refuses a request whose Host or Origin is not this machine, against DNS rebinding and against other sites calling the API from a browser, and a write from another device unless AllowWrites was called, then routes it.` (wrapped at 120 columns), and after the Origin check add:

```go
	if writing(r) && !s.canWrite(r) {
		writeJSON(w, http.StatusForbidden, api.ErrorEnvelope{Error: api.Error{Code: "forbidden", Message: "only the machine serving this board can change its tickets", Hint: "restart diskette serve with --allow-writes"}})
		return
	}
```

and above `read`:

```go
// writing reports whether r asks to change something: any method but GET and HEAD under /api/v1/.
func writing(r *http.Request) bool {
	return strings.HasPrefix(r.URL.Path, "/api/v1/") && r.Method != http.MethodGet && r.Method != http.MethodHead
}

// canWrite reports whether r may change tickets: a request from a loopback address always may, one from any other
// address once AllowWrites was called.
func (s *Server) canWrite(r *http.Request) bool {
	if s.writes {
		return true
	}
	ip := net.ParseIP(bare(r.RemoteAddr))
	return ip != nil && ip.IsLoopback()
}
```

- [x] **Step 6: Run them, watch them pass.** `go test ./internal/httpserver/ ./internal/domain/ ./internal/cli/` → `ok` three times.
- [x] **Step 7: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add internal && git commit -m "feat(api): take writes from this machine only and report can_write and doc_kinds"`.

### Task 14: `serve --allow-writes` and its warning

**Files:**
- Modify: `internal/cli/serve.go:50-167`
- Test: `internal/cli/serve_test.go`

**Interfaces:**
- Consumes: `(*httpserver.Server).AllowWrites()`, `(*domain.Service).Me() (api.Me, error)`, `openWarning`, `terminal(w io.Writer) (bool, ...)`; in tests `run(t, args ...string) (int, string, string)` and `serveHost(t, host string, args ...string) (line string, stderr *bytes.Buffer)`.
- Produces: `diskette serve --allow-writes`; `editWarning(s *domain.Service) string`; `announce(stdout, stderr io.Writer, name, url string, open bool, edits string)`.

- [x] **Step 1: Write the failing test.** Append to `internal/cli/serve_test.go`:

```go
func TestServeAllowWritesWarnsThatDevicesCanEdit(t *testing.T) {
	t.Chdir(t.TempDir())
	for _, args := range [][]string{{"init", "--key", "ABC", "--name", "Shop"}, {"team", "add", "ada", "--name", "Ada Lovelace"}, {"whoami", "ada"}} {
		if code, _, stderr := run(t, args...); code != 0 {
			t.Fatalf("%v: %s", args, stderr)
		}
	}
	const edits = "warning: devices on your network can edit tickets as ada"
	_, stderr := serveHost(t, "0.0.0.0", "serve", "--host", "0.0.0.0", "--allow-writes", "--port", "0")
	if !strings.Contains(stderr.String(), "warning: the board has no login") || !strings.Contains(stderr.String(), edits) {
		t.Errorf("--host with --allow-writes: stderr %q", stderr)
	}
	_, stderr = serveHost(t, "0.0.0.0", "serve", "--http", "--port", "0")
	if !strings.Contains(stderr.String(), edits) {
		t.Errorf("--http: stderr %q", stderr)
	}
	_, stderr = serveHost(t, "0.0.0.0", "serve", "--host", "0.0.0.0", "--port", "0")
	if strings.Contains(stderr.String(), "can edit tickets") {
		t.Errorf("--host alone: stderr %q", stderr)
	}
	_, stderr = serveHost(t, "127.0.0.1", "serve", "--allow-writes", "--port", "0")
	if stderr.Len() != 0 {
		t.Errorf("loopback with --allow-writes: stderr %q", stderr)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/cli/ -run TestServeAllowWrites` → FAIL: `printed "" EOF, stderr "error: unknown flag: --allow-writes ..."`.
- [x] **Step 3: Implement.** In `internal/cli/serve.go`: `var network, browse, allowWrites bool`; in `Long`, after `--http is short for --host 0.0.0.0.` insert ` Only this machine can change tickets unless --http is given, or --host with --allow-writes, and then other devices change them as this clone's handle.`; `Args: args(0, "serve [--host H [--allow-writes] | --http] [--port N] [--open]")`. After `open := !bound.IP.IsLoopback()` add:

```go
				edits := ""
				if open && (network || allowWrites) {
					srv.AllowWrites()
					edits = editWarning(s)
				}
```

call `announce(a.stdout, a.stderr, s.Config().Project.Name, "http://"+shown, open, edits)`, register the flag after `--open`:

```go
	c.Flags().BoolVar(&allowWrites, "allow-writes", false, "let other devices on the network change tickets, with --host")
```

and replace `announce` with:

```go
// editWarning is the warning that other devices can change tickets, as the handle this clone acts as. With no handle,
// the tickets they create have no reporter.
func editWarning(s *domain.Service) string {
	me, err := s.Me()
	if err != nil {
		return "devices on your network can edit tickets, and the tickets they create have no reporter"
	}
	return "devices on your network can edit tickets as " + me.Handle
}

// announce prints the board's address, and the warnings when it is open to the network and when other devices can
// change tickets, which edits is then set to. A terminal gets badged lines; anything else gets one plain line per
// message, which scripts can read.
func announce(stdout, stderr io.Writer, name, url string, open bool, edits string) {
	var warnings []string
	if open {
		warnings = append(warnings, openWarning)
	}
	if edits != "" {
		warnings = append(warnings, edits)
	}
	if color, _ := terminal(stdout); color {
		fmt.Fprintf(stdout, "\n  %s INFO %s Serving %s at %s%s%s\n", infoBadge, reset, name, bold, url, reset)
		for _, w := range warnings {
			fmt.Fprintf(stderr, "\n  %s WARN %s %s.\n", warnBadge, reset, strings.ToUpper(w[:1])+w[1:])
		}
		fmt.Fprintf(stdout, "\n  %sPress %sCtrl+C%s%s to stop the server.%s\n\n", dim, reset+yellow, reset, dim, reset)
		return
	}
	for _, w := range warnings {
		fmt.Fprintln(stderr, "warning: "+w)
	}
	fmt.Fprintf(stdout, "serving %s at %s\n", name, url)
}
```

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/cli/` → `ok`.
- [x] **Step 5: The whole suite.** `cd /storage/development/lioneil/diskette && test -z "$(gofmt -l .)" && go vet ./... && go test -count=1 ./...` → every package `ok`.
- [x] **Step 6: Commit.** `git add internal && git commit -m "feat(cli): let other devices write with serve --allow-writes"`.

### Testing

- [x] **Unit** · `internal/domain/domain_test.go`: `TestCreateInAColumnPutsTheTicketAtTheBottomOfItsLane`, `TestDocKindsListsTheKindsOfEveryTicketsDocuments`.
- [x] **Feature** · `internal/httpserver/writes_test.go`: `TestAStaleEditGetsTheCurrentFile`, `TestBadWritesAreRefusedWithTheirStatus`, `TestWritesChangeTheFilesAsTheCLIDoes`, `TestAMoveNeedsATicketAndAColumn`, `TestAWriteIsAnnouncedToOpenBoardsAtOnce`, `TestOnlyThisMachineWritesUntilWritesAreAllowed`. `internal/httpserver/server_test.go`: `TestAnUnknownAPIPathIsNotFound`, `TestMetaDescribesTheProject`. `internal/cli/serve_test.go`: `TestServeAllowWritesWarnsThatDevicesCanEdit`. `internal/mcpserver/server_test.go`: `TestCreateStartsInTheColumnItNames`. `cmd/diskette/testdata/column.txtar`.
- [x] **Verification** · Spec VP-1, and the API halves of VP-3 (`curl -X PATCH` without `expected_hash` returns 428; a stale save returns 409 with the current content) and VP-5. Tick only after Verified when holds (use the verification skill). VP-2 to VP-4 and VP-6 need the editing board and are verified in Phase 3.

##### Manual *(covers VP-1, VP-3 API, VP-5)*

Run every step in one shell: the steps share `SCR`, `D`, `LAN` and `PID`.

1. Build: `SCR=/tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board && rm -rf $SCR && mkdir -p $SCR/repo && cd /storage/development/lioneil/diskette && make web && go build -o $SCR/diskette ./cmd/diskette && D=$SCR/diskette`.
2. A scratch repo with a two-person team: `cd $SCR/repo && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && $D init --key ABC --name Shop && $D team add bob --name 'Bob Builder' && $D new 'Cache the config' --column todo && $D new 'Fix the parser' --type bug --column todo && git add -A && git commit -qm seed`. Expect `initialised ABC in docs/dev`, `added bob (Bob Builder)`, `ABC-0001	docs/dev/todo/ABC-0001/ABC-0001-ticket-cache-the-config.md` and `ABC-0002	docs/dev/todo/ABC-0002/ABC-0002-ticket-fix-the-parser.md`.
3. Serve on loopback: `$D serve --port 7701 > $SCR/serve.log 2>&1 & PID=$!; sleep 1; cat $SCR/serve.log`. Expect `serving Shop at http://localhost:7701` and no warning.
4. The reads: `for p in meta tickets sprints; do curl -s -o /dev/null -w "/api/v1/$p %{http_code} %{content_type}\n" http://127.0.0.1:7701/api/v1/$p; done; curl -s -w ' %{http_code}\n' http://127.0.0.1:7701/api/tickets`. Expect three lines `/api/v1/meta 200 application/json`, `/api/v1/tickets 200 application/json`, `/api/v1/sprints 200 application/json`, then `{"error":{"code":"not_found","message":"no route GET /api/tickets"}}` and ` 404`.
5. The meta: `curl -s http://127.0.0.1:7701/api/v1/meta | jq -c '{can_write, doc_kinds, me: .me.handle}'`. Expect `{"can_write":true,"doc_kinds":[],"me":"ada"}`.
6. The board uses only `/api/v1`: open http://localhost:7701/board in Chrome with DevTools' Network panel filtered on `api`, reload, and open ticket ABC-0001. Expect every request to start with `/api/v1/` (`meta`, `tickets`, `tickets/ABC-0001`, `events`) and none to `/api/meta` or `/api/tickets`.
7. A create in a lane: `curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"Write the docs","type":"task","column":"review"}' http://127.0.0.1:7701/api/v1/tickets | jq -c '{code, column, reporter}'`. Expect `{"code":"ABC-0003","column":"review","reporter":"ada"}`.
8. A stale save: `H=$(curl -s http://127.0.0.1:7701/api/v1/tickets/ABC-0001 | jq -r .hash); $D edit ABC-0001 --priority High > /dev/null; curl -s -X PATCH -H 'Content-Type: application/json' -d '{"title":"Cache it once","expected_hash":"'$H'"}' http://127.0.0.1:7701/api/v1/tickets/ABC-0001 > $SCR/409.json; jq -r .error.code $SCR/409.json; [ "$(jq -r .error.hash $SCR/409.json)" = "$($D show ABC-0001 --json | jq -r .hash)" ] && echo same hash; jq -j .error.content $SCR/409.json | cmp - docs/dev/todo/ABC-0001/ABC-0001-ticket-cache-the-config.md && echo same content`. Expect `conflict`, `same hash` and `same content`.
9. A save without a hash: `curl -s -X PATCH -H 'Content-Type: application/json' -d '{"title":"Cache it once"}' -w ' %{http_code}\n' http://127.0.0.1:7701/api/v1/tickets/ABC-0001`. Expect `{"error":{"code":"validation","message":"an edit needs expected_hash","hint":"send the hash the edit started from"}}` then ` 428`.
10. Stop it: `kill $PID; wait $PID`.
11. The LAN address: `LAN=$(ip route get 192.0.2.1 | awk '{for (i = 1; i < NF; i++) if ($i == "src") print $(i + 1)}'); echo $LAN`. Expect this machine's LAN address (`192.168.1.63` when this plan was written).
12. Writes refused from the network: `$D serve --host $LAN --port 7701 > $SCR/serve.log 2>&1 & PID=$!; sleep 1; cat $SCR/serve.log; curl -s -X POST -H 'Content-Type: application/json' -d '{"title":"From the LAN"}' -w ' %{http_code}\n' http://$LAN:7701/api/v1/tickets; curl -s http://$LAN:7701/api/v1/meta | jq .can_write; kill $PID; wait $PID`. A request to the LAN address comes from the LAN address, so the server sees another device. Expect `warning: the board has no login, and anyone on your network can read every ticket`, `serving Shop at http://<LAN>:7701`, `{"error":{"code":"forbidden","message":"only the machine serving this board can change its tickets","hint":"restart diskette serve with --allow-writes"}}`, ` 403` and `false`.
13. Writes allowed: `$D serve --host $LAN --allow-writes --port 7701 > $SCR/serve.log 2>&1 & PID=$!; sleep 1; cat $SCR/serve.log; curl -s -o /dev/null -X POST -H 'Content-Type: application/json' -d '{"title":"From the LAN"}' -w '%{http_code}\n' http://$LAN:7701/api/v1/tickets; curl -s http://$LAN:7701/api/v1/meta | jq .can_write; kill $PID; wait $PID`. Expect the first warning, then `warning: devices on your network can edit tickets as ada`, then `201` and `true`.
14. `--http`: the same as step 13 with `$D serve --http --port 7701`. Expect both warnings, `201` and `true`.
15. Cleanup: `cd /storage/development/lioneil/diskette && rm -rf $SCR`.

---
## Phase 3: Web board editing

The Vue board edits tickets through the Phase 2 API: the versioned client, the optimistic store, the drawer's controls, the description editor, drag and drop, keyboard moves, the New ticket and Add document modals, Add link, the header menu, the confirms and the conflict notices, all hidden when `can_write` is false. It is proven by two Vitest files and in the browser against a scratch repo.

**Gate: this phase starts only once the box `Approved by the user on YYYY-MM-DD` at the end of Phase 1 is ticked with a date.** If it is empty, stop and say so.

Every task in this phase reads, before it starts: the approved mockup at `/storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup/` (`index.html`, `app.js`, `styles/editing.css`, `editor.js`), the style guide at `/storage/development/lioneil/coding.wiki/` (`Components.md`, `Composables.md`, `Styling.md`), and Gesso's conventions at `/storage/development/codrasil/gesso/CLAUDE.md`. **Markup and CSS are taken from the approved mockup:** a component's template follows the markup the mockup's `app.js` renders for that element, with the same `dk-` classes, and the rules for it move from `styles/editing.css` into that component's scoped `<style>`; a rule that cannot be scoped (one that styles a teleported menu or the SortableJS ghost) goes into `web/src/styles/app.css`. Where this plan names a toast, a label or a message, the approved mockup's wording wins if the user changed it during review.

The API this phase consumes, served by Phase 2:

- `GET /api/v1/meta` → `{name, key, dir, columns: [{name, resolved, hidden}], team: [{handle, name, email?, kind?}], me: {handle, name, source} | null, doc_kinds: [string], can_write: bool}`.
- `GET /api/v1/tickets?q=QUERY&all=1` → `[Ticket]` without `body`; `GET /api/v1/tickets/{code}` → the Ticket with `body`, `links: [{kind, code, title?}]` (kinds `blocks`, `blocked-by`, `relates`, `duplicates`, `duplicated-by`), `docs: [{kind, path}]`, `comments`. Ticket keys: `code, column, title, type, priority, assignee?, reporter?, labels[], points?, due?, parent?, sprint?, order?, created?, updated?, resolved?, path, hash, body?, comment_count?, doc_count?`.
- `GET /api/v1/sprints` → `[{code, name, state, ...}]`, state `planned`, `active` or `closed`.
- `GET /api/v1/events` → SSE `data: {"kind":"added|updated|removed|moved","code":"ABC-0001","hash":"..."}`.
- `POST /api/v1/tickets` `{title, type?, priority?, assignee?, points?, sprint?, column?, body?}` → 201 Ticket.
- `PATCH /api/v1/tickets/{code}` `{<changed fields>, expected_hash}` → 200 Ticket; 409 `{"error":{"code":"conflict","message","hint","hash","content"}}`; 428 without `expected_hash`. An empty string clears `assignee`, `due`, `parent` and `sprint`.
- `POST /api/v1/tickets/{code}/move` `{column, position?}` → 200 Ticket. `POST|DELETE /api/v1/tickets/{code}/links` `{kind, target}` → 200 Ticket. `POST /api/v1/tickets/{code}/docs` `{kind}` → 201 or 200 `{kind, path}`. `DELETE /api/v1/tickets/{code}` → 200 Ticket (archived); `?hard=1` → 204.
- Errors: `{"error":{"code","message","hint"}}`; 400 for a bad body, 403 `forbidden` for a write from another device, 404, 409, 422, 428.

### Task 15: Vitest, the drop position, the hints and the editor fidelity check

**Files:**
- Modify: `web/package.json`, `web/package-lock.json`, `web/vite.config.js`, `web/.prettierignore`, `.github/workflows/ci.yml`, `web/src/composables/useMarkdown.js`, `web/src/styles/app.css`
- Create: `web/src/composables/useDropPosition.js`, `web/src/composables/useHints.js`, `web/src/composables/useEditorKit.js`
- Create: `web/tests/useDropPosition.test.js`, `web/tests/useHints.test.js`, `web/tests/useEditorKit.test.js`, `web/tests/fixtures/plain.md`, `web/tests/fixtures/table.md`, `web/tests/fixtures/tasks.md`, `web/tests/fixtures/template-feature.md`, `web/tests/fixtures/template-bug.md`, `web/tests/fixtures/template-task.md`

**Interfaces:**
- Produces: `useDropPosition() => { dropPosition(lane: string[], code: string, { after?: string | null, before?: string | null }) => number, placeCard(tickets: Ticket[], code: string, column: string, position: number) => Ticket[] }`; `useHints() => { HINT: RegExp, LINE: RegExp, hintStart(src) => number, lineStart(src) => number, hintText(raw: string) => string, markedHints: MarkedExtension[] }`; `useEditorKit() => { createEditor(text: string, element?: HTMLElement | null) => Editor, fidelity(body: string) => { serialized: string, needsMarkdown: boolean } }`. `useEditorKit.js` is the only file that imports `@tiptap/*`, and nothing imports it statically.

Reuse and confidence: the three composables follow the style guide's rule that logic shared by two composables is a composable of its own (`useHints` is read by `useMarkdown` and `useEditorKit`), and the tests import them through the `@/` alias that `web/vite.config.js` already defines. The fidelity test runs real TipTap under happy-dom; every case below passed in a scratch run on 2026-10-30 (`Tests  22 passed (22)`), and the code passed this repo's eslint, prettier and cspell. Rejected: jsdom, which is heavier for the same result.

- [x] **Step 1: Dependencies and the runner.** In `/storage/development/lioneil/diskette/web`, with `source ~/.nvm/nvm.sh` done:

```sh
npm install --save-exact --legacy-peer-deps @tiptap/core@3.32.0 @tiptap/pm@3.32.0 @tiptap/starter-kit@3.32.0 @tiptap/extension-table@3.32.0 @tiptap/extension-list@3.32.0 @tiptap/markdown@3.32.0 sortablejs@1.15.7
npm install --save-exact --save-dev --legacy-peer-deps vitest@5.0.4 happy-dom@21.0.1
```

In `web/package.json` add the script `"test": "vitest run"` after `"build"`. In `web/vite.config.js`, inside `defineConfig({...})` before `server`, add:

```js
  test: {
    include: ['tests/**/*.test.js'],
  },
```

Append the line `tests/fixtures` to `web/.prettierignore`, since the fixtures must keep their exact Markdown. In `.github/workflows/ci.yml`, after the `Lint rule specs` step add:

```yaml
      - name: Web unit tests
        run: npm test
        working-directory: web
```

- [x] **Step 2: Fixtures.** `plain.md` is the body of this repo's ticket DEV-0023, a bug report with headings, a numbered list, links and code spans: `cd /storage/development/lioneil/diskette && go build -o dist/ ./cmd/diskette && mkdir -p web/tests/fixtures && awk 'n >= 2 { print } /^---$/ { n++ }' "$(./dist/diskette find DEV-0023 | cut -f2)" | sed '1{/^$/d}' > web/tests/fixtures/plain.md`. Then `head -1 web/tests/fixtures/plain.md` prints `A keyboard-focused filter button in the board toolbar shows only the left and right arcs of its focus ring. The top and bottom are cut off.`, and `grep -c 'DEV-' web/tests/fixtures/plain.md` prints `0`. Create `web/tests/fixtures/table.md`:

```markdown
Every write route and what it answers.

| Method and path | Response |
|---|---|
| `POST /tickets` | 201, the ticket |
| `PATCH /tickets/{code}` | 200, the ticket |
```

and `web/tests/fixtures/tasks.md`:

```markdown
### Testing

- [x] **Unit** · `internal/store/store_test.go`: the sprint file round trip.
- [ ] **Feature** · `cmd/diskette/testdata/sprints.txtar` runs the sprint cycle.
- [ ] **Verification** · tick only after the walkthrough holds.
```

and copy the three templates the editor must keep, under names that leave `tasks.md` (a task list) apart from `template-task.md`: `for t in feature bug task; do cp internal/domain/templates/$t.md web/tests/fixtures/template-$t.md; done`.

- [x] **Step 3: Write the failing drop position test.** Create `web/tests/useDropPosition.test.js`:

```js
import { describe, expect, it } from 'vitest';
import { useDropPosition } from '@/composables/useDropPosition.js';

const { dropPosition, placeCard } = useDropPosition();

// A lane of five cards in manual order. A filter hides B and D, so the board shows A, C and E.
const lane = ['A', 'B', 'C', 'D', 'E'];

describe('dropPosition', () => {
  it('puts a card from another lane right after the visible card it was dropped after', () => {
    expect(dropPosition(lane, 'X', { after: 'C' })).toBe(3);
  });

  it('keeps the hidden cards in place when a card moves up its own lane', () => {
    // E dropped between A and C is placed before the hidden B: A, E, B, C, D.
    expect(dropPosition(lane, 'E', { after: 'A' })).toBe(1);
  });

  it('leaves the card itself out of the count when it moves down its own lane', () => {
    // A dropped after C: B, C, A, D, E.
    expect(dropPosition(lane, 'A', { after: 'C' })).toBe(2);
  });

  it('puts a card dropped at the top right before the first visible card', () => {
    expect(dropPosition(lane, 'X', { before: 'A' })).toBe(0);
    expect(dropPosition(['h', 'A', 'B'], 'B', { before: 'A' })).toBe(1);
  });

  it('sends a card with no visible neighbor to the bottom', () => {
    expect(dropPosition(lane, 'X')).toBe(5);
    expect(dropPosition(lane, 'C', {})).toBe(4);
  });
});

describe('placeCard', () => {
  const board = [
    { code: 'A', column: 'todo' },
    { code: 'B', column: 'todo' },
    { code: 'C', column: 'todo' },
    { code: 'X', column: 'backlog' },
  ];
  const shown = (tickets) => tickets.map((t) => `${t.code}:${t.column}`);

  it('moves a card into another lane at a position', () => {
    expect(shown(placeCard(board, 'X', 'todo', 1))).toEqual(['A:todo', 'X:todo', 'B:todo', 'C:todo']);
  });

  it('reorders a card inside its lane', () => {
    expect(shown(placeCard(board, 'C', 'todo', 0))).toEqual(['C:todo', 'A:todo', 'B:todo', 'X:backlog']);
  });

  it('puts a card at the bottom of a lane for a position past its end', () => {
    expect(shown(placeCard(board, 'A', 'backlog', 9))).toEqual(['B:todo', 'C:todo', 'X:backlog', 'A:backlog']);
  });

  it('leaves the board it was given as it was', () => {
    placeCard(board, 'X', 'todo', 0);
    expect(shown(board)).toEqual(['A:todo', 'B:todo', 'C:todo', 'X:backlog']);
  });
});
```

- [x] **Step 4: Run it, watch it fail.** `npm --prefix /storage/development/lioneil/diskette/web test` → FAIL: `Failed to resolve import "@/composables/useDropPosition.js"`.
- [x] **Step 5: Implement.** Create `web/src/composables/useDropPosition.js`:

```js
// Where a moved card goes in its lane. The board may hide cards with its filters, so a move is worked out against
// every card of the lane in manual order, from the visible card the moved one now follows or precedes, and the
// hidden cards keep their places.

// The 0-based position in lane, every code of the target lane in manual order with the hidden ones, for code put
// right after the card after or, at the top of the visible cards, right before the card before. lane may hold code
// itself. With neither neighbor the card goes to the bottom.
function dropPosition(lane, code, { after = null, before = null } = {}) {
  const others = lane.filter((c) => c !== code);
  if (after !== null && others.includes(after)) return others.indexOf(after) + 1;
  if (before !== null && others.includes(before)) return others.indexOf(before);
  return others.length;
}

// The board's tickets with the card code moved into column at position in that lane, every other card in its
// order. The moved card is a copy with its new column, and tickets is left as it was.
function placeCard(tickets, code, column, position) {
  const card = tickets.find((t) => t.code === code);
  if (!card) return tickets;
  const rest = tickets.filter((t) => t.code !== code);
  const lane = rest.filter((t) => t.column === column);
  let at = rest.length;
  if (position < lane.length) at = rest.indexOf(lane[position]);
  else if (lane.length) at = rest.indexOf(lane[lane.length - 1]) + 1;
  return [...rest.slice(0, at), { ...card, column }, ...rest.slice(at)];
}

export function useDropPosition() {
  return { dropPosition, placeCard };
}
```

- [x] **Step 6: Run it, watch it pass.** `npm --prefix /storage/development/lioneil/diskette/web test` → `Tests  9 passed (9)`.
- [x] **Step 7: Write the failing hints test.** Create `web/tests/useHints.test.js`:

```js
import { readFileSync } from 'node:fs';
import { Marked } from 'marked';
import { describe, expect, it } from 'vitest';
import { useHints } from '@/composables/useHints.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const markdown = new Marked({ gfm: true, async: false }, { extensions: useHints().markedHints });
const count = (html, text) => html.split(text).length - 1;

describe('markedHints', () => {
  it('renders the feature template comments as hint lines and its placeholders as hints', () => {
    const html = markdown.parse(read('./fixtures/template-feature.md'));
    expect(count(html, '<p><span class="dk-hint">')).toBe(3);
    expect(html).toContain('<span class="dk-hint">specific role</span>');
    expect(html).not.toContain('<!--');
    expect(html).not.toContain('&lt;');
  });

  it('renders a hint inside a list item', () => {
    expect(markdown.parse('1. <!-- next action -->\n')).toContain('<span class="dk-hint">next action</span>');
  });

  it('writes a comment holding markup as text', () => {
    expect(markdown.parse('<!-- <img src=x onerror=alert(1)> -->\n')).toBe(
      '<p><span class="dk-hint">&lt;img src=x onerror=alert(1)&gt;</span></p>\n',
    );
  });

  it('leaves a comment in code as code', () => {
    expect(markdown.parse('`<!-- x -->`\n')).toBe('<p><code>&lt;!-- x --&gt;</code></p>\n');
  });

  it('leaves links, inline HTML tags and URLs in angle brackets alone', () => {
    const html = markdown.parse('<https://example.com> and <em>this</em>\n');
    expect(html).not.toContain('dk-hint');
  });
});
```

- [x] **Step 8: Run it, watch it fail.** `npm --prefix /storage/development/lioneil/diskette/web test` → FAIL: `Failed to resolve import "@/composables/useHints.js"`.
- [x] **Step 9: Implement.** Create `web/src/composables/useHints.js`:

```js
// The guidance a template writes into a ticket's Markdown: comments such as <!-- what should happen --> and
// placeholders such as <specific role>. The drawer and the editor show each as a greyed hint, and the editor saves it
// back exactly as written.

// A comment, and a placeholder: words in angle brackets, never a bare inline HTML tag, a URL or an email address.
const COMMENT = '<!--[\\s\\S]*?-->';
const PLACEHOLDER =
  '<(?![a-z][a-z0-9+.-]*:)(?!(?:b|i|u|s|em|strong|code|kbd|sub|sup|mark|small|del|ins|span|br)>)[a-z][^<>=@\\n]*>';

// A hint at the start of the text, and a comment alone on its line. marked asks where the next one may start: a
// line comment only after a line break, so a comment inside a line never ends the paragraph before it.
const HINT = new RegExp(`^(?:${COMMENT}|${PLACEHOLDER})`, 'i');
const LINE = new RegExp(`^ {0,3}(${COMMENT})[ \\t]*(?:\\n+|$)`);
const NEXT_LINE = new RegExp(`\\n {0,3}${COMMENT}[ \\t]*(?:\\n|$)`);
const hintStart = (src) => src.indexOf('<');
const lineStart = (src) => {
  const i = src.search(NEXT_LINE);
  return i < 0 ? i : i + 1;
};

// The words of a hint, without its markers and the spaces around them.
const hintText = (raw) => (raw.startsWith('<!--') ? raw.slice(4, -3) : raw.slice(1, -1)).trim();

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const hintHtml = (raw) => `<span class="dk-hint">${hintText(raw).replace(/[&<>"]/g, (c) => ENTITIES[c])}</span>`;

// marked extensions that render each hint as a dk-hint span holding its words as escaped text. A comment alone on
// its line is a paragraph of its own.
const markedHints = [
  {
    name: 'hintLine',
    level: 'block',
    start: lineStart,
    tokenizer(src) {
      const m = LINE.exec(src);
      if (m) return { type: 'hintLine', raw: m[0], text: m[1] };
    },
    renderer: (token) => `<p>${hintHtml(token.text)}</p>\n`,
  },
  {
    name: 'hint',
    level: 'inline',
    start: hintStart,
    tokenizer(src) {
      const m = HINT.exec(src);
      if (m) return { type: 'hint', raw: m[0] };
    },
    renderer: (token) => hintHtml(token.raw),
  },
];

export function useHints() {
  return { HINT, LINE, hintStart, lineStart, hintText, markedHints };
}
```

- [x] **Step 10: Run it, watch it pass.** `npm --prefix /storage/development/lioneil/diskette/web test` → `Tests  14 passed (14)`.
- [x] **Step 11: Hints in the rendered view.** In `web/src/composables/useMarkdown.js`, change `import { marked } from 'marked';` to `import { Marked } from 'marked';`, add `import { useHints } from '@/composables/useHints.js';`, add above `const SAFE_EXTERNAL`:

```js
// marked with the hint extensions, so a template's comments and placeholders render as greyed hints.
const markdown = new Marked({ gfm: true, async: false }, { extensions: useHints().markedHints });
```

and in `paint()` change `marked.parse(stripFrontmatter(props.source), { gfm: true, async: false })` to `markdown.parse(stripFrontmatter(props.source))`. DOMPurify's defaults already allow `span` with `class`, so its call stays as it is. In `web/src/styles/app.css` add the shared hint rule, which reaches HTML inserted at runtime by both `Markdown.vue` and the editor: `.dk-hint { color: var(--text-dim); font-style: italic; }` and `.ProseMirror .dk-hint.ProseMirror-selectednode { outline: var(--focus-width) solid var(--accent); border-radius: var(--radius-sm); }`, or the approved mockup's version of these two rules in `styles/editing.css`.
- [x] **Step 12: Write the failing fidelity test.** Create `web/tests/useEditorKit.test.js`:

```js
// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { useEditorKit } from '@/composables/useEditorKit.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const { createEditor, fidelity } = useEditorKit();

describe('fidelity', () => {
  for (const name of ['plain', 'tasks', 'template-feature', 'template-bug', 'template-task']) {
    it(`opens ${name}.md visually and gives it back unchanged`, () => {
      const body = read(`./fixtures/${name}.md`);
      const { serialized, needsMarkdown } = fidelity(body);
      expect(needsMarkdown).toBe(false);
      expect(serialized.trimEnd()).toBe(body.trimEnd());
    });
  }

  it('opens a table it would pad on the Markdown tab', () => {
    expect(fidelity(read('./fixtures/table.md')).needsMarkdown).toBe(true);
  });

  it('ignores trailing whitespace', () => {
    expect(fidelity('One line.\n\n\n').needsMarkdown).toBe(false);
  });
});

describe('hints', () => {
  it('holds each comment, placeholder and written checkbox of the feature template as a hint', () => {
    const editor = createEditor(read('./fixtures/template-feature.md'));
    const hints = [];
    editor.state.doc.descendants((node) => {
      if (node.type.name === 'hint') hints.push(node.attrs.raw);
    });
    editor.destroy();
    expect(hints.filter((raw) => raw.startsWith('<!--'))).toHaveLength(3);
    expect(hints).toContain('<specific role>');
    expect(hints).toContain('[ ]');
  });
});
```

Each fixture is read through the `read` helper, since Vite rewrites a `new URL()` whose path is written as a template string, and that read then fails.
- [x] **Step 13: Run it, watch it fail.** `npm --prefix /storage/development/lioneil/diskette/web test` → FAIL: `Failed to resolve import "@/composables/useEditorKit.js"`; the other two files still pass.
- [x] **Step 14: Implement.** Create `web/src/composables/useEditorKit.js`:

```js
import { Editor, Extension, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Markdown } from '@tiptap/markdown';
import { useHints } from '@/composables/useHints.js';

// The visual editor for a ticket's body: TipTap, reading and writing Markdown. Only the body editor loads this file,
// and only through import(), so TipTap is built as a chunk of its own that the board's first load leaves out.

const { HINT, LINE, hintStart, lineStart, hintText } = useHints();

// What the editor keeps exactly as written: a hint, or a checkbox written as text, such as the [ ] of a numbered
// list, which the Markdown writer would otherwise escape.
const KEPT = new RegExp(`${HINT.source}|^\\[[ xX]\\](?= )`, 'i');
const shown = (raw) => (raw.startsWith('[') ? raw : hintText(raw));

// A hint or a kept checkbox: an atom that shows its words greyed and saves back exactly what was written. A comment
// alone on its line is a paragraph holding one.
const Hint = Node.create({
  name: 'hint',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ raw: { default: '<!-- -->' } }),
  parseHTML: () => [{ tag: 'span.dk-hint[data-raw]', getAttrs: (el) => ({ raw: el.dataset.raw }) }],
  renderHTML: ({ node }) => ['span', { class: 'dk-hint', 'data-raw': node.attrs.raw }, shown(node.attrs.raw)],
  markdownTokenizer: {
    name: 'hint',
    level: 'inline',
    start: hintStart,
    tokenize(src) {
      const m = KEPT.exec(src);
      if (m) return { type: 'hint', raw: m[0] };
    },
  },
  parseMarkdown: (token) => ({ type: 'hint', attrs: { raw: token.raw } }),
  renderMarkdown: (node) => node.attrs.raw,
});

const HintLine = Extension.create({
  name: 'hintLine',
  markdownTokenizer: {
    name: 'hintLine',
    level: 'block',
    start: lineStart,
    tokenize(src) {
      const m = LINE.exec(src);
      if (m) return { type: 'hintLine', raw: m[0], text: m[1] };
    },
  },
  parseMarkdown: (token) => ({ type: 'paragraph', content: [{ type: 'hint', attrs: { raw: token.text } }] }),
});

const extensions = () => [
  StarterKit.configure({ link: { openOnClick: false } }),
  TableKit,
  TaskList,
  TaskItem.configure({ nested: true }),
  Hint,
  HintLine,
  Markdown,
];

const trimEnd = (text) => text.replace(/\s+$/, '');

// An editor holding the Markdown text, mounted in element, or headless without one.
function createEditor(text, element = null) {
  return new Editor({ element, extensions: extensions(), content: text, contentType: 'markdown' });
}

// What the visual editor makes of body: the Markdown it would save if nothing were typed, and whether that differs
// from body once trailing whitespace is trimmed from both, which opens the body on the Markdown tab.
function fidelity(body) {
  const editor = createEditor(body);
  const serialized = editor.getMarkdown();
  editor.destroy();
  return { serialized, needsMarkdown: trimEnd(serialized) !== trimEnd(body) };
}

export function useEditorKit() {
  return { createEditor, fidelity };
}
```

StarterKit 3 includes the Link extension, so it is configured there. The `Hint` node and `HintLine` are the 43 lines from `// What the editor keeps` to the end of `HintLine`.
- [x] **Step 15: Run it, watch it pass.** `npm --prefix /storage/development/lioneil/diskette/web test` → `Test Files  3 passed (3)`, `Tests  22 passed (22)`.
- [x] **Step 16: Lint and build.** `npm --prefix /storage/development/lioneil/diskette/web run lint && npm --prefix /storage/development/lioneil/diskette/web run build` exits 0. If `lint:spelling` reports a real name (such as `sortablejs`), add it to the `words` of `web/cspell.json`.
- [x] **Step 17: Commit.** `git add web .github && git commit -m "feat(web): show template hints and check the editor fidelity under Vitest"`.

### Task 16: The API client and the optimistic store

**Files:**
- Modify: `web/src/api/client.js`, `web/src/api/tickets.js`, `web/src/composables/useLiveUpdates.js`, `web/src/composables/useMeta.js`
- Create: `web/src/api/sprints.js`, `web/src/composables/useSprints.js`, `web/src/composables/useTicketWrites.js`

**Interfaces:**
- Consumes: `useBoard() => { tickets: Ref<Ticket[]>, ... }`, `useToast() => { toast(message, kind = 'success') }` (kinds success, info, warning), `useDropPosition().placeCard(tickets, code, column, position)`.
- Produces: `request(url, init?)`, `json(url)`, `send(method, url, body?) => Promise<object | null>` (an Error from a refusal has `message`, `hint`, `code`, `status`, `hash`, `content`); `createTicket(fields)`, `editTicket(code, fields, expectedHash)`, `moveTicket(code, column, position | null)`, `linkTicket(code, kind, target)`, `unlinkTicket(code, kind, target)`, `addDocument(code, kind)`, `archiveTicket(code)`, `deleteTicket(code)`, `listSprints()`; `useSprints() => { sprints: Ref<Sprint[]>, loadSprints() }`; `useMeta() => { meta, loadMeta, canWrite: ComputedRef<boolean> }`; `useLiveUpdates() => { ..., lastEvent: Ref<{kind, code, hash} | null> }`; `useTicketWrites(open?: Ref<Ticket | null>) => { setFields(code, fields, said), saveEdit(code, fields, hash, said) => {saved} | {conflict} | {error}, move(code, column, position | null), create(fields), link(code, kind, target), unlink(code, shownLink), addDoc(code, kind), archive(code), remove(code), isOwn(code, hash) => Promise<boolean> }`.

Reuse and confidence: the store keeps one module-level copy like `useBoard` and writes to `useBoard().tickets`, which the board, the palette and the filters all read. The code below passed `eslint`, `prettier --check` and `cspell` with this repo's configuration in a scratch copy on 2026-10-30. Rejected: a store per component, which would leave the card and the drawer out of step.

- [x] **Step 1: The client.** Replace `web/src/api/client.js` with:

```js
// The server's API. Every call throws an Error with the API's message and hint, and for a conflict the ticket file's
// current hash and content.

async function fail(res) {
  const body = await res.json().catch(() => ({}));
  const info = body.error || {};
  const err = new Error(info.message || `HTTP ${res.status}`);
  err.hint = info.hint || '';
  err.code = info.code || '';
  err.status = res.status;
  err.hash = info.hash || '';
  err.content = info.content || '';
  return err;
}

export async function request(url, init) {
  let res;
  try {
    res = await fetch(url, init);
  } catch {
    const err = new Error('Cannot reach the server.');
    err.hint = 'Run diskette serve in the project folder.';
    throw err;
  }
  if (!res.ok) throw await fail(res);
  return res;
}

export const json = async (url) => (await request(url)).json();

// Sends body, when given, as JSON with method, and returns the answer's JSON, or null for an answer with no body.
export async function send(method, url, body) {
  const init = { method };
  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  const res = await request(url, init);
  return res.status === 204 ? null : res.json();
}
```

Replace `web/src/api/tickets.js` with:

```js
import { json, send } from '@/api/client.js';

const ticketUrl = (code, rest = '') => `/api/v1/tickets/${encodeURIComponent(code)}${rest}`;

export function listTickets(q, all) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (all) params.set('all', '1');
  const qs = params.toString();
  return json(`/api/v1/tickets${qs ? `?${qs}` : ''}`);
}

export const getTicket = (code) => json(ticketUrl(code));

// fields holds title and any of type, priority, assignee, points, sprint, column and body.
export const createTicket = (fields) => send('POST', '/api/v1/tickets', fields);

// fields holds only the fields to change. expectedHash is the hash the change started from.
export const editTicket = (code, fields, expectedHash) =>
  send('PATCH', ticketUrl(code), { ...fields, expected_hash: expectedHash });

// position is the 0-based place in the column's lane, or null to leave the order alone.
export const moveTicket = (code, column, position) =>
  send('POST', ticketUrl(code, '/move'), position == null ? { column } : { column, position });

export const linkTicket = (code, kind, target) => send('POST', ticketUrl(code, '/links'), { kind, target });

export const unlinkTicket = (code, kind, target) => send('DELETE', ticketUrl(code, '/links'), { kind, target });

export const addDocument = (code, kind) => send('POST', ticketUrl(code, '/docs'), { kind });

export const archiveTicket = (code) => send('DELETE', ticketUrl(code));

export const deleteTicket = (code) => send('DELETE', ticketUrl(code, '?hard=1'));
```

Create `web/src/api/sprints.js`:

```js
import { json } from '@/api/client.js';

export const listSprints = () => json('/api/v1/sprints');
```

- [x] **Step 2: Sprints, `canWrite` and `lastEvent`.** Create `web/src/composables/useSprints.js`:

```js
import { ref } from 'vue';
import { listSprints } from '@/api/sprints.js';

// The project's sprints, loaded once and shared by the drawer's Sprint menu and the New ticket modal, which offer the
// planned and active ones. A failed load is tried again by the next call.
const sprints = ref([]);
let loading = null;

function loadSprints() {
  loading ??= listSprints()
    .then((list) => {
      sprints.value = list;
    })
    .catch(() => {
      loading = null;
    });
  return loading;
}

export function useSprints() {
  return { sprints, loadSprints };
}
```

In `web/src/composables/useMeta.js`, import `computed` beside `ref`, add after `const meta = ref(null);`:

```js
// Whether this board may change tickets: the server says no to a board opened from another device.
const canWrite = computed(() => meta.value?.can_write === true);
```

and return `{ meta, loadMeta, canWrite }`. In `web/src/composables/useLiveUpdates.js`, the comment above `refreshed` ends `... pulse when any change arrived. lastEvent is the latest event, which an open edit compares with the hash it began from.`, add `const lastEvent = ref(null);` after `const pulse = ref(0);`, set `lastEvent.value = event;` in `onEvent` right after `const act = dispatch(event, openCode());`, and return `{ start, retry, connected, refreshed, pulse, lastEvent }`.
- [x] **Step 3: The optimistic store.** Create `web/src/composables/useTicketWrites.js`:

```js
import {
  addDocument,
  archiveTicket,
  createTicket,
  deleteTicket,
  editTicket,
  getTicket,
  linkTicket,
  moveTicket,
  unlinkTicket,
} from '@/api/tickets.js';
import { useBoard } from '@/composables/useBoard.js';
import { useDropPosition } from '@/composables/useDropPosition.js';
import { useToast } from '@/composables/useToast.js';

// Every change the board makes to a ticket. A field change shows on the card, and on the open ticket when there is
// one, as soon as it is chosen; when the server refuses it, the old value is shown again and a toast gives the
// reason.

// The fields a card holds, which a saved ticket replaces. A field the answer leaves out is one the change cleared.
const CARD_KEYS = [
  'code',
  'column',
  'title',
  'type',
  'priority',
  'assignee',
  'reporter',
  'labels',
  'points',
  'due',
  'parent',
  'sprint',
  'order',
  'created',
  'updated',
  'resolved',
  'path',
  'hash',
];

// The kind the other ticket's file holds for a link the drawer shows as an inverse.
const HELD = { 'blocked-by': 'blocks', 'duplicated-by': 'duplicates' };

const { tickets } = useBoard();
const { placeCard } = useDropPosition();
const { toast } = useToast();

// The hashes this board's own writes produced, so their echo on the event stream is not taken for a change on disk,
// and the write still waiting on each code.
const own = new Set();
const pending = new Map();

// Runs request for code and keeps the hash of the ticket it returns as this board's own.
async function run(code, request) {
  const sent = request();
  pending.set(code, sent);
  try {
    const saved = await sent;
    if (saved?.hash) own.add(saved.hash);
    return saved;
  } finally {
    if (pending.get(code) === sent) pending.delete(code);
  }
}

const pick = (from, keys) => Object.fromEntries(keys.map((k) => [k, from[k]]));
const withoutBody = (fields) => Object.fromEntries(Object.entries(fields).filter(([k]) => k !== 'body'));

// Copies fields onto the card code and returns what they were, or null when the board has no such card.
function patchCard(code, fields) {
  const i = tickets.value.findIndex((t) => t.code === code);
  if (i < 0) return null;
  const before = pick(tickets.value[i], Object.keys(fields));
  tickets.value = tickets.value.with(i, { ...tickets.value[i], ...fields });
  return before;
}

// Whether the event for code carrying hash is the echo of this board's own write, once the write on code settles.
async function isOwn(code, hash) {
  await pending.get(code)?.catch(() => {});
  return own.has(hash);
}

const fail = (e) => toast(e.message, 'warning');

// open is the ref of the ticket the drawer shows, or null where no ticket is open.
export function useTicketWrites(open = null) {
  const isOpen = (code) => open?.value?.code === code;

  // Copies fields onto the open ticket when it is code, and returns what they were.
  function patchOpen(code, fields) {
    if (!isOpen(code)) return null;
    const before = pick(open.value, Object.keys(fields));
    open.value = { ...open.value, ...fields };
    return before;
  }

  // Puts a saved ticket on its card and on the open ticket, which keeps its links, documents and comments.
  function settle(saved) {
    patchCard(saved.code, pick(saved, CARD_KEYS));
    if (isOpen(saved.code)) open.value = { ...open.value, ...pick(saved, CARD_KEYS), body: saved.body };
  }

  // Fetches the open ticket again after a change to its links or documents, which a saved ticket does not hold.
  async function reload(code) {
    if (isOpen(code)) open.value = await getTicket(code);
  }

  // Changes fields of the ticket code with the hash held for it now. On a 409 it fetches the ticket and tries once
  // more with the new hash, so another writer's change to some other field never stops the user.
  async function setFields(code, fields, said) {
    const hash = isOpen(code) ? open.value.hash : tickets.value.find((t) => t.code === code)?.hash;
    const card = patchCard(code, fields);
    const shown = patchOpen(code, fields);
    try {
      let saved;
      try {
        saved = await run(code, () => editTicket(code, fields, hash));
      } catch (e) {
        if (e.status !== 409) throw e;
        const fresh = await getTicket(code);
        saved = await run(code, () => editTicket(code, fields, fresh.hash));
      }
      settle(saved);
      toast(said);
      return saved;
    } catch (e) {
      if (card) patchCard(code, card);
      if (shown) patchOpen(code, shown);
      fail(e);
      return null;
    }
  }

  // Saves an edit of the title or the body that started from hash. A 409 is handed back for the user to choose what
  // happens next, so it is neither retried nor shown as a toast. Returns { saved }, { conflict } or { error }.
  async function saveEdit(code, fields, hash, said) {
    const card = patchCard(code, withoutBody(fields));
    const shown = patchOpen(code, fields);
    try {
      const saved = await run(code, () => editTicket(code, fields, hash));
      settle(saved);
      toast(said);
      return { saved };
    } catch (e) {
      if (card) patchCard(code, card);
      if (shown) patchOpen(code, shown);
      if (e.status === 409) return { conflict: e };
      fail(e);
      return { error: e };
    }
  }

  // Moves the card code to position in column's lane, or with a null position to the bottom of it. The card moves
  // at once and goes back when the server refuses.
  async function move(code, column, position) {
    const card = tickets.value.find((t) => t.code === code);
    if (!card) return null;
    const from = { column: card.column, position: tickets.value.filter((t) => t.column === card.column).indexOf(card) };
    tickets.value = placeCard(tickets.value, code, column, position ?? Infinity);
    const shown = patchOpen(code, { column });
    try {
      const saved = await run(code, () => moveTicket(code, column, position));
      settle(saved);
      toast(column === from.column ? `Moved ${code} within ${column}` : `Moved ${code} to ${column}`);
      return saved;
    } catch (e) {
      tickets.value = placeCard(tickets.value, code, from.column, from.position);
      if (shown) patchOpen(code, shown);
      fail(e);
      return null;
    }
  }

  // Creates a ticket from fields and puts its card at the bottom of its lane.
  async function create(fields) {
    try {
      const saved = await run('', () => createTicket(fields));
      tickets.value = [...tickets.value, pick(saved, CARD_KEYS)];
      toast(`Created ${saved.code}`);
      return saved;
    } catch (e) {
      fail(e);
      return null;
    }
  }

  async function link(code, kind, target) {
    try {
      await run(code, () => linkTicket(code, kind, target));
      await reload(code);
      toast(`Linked ${code} to ${target}`);
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  }

  // Removes a link the drawer of code shows. A link the other ticket holds, shown here as blocked-by or
  // duplicated-by, is removed from that ticket's file.
  async function unlink(code, shownLink) {
    const held = HELD[shownLink.kind];
    const [from, kind, target] = held ? [shownLink.code, held, code] : [code, shownLink.kind, shownLink.code];
    try {
      await run(from, () => unlinkTicket(from, kind, target));
      await reload(code);
      toast(`Unlinked ${code} and ${shownLink.code}`);
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  }

  async function addDoc(code, kind) {
    try {
      const doc = await run(code, () => addDocument(code, kind));
      await reload(code);
      toast(`Added a ${kind} to ${code}`);
      return doc;
    } catch (e) {
      fail(e);
      return null;
    }
  }

  async function archive(code) {
    try {
      await run(code, () => archiveTicket(code));
      tickets.value = tickets.value.filter((t) => t.code !== code);
      toast(`Archived ${code}`);
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  }

  async function remove(code) {
    try {
      await run(code, () => deleteTicket(code));
      tickets.value = tickets.value.filter((t) => t.code !== code);
      toast(`Deleted ${code}`);
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  }

  return { setFields, saveEdit, move, create, link, unlink, addDoc, archive, remove, isOwn };
}
```

- [x] **Step 4: Check.** `npm --prefix /storage/development/lioneil/diskette/web run lint && npm --prefix /storage/development/lioneil/diskette/web test && npm --prefix /storage/development/lioneil/diskette/web run build` exits 0. Nothing calls the new writes yet; the next tasks use them and prove them in the browser.
- [x] **Step 5: Commit.** `git add web/src && git commit -m "feat(web): add the write calls and an optimistic ticket store"`.

### Task 17: Controls, the confirm dialog and the live region

**Files:**
- Create: `web/src/components/controls/TextField.vue`, `web/src/components/controls/TextArea.vue`, `web/src/components/controls/ConfirmDialog.vue`, `web/src/composables/useConfirm.js`, `web/src/components/shells/LiveRegion.vue`, `web/src/composables/useAnnounce.js`, and each Lucide icon the approved mockup uses that `web/src/components/icons/` lacks (DEV-0016's mockup uses `plus`, `ellipsis`, `archive` and `trash-2`; check `editing.css` and `app.js` for others)
- Modify: `web/src/composables/useFocusTrap.js`, `web/src/composables/useDropMenu.js`, `web/src/composables/useEscapeClose.js`, `web/src/components/ticket/ItemDetail.vue`, `web/src/App.vue`

**Interfaces:**
- Consumes: `Modal.vue` (props `title`, `label`, `backdropClass`, `dialogClass`; emits `close`; Escape, the backdrop and its close button emit `close`), `Button.vue` (props `variant`, `size`, `iconOnly`), `useOverlay() => { active, isAnyOpen, open(name), close({ restore }) }`.
- Produces: `TextField.vue` (`v-model` string; props `label`, `type` text, number or date, `placeholder`, `error`; emits `commit` on Enter and `cancel` on Escape, with the default of both keys prevented so the drawer's Escape handler leaves the drawer open; other attributes go to the input); `TextArea.vue` (`v-model`, prop `label`, attributes to the textarea); `useConfirm() => { request, typedText, isOpen, ready, ask({ title, message, action, typed? }) => Promise<boolean>, confirm(), cancel() }`; `ConfirmDialog.vue`; `useAnnounce() => { message, announce(text) }`; `LiveRegion.vue`.

- [x] **Step 1: The two composables.** Create `web/src/composables/useConfirm.js`:

```js
import { computed, ref } from 'vue';
import { useOverlay } from '@/composables/useOverlay.js';

// The app's one confirm dialog. ask shows it and resolves true when the user confirms, and false when they cancel or
// close it. typed, when set, is the text to type before the confirm button works, such as a ticket's code.
const request = ref(null);
const typedText = ref('');
let settle = null;

const { active, open, close } = useOverlay();
const isOpen = computed(() => active.value === 'confirm' && request.value !== null);
const ready = computed(() => !request.value?.typed || typedText.value === request.value.typed);

function ask({ title, message, action, cancel = 'Cancel', typed = '' }) {
  settle?.(false);
  request.value = { title, message, action, cancel, typed };
  typedText.value = '';
  open('confirm');
  return new Promise((resolve) => {
    settle = resolve;
  });
}

function finish(ok) {
  const done = settle;
  settle = null;
  request.value = null;
  close();
  done?.(ok);
}

const confirm = () => ready.value && finish(true);
const cancel = () => finish(false);

export function useConfirm() {
  return { request, typedText, isOpen, ready, ask, confirm, cancel };
}
```

Create `web/src/composables/useAnnounce.js`:

```js
import { nextTick, ref } from 'vue';

// What a screen reader is told next: the live region in the app reads message whenever it changes.
const message = ref('');

// Sets the message, clearing it first so the same words are read again.
async function announce(text) {
  message.value = '';
  await nextTick();
  message.value = text;
}

export function useAnnounce() {
  return { message, announce };
}
```

- [x] **Step 2: A menu inside a dialog or the drawer.** A `DropMenu` panel is teleported to `body`, outside a trapped dialog. In `web/src/composables/useFocusTrap.js`, at the top of `onKey`, after `if (e.key !== 'Tab' || !toValue(active)) return;`, add:

```js
    // A menu opened from inside the container is teleported out of it and handles Tab itself.
    if (document.activeElement?.closest('.dk-menu')) return;
```

In `web/src/composables/useDropMenu.js`, change `else if (e.key === 'Tab') close(false);` to `else if (e.key === 'Tab') close(true);`, so Tab gives the focus back to the menu's button and the browser then moves on from there. In `web/src/composables/useEscapeClose.js`, change the first line of `onKey` to `if (e.key !== 'Escape' || document.activeElement?.closest('.dk-menu')) return;` and add to its comment `Escape in an open menu closes only the menu.` Finally, a confirm opens over the drawer, whose own trap would take every Tab first: in `ItemDetail.vue`, import `useOverlay`, take `const { isAnyOpen } = useOverlay();`, and change `useFocusTrap(panel, () => true);` to `useFocusTrap(panel, () => !isAnyOpen.value);`. This is also the fix this repo's ticket DEV-0029 describes for Settings and the palette over the drawer.
- [x] **Step 3: The controls and the dialog.** Build `TextField.vue`, `TextArea.vue` and `ConfirmDialog.vue` to the props and events in **Interfaces** above. **Markup and CSS from the approved mockup**: the text field and textarea follow the mockup's inline field markup in `app.js` (Gesso's `field-text` and `textarea` kits) with the `editing.css` rules for them; `ConfirmDialog.vue` is a `Modal` titled `request.title` with the mockup's confirm markup: the message, then, when `request.typed` is set, a `TextField` labelled `Type <code> to confirm` bound to `typedText` whose `commit` calls `confirm`, then a right-aligned foot with the cancel button (`request.cancel`, ghost, calls `cancel`, focused when the dialog opens unless a typed field is shown) and, right-most, the action button (`request.action`, primary, disabled until `ready`). The Modal's `close` calls `cancel`. `LiveRegion.vue` renders `<p class="sr-only" aria-live="polite">{{ message }}</p>` from `useAnnounce`. Copy each icon from https://lucide.dev/icons/ into `components/icons/Icon<Name>.vue` in the shape of `IconX.vue`: the `<!-- Lucide "name", https://lucide.dev/icons/name -->` comment, one `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">` with the icon's paths.
- [x] **Step 4: Mount them.** In `web/src/App.vue`, import `ConfirmDialog` and `LiveRegion` and render `<ConfirmDialog />` and `<LiveRegion />` after `<Toaster />`.
- [x] **Step 5: Check.** `npm --prefix /storage/development/lioneil/diskette/web run lint && npm --prefix /storage/development/lioneil/diskette/web run build` exits 0. In the dev setup (`cd /storage/development/lioneil/diskette && go run ./cmd/diskette serve` in one terminal and `npm --prefix web run dev` in another, then http://localhost:5173/board), open the toolbar's Type filter menu, press Tab: expect the focus on the Type button's right neighbor and the menu closed.
- [x] **Step 6: Commit.** `git add web/src && git commit -m "feat(web): add text controls, a confirm dialog and a live region"`.

### Task 18: The drawer's field controls

**Files:**
- Create: `web/src/composables/useTicketFields.js`
- Modify: `web/src/components/ticket/TicketMeta.vue`, `web/src/components/ticket/ItemDetail.vue`, `web/src/composables/useTicketPanel.js`

**Interfaces:**
- Consumes: `useTicketWrites(open) => { setFields(code, fields, said) => Promise<Ticket | null>, move(code, column, position | null) => Promise<Ticket | null>, ... }`; `useMeta() => { meta, canWrite }` (`meta.team: [{handle, name, kind?}]`, `meta.columns`); `useSprints() => { sprints, loadSprints() }`; `useBoard() => { tickets, columnTitle(name) }`; `DropMenu.vue` (props `items: [{key, label, checked, handle?, nobody?}]`, `role`, `keepOpen`; emits `pick(key)`; slot `trigger` with `{ open, toggle }`); `TextField.vue`.
- Produces: `useTicketPanel(...)` also returns `writes` (the store bound to the open ticket ref inside it, `useTicketWrites(ticket)`); `ItemDetail.vue` passes `:writes="writes"` to the drawer's children; `useTicketFields(ticket: () => Ticket, writes) => { canWrite, menus: ComputedRef<{ type, priority, column, assignee, sprint, parent: Item[] }>, pick(field, key), setPoints(text), setDue(text), addLabel(text), removeLabel(label) }`.

- [x] **Step 1: The store in the panel.** In `web/src/composables/useTicketPanel.js`, import `useTicketWrites` and add `const writes = useTicketWrites(ticket);` after the `useTicket()` line (it receives the raw `ticket` ref, so its changes show through `shown`), and return `writes` with the rest. In `ItemDetail.vue`, take `writes` from `useTicketPanel` and pass `:writes="writes"` to `TicketMeta`.
- [x] **Step 2: The behaviour.** Create `web/src/composables/useTicketFields.js` exporting `useTicketFields(ticket, writes)`, where `ticket()` returns the open ticket:
  - `menus.type`: feature, task, bug, epic. `menus.priority`: Highest, High, Medium, Low, Lowest. `menus.column`: the non-hidden columns of `meta.columns` with `columnTitle(name)` labels. `menus.assignee`: each `meta.team` member with `handle` set (the avatar leads the row and the tick replaces it), then `{ key: '', label: 'Unassigned', nobody: true }`. `menus.sprint`: `{ key: '', label: 'No sprint' }`, then each sprint in `sprints` whose `state` is `planned` or `active`, labelled `<code> <name>`; `loadSprints()` is called when the composable starts. `menus.parent`: `{ key: '', label: 'No parent' }`, then every ticket on the board with `type === 'epic'` other than this one, labelled `<code> <title>`. Each item's `checked` is whether it is the ticket's current value.
  - `pick(field, key)`: nothing when `key` is the current value. `column` calls `writes.move(code, key, null)`, which toasts `Moved <code> to <column>`. Every other field calls `writes.setFields(code, { [field]: key }, said)` with `said`: type `<code> is now a <key>`; priority `<code> priority set to <key>`; assignee `<code> assigned to <key>` or `<code> unassigned`; sprint `<code> added to <key>` or `<code> taken out of its sprint`; parent `<code> parent set to <key>` or `<code> has no parent`.
  - `setPoints(text)`: a whole number of zero or more that differs from `points` calls `setFields(code, { points: n }, '<code> set to <n> points')`; anything else, the empty field included, restores the shown value without a request, since the API cannot clear points.
  - `setDue(text)`: `YYYY-MM-DD` or empty, when it differs from `due`, calls `setFields(code, { due: text }, text ? '<code> due <text>' : '<code> has no due date')`.
  - `addLabel(text)` and `removeLabel(label)`: send the whole new list, `setFields(code, { labels }, 'Labels of <code> set to <labels joined with ", ">')`, or `'<code> has no labels'` for an empty list. A blank or repeated label sends nothing.
- [x] **Step 3: The component.** In `TicketMeta.vue`, take `writes` as a prop (`{ type: Object, default: null }`) and call `useTicketFields(() => props.ticket, props.writes)`. With `canWrite` false, the grid stays exactly as it is today. With `canWrite` true, Type, Priority, Column, Assignee, Sprint and Parent are `DropMenu`s with `role="menuitemradio"` and `:keep-open="false"` whose trigger is the existing `dk-pick` value markup made a button; Points and Due are `TextField`s (`type="number"` and `type="date"`) whose `commit` and blur call `setPoints` and `setDue`; Labels are the label chips with a remove button each (label `Remove the label <label>`) and an "Add label" `TextField` whose `commit` calls `addLabel`. Every row shows even when the field is empty. **Markup and CSS from the approved mockup** (`renderDrawer()`'s field rows and `pickBtn()` in `app.js`, the field rules in `styles/editing.css`).
- [x] **Step 4: Check.** Build and serve a scratch repo with one ticket: `cd /storage/development/lioneil/diskette && make web && SCR=/tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board && rm -rf $SCR && mkdir -p $SCR/repo && go build -o $SCR/diskette ./cmd/diskette && cd $SCR/repo && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && $SCR/diskette init --key ABC --name Shop && $SCR/diskette team add bob --name 'Bob Builder' && $SCR/diskette new 'Cache the config' && git add -A && git commit -qm seed && $SCR/diskette serve --port 7701`. Open http://localhost:7701/board/ABC-0001. Change Priority to High with the keyboard: expect the toast `ABC-0001 priority set to High` and, in a second terminal with the same `SCR`, `git -C $SCR/repo diff` showing `-priority: Medium` / `+priority: High` and the `updated:` line. Change Column to todo: expect `Moved ABC-0001 to todo` and the card in Todo. Stop the server with Ctrl+C and `rm -rf $SCR`.
- [x] **Step 5: Commit.** `npm --prefix web run lint && npm --prefix web test && npm --prefix web run build` exit 0; `git add web/src && git commit -m "feat(web): edit a ticket's fields from the drawer"`.

### Task 19: The edit session and the inline title

**Files:**
- Create: `web/src/composables/useEditSession.js`, `web/src/components/ticket/ConflictNotice.vue`, `web/src/composables/useTitleEdit.js`, `web/src/components/ticket/TicketTitle.vue`
- Modify: `web/src/components/ticket/ItemDetail.vue`

**Interfaces:**
- Consumes: `writes.saveEdit(code, fields, hash, said) => Promise<{ saved } | { conflict: Error & { hash, content } } | { error }>`, `writes.isOwn(code, hash) => Promise<boolean>`, `useLiveUpdates().lastEvent`, `useConfirm().ask({ title, message, action }) => Promise<boolean>`, `useCopy().copy(text, said) => Promise<boolean>`, `TextField.vue`.
- Produces: `useEditSession(ticket: () => Ticket, field: 'title' | 'body', writes) => { state: Ref<'idle' | 'editing' | 'changed' | 'conflict'>, base: Ref<{ hash, value }>, theirs: ComputedRef<string>, start(), save(value, said) => Promise<boolean>, keepMine(value, said), takeTheirs(), copyMine(value), reload(draft) => Promise<string | null>, finish() }`; `ConflictNotice.vue` (props `code`, `state`, `theirs`, `markdown: Boolean`; emits `keep`, `take`, `copy`, `reload`); `useTitleEdit(ticket: () => Ticket, writes) => { editing, draft, error, session, begin(), commit(), cancel() }`; `TicketTitle.vue` (props `ticket`, `writes`).

- [x] **Step 1: The session.** Create `web/src/composables/useEditSession.js` exporting `useEditSession(ticket, field, writes)`, where `ticket()` returns the drawer's ticket (a getter over a component's `ticket` prop; a live update refetches it in place, and the store's optimistic changes show in it):
  - `start()`: `base = { hash: ticket().hash, value: ticket()[field] }`, `state = 'editing'`.
  - A watch on `lastEvent`: while `state` is `editing`, an event for this ticket's code whose `hash` differs from `base.hash` and for which `await writes.isOwn(code, hash)` is false sets `state = 'changed'`.
  - A watch on `ticket().hash`: while editing, a new hash that `isOwn` reports as this board's own, with `ticket()[field]` still equal to `base.value`, becomes `base.hash`, so a change of another field from the drawer never conflicts with this edit.
  - `save(value, said)`: when `value === base.value` it calls `finish()` and sends nothing. Otherwise `writes.saveEdit(code, { [field]: value }, base.hash, said)`: `saved` calls `finish()` and resolves true; `conflict` sets `state = 'conflict'` and keeps `conflict.hash` for Keep mine; `error` keeps the edit open (the store has shown the toast).
  - `keepMine(value, said)`: `base.hash` becomes the conflict's `hash`, then `save(value, said)`.
  - `takeTheirs()`: `finish()`; the drawer already shows the refetched ticket.
  - `copyMine(value)`: `copy(value, 'Copied your edit')`, then `takeTheirs()`.
  - `reload(draft)`: when `draft !== base.value`, `ask({ title: 'Replace your edit with the version on disk?', message: 'Your changes to this field are lost.', action: 'Replace' })` must resolve true, or it resolves null. It then sets `base = { hash: ticket().hash, value: ticket()[field] }`, `state = 'editing'`, and resolves the new draft `ticket()[field]`.
  - `theirs` is `ticket()[field]`, the version on disk. `finish()` sets `state = 'idle'` and forgets the conflict.
- [x] **Step 2: The notice.** `ConflictNotice.vue` renders nothing for `idle` and `editing`. For `changed`, the warning callout `<code> changed on disk` with **Show changes** (toggles the version on disk under the notice: `theirs` through `Markdown.vue` when `markdown` is set, as plain text otherwise) and **Reload** (emits `reload`). For `conflict`, the error callout `<code> changed since you started editing` with **Keep mine**, **Take theirs** and **Copy mine** (emit `keep`, `take`, `copy`). **Markup and CSS from the approved mockup** (the changed-on-disk and 409 notices in the mockup's `app.js` and `styles/editing.css`).
- [x] **Step 3: The title.** `useTitleEdit(ticket, writes)`, with `ticket()` the drawer's ticket, holds `editing`, `draft` and `error`, and a `useEditSession(ticket, 'title', writes)`. `begin()` (only with `canWrite`): `draft = title`, `session.start()`, `editing = true`. `commit()`: a trimmed empty `draft` sets `error = 'A ticket needs a title'` and sends nothing; otherwise `session.save(draft.trim(), 'Renamed <code>')`, which ends the edit when it saves. `cancel()`: `session.finish()`, `editing = false`, `error = ''`. `TicketTitle.vue` renders, inside the existing `h2.kd-title`, the title as a bare `Button` that calls `begin` (Enter and click), or while editing a `ConflictNotice` and a `TextField` (focused, text selected) with `commit` on its `commit` event and on blur, and `cancel` on its `cancel` event. With `canWrite` false it renders the plain title as today. **Markup and CSS from the approved mockup** (the inline title in the mockup's `app.js` and `styles/editing.css`). In `ItemDetail.vue`, replace `<h2 class="kd-title">{{ shown.title }}</h2>` with `<TicketTitle :ticket="shown" :writes="writes" />`; `TicketTitle.vue` calls `useTitleEdit(() => props.ticket, props.writes)`.
- [x] **Step 4: Check.** Build and serve a scratch repo with one ticket: `cd /storage/development/lioneil/diskette && make web && SCR=/tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board && rm -rf $SCR && mkdir -p $SCR/repo && go build -o $SCR/diskette ./cmd/diskette && cd $SCR/repo && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && $SCR/diskette init --key ABC --name Shop && $SCR/diskette team add bob --name 'Bob Builder' && $SCR/diskette new 'Cache the config' && git add -A && git commit -qm seed && $SCR/diskette serve --port 7701`. In a second terminal set the same `SCR`. At http://localhost:7701/board/ABC-0001: click the title, type `Cache it once`, press Enter: expect `Renamed ABC-0001` and `git -C $SCR/repo diff` showing the `title:` line. Click it again, clear it, press Enter: expect `A ticket needs a title` and no change in `git diff`. Press Escape: expect the old title and the drawer still open. Click the title, then in a terminal run `cd $SCR/repo && $SCR/diskette edit ABC-0001 --priority High`: within two seconds expect `ABC-0001 changed on disk` above the field. Press Enter: expect `ABC-0001 changed since you started editing` with the three choices; Keep mine saves the title with priority High kept in the file. Cleanup: Ctrl+C and `rm -rf $SCR`.
- [x] **Step 5: Commit.** `npm --prefix web run lint && npm --prefix web test && npm --prefix web run build` exit 0; `git add web/src && git commit -m "feat(web): edit a ticket's title inline with conflict notices"`.

### Task 20: The description editor

**Files:**
- Create: `web/src/composables/useBodyEditor.js`, `web/src/components/ticket/BodyEditor.vue`
- Modify: `web/src/components/ticket/ItemDetail.vue`, `web/src/composables/useBoardLoad.js`

**Interfaces:**
- Consumes: `import('@/composables/useEditorKit.js')` (only dynamically) `=> { useEditorKit() => { createEditor(text, element), fidelity(body) => { serialized, needsMarkdown } } }`; `useEditSession(ticket: () => Ticket, 'body', writes)` with `start()`, `save(value, said)`, `keepMine(value, said)`, `takeTheirs()`, `copyMine(value)`, `reload(draft)`, `state`, `theirs`; `useConfirm().ask(...)`; `TextArea.vue`; `ConflictNotice.vue`; `Markdown.vue` (props `source`, `path`, `root`).
- Produces: `useBodyEditor(ticket: () => Ticket, writes, { area, mount, scroller }) => { editing, tab, needsMarkdown, draft, session, open(), setTab(name), onKeydown(e), tools, run(name), isActive(name), canRun(name), save(), discard(), keep(), take(), copy(), reload() }`; `BodyEditor.vue` (props `ticket`, `writes`, `root`, `scroller`).

- [x] **Step 1: Preload.** In `web/src/composables/useBoardLoad.js`, after `onMounted(load);` add:

```js
  // The description editor is a chunk of its own; fetch it once the board is idle so opening it is instant.
  onMounted(() => (window.requestIdleCallback ?? setTimeout)(() => import('@/composables/useEditorKit.js')));
```

- [x] **Step 2: The behaviour.** Create `web/src/composables/useBodyEditor.js` exporting `useBodyEditor(ticket, writes, { area, mount, scroller })`, where `ticket()` returns the drawer's ticket, `area` is the editor's container, `mount` the element TipTap mounts in and `scroller` the drawer body:
  - `open()` (only with `canWrite`): keeps `scroller.scrollTop`, loads the kit with `const { useEditorKit } = await import('@/composables/useEditorKit.js')`, runs `fidelity(body)`, calls `session.start()`, sets `draft = body`, `needsMarkdown`, and `tab = needsMarkdown ? 'markdown' : 'visual'`, then after `nextTick` creates the editor on the visual tab with `createEditor(draft, mount)`, listens to its `update` event to note that the visual text changed, and puts `scroller.scrollTop` back.
  - `setTab(name)`: from visual to Markdown, when the visual text changed, `draft = editor.getMarkdown()`; from Markdown to visual, `editor.commands.setContent(draft, { contentType: 'markdown' })` (creating the editor when there is none).
  - The text to save is `editor.getMarkdown()` on the visual tab once the visual text changed, and `draft` otherwise. A text equal to the body the edit started from is never sent: `save()` then just closes.
  - `onKeydown(e)`: Ctrl+Enter or Cmd+Enter calls `save()`; Escape is prevented (so the drawer stays open) and calls `discard()`.
  - Leaving the editor area does not save; only `save()` does.
  - The toolbar: `tools` is the list of groups the approved mockup shows, each item `{ name, label, icon }`: text (`bold` Bold `bold`, `italic` Italic `italic`, `strike` Strikethrough `strikethrough`, `code` Inline code `code`), blocks (`h2` Heading 2 `heading-2`, `h3` Heading 3 `heading-3`, `bullets` Bulleted list `list`, `numbers` Numbered list `list-ordered`, `tasks` Task list `list-todo`, `quote` Quote `text-quote`, `codeBlock` Code block `square-code`), insert (`link` Link `link`, `table` Table `table`, `rule` Divider `minus`) and history (`undo` Undo `undo-2`, `redo` Redo `redo-2`). `run(name)` runs the matching chain command on the editor (`toggleBold`, `toggleItalic`, `toggleStrike`, `toggleCode`, `toggleHeading({ level: 2 })`, `toggleHeading({ level: 3 })`, `toggleBulletList`, `toggleOrderedList`, `toggleTaskList`, `toggleBlockquote`, `toggleCodeBlock`, `setHorizontalRule`, `insertTable({ rows: 3, cols: 3, withHeaderRow: true })`, `undo`, `redo`) and `link` opens the address popover, whose Apply runs `extendMarkRange('link').setLink({ href })` and Remove link runs `unsetLink()`. `isActive(name)` and `canRun(name)` are refs refreshed on the editor's `selectionUpdate` and `transaction` events; formatting is disabled on the Markdown tab.
  - `save()`: `session.save(text, 'Saved the description of <code>')`; on success the editor is destroyed and `editing = false`.
  - `discard()`: closes at once when nothing changed; otherwise `ask({ title: 'Discard your changes?', message: 'Your edit of the description is not saved.', action: 'Discard', cancel: 'Keep editing' })` and closes on true.
  - `keep()`, `take()`, `copy()`, `reload()` call the session's `keepMine(text, said)`, `takeTheirs()`, `copyMine(text)` and `reload(text)`; a draft `reload` resolves replaces `draft` and the editor's content.
  - The editor is destroyed when the edit closes and when the component unmounts.
- [x] **Step 3: The component.** `BodyEditor.vue` replaces the body section of `ItemDetail.vue` (the `div.kd-sec` holding `Markdown` or the "No description" text). Closed, it renders the body through `Markdown.vue` as today; with `canWrite` the rendered body is focusable (`tabindex="0"`, its text still read by screen readers, with an accessible description `Click to edit`), and a click on it (anywhere but a link) or Enter or Space calls `open`. There is no Edit description button. Open, it renders the `ConflictNotice` (with `markdown` set), the bar `Some formatting here can't be edited visually` when `needsMarkdown`, a `role="toolbar"` of icon buttons from `tools` (roving tabindex, `aria-pressed` from `isActive`, disabled from `canRun`, `aria-label` and `title` in plain words, no key hints) with at its right end an icon-only `role="tablist"` of **Visual** (Lucide `type`) and **Markdown** (Lucide `hash`) named by `aria-label` and `title`, the link popover, the TipTap mount element on the visual tab and a `TextArea` bound to `draft` on the Markdown tab, and at the bottom right **Cancel** (ghost) then **Save** (primary), with `@keydown="onKeydown"` on the area. **Markup and CSS from the approved mockup** (the description editor in the mockup's `app.js`, `editor.js` and `styles/editing.css`, including the ProseMirror content styles). In `ItemDetail.vue`, pass `:ticket="shown" :writes="writes" :root="root" :scroller="bodyEl"`; `BodyEditor.vue` calls `useBodyEditor(() => props.ticket, props.writes, { area, mount, scroller: () => props.scroller })` with `area` and `mount` from `useTemplateRef`.
- [x] **Step 4: Check.** From `/storage/development/lioneil/diskette`, `npm --prefix web run build` exits 0, and `ls web/dist/assets | grep -E '^useEditorKit-.*\.js\.gz$'` lists one file while `grep -c useEditorKit web/dist/index.html` prints `0`. Build and serve a scratch repo with one ticket: `cd /storage/development/lioneil/diskette && make web && SCR=/tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board && rm -rf $SCR && mkdir -p $SCR/repo && go build -o $SCR/diskette ./cmd/diskette && cd $SCR/repo && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && $SCR/diskette init --key ABC --name Shop && $SCR/diskette team add bob --name 'Bob Builder' && $SCR/diskette new 'Cache the config' && git add -A && git commit -qm seed && $SCR/diskette serve --port 7701`; in a second terminal set the same `SCR`. At http://localhost:7701/board/ABC-0001 (feature template body): expect its comments as greyed hint lines and its `<placeholders>` greyed in the rendered body; click the body, expect the Visual tab with no bar and the same greyed hints; press Escape: expect it closed and `git -C $SCR/repo status --short` empty. Click the body again, click the first hint, press Backspace, then Ctrl+Enter: expect `git -C $SCR/repo diff -U0` showing the `updated:` line and the `<!-- one-line summary ... -->` line removed, then `git -C $SCR/repo checkout -- .`. In a terminal, `cd $SCR/repo && printf 'Read it once.\n\nKeep it.\n' > /tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/plain.md && $SCR/diskette edit ABC-0001 --body-file /tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/plain.md && git add -A && git commit -qm plain`; click the body: expect the Visual tab without the bar; change `once` to `twice`, press Ctrl+Enter: expect `Saved the description of ABC-0001` and `git -C $SCR/repo diff -U0` showing only the `updated:` line and `-Read it once.` / `+Read it twice.`. Cleanup: Ctrl+C, `rm -rf $SCR /tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/plain.md`.
- [x] **Step 5: Commit.** `npm --prefix web run lint && npm --prefix web test && npm --prefix web run build` exit 0; `git add web/src && git commit -m "feat(web): edit a ticket's description with TipTap or as Markdown"`.

### Task 21: Drag and drop and keyboard moves

**Files:**
- Create: `web/src/composables/useLaneSortable.js`, `web/src/composables/useCardMoves.js`
- Modify: `web/src/components/board/KanbanColumn.vue`, `web/src/components/board/KanbanCard.vue`, `web/src/components/board/KanbanBoard.vue`, `web/src/components/shortcuts/ShortcutsModal.vue`, `web/src/styles/app.css`

**Interfaces:**
- Consumes: `useDropPosition().dropPosition(lane, code, { after, before })`; `useTicketWrites().move(code, column, position | null)`; `useBoard() => { tickets, columnTitle(name) }`; `useBoardView() => { sort, viewColumns }` (`sort.field` is `manual`, `priority`, `code` or `updated`; `viewColumns` are the shown lanes in order); `useMeta().canWrite`; `useToast().toast`; `useAnnounce().announce`.
- Produces: `useLaneSortable(list: Ref<HTMLElement>)`; `useCardMoves() => { onMoveKey(e) }`.

- [x] **Step 1: Data attributes.** In `KanbanCard.vue` the root `div role="listitem"` gains `:data-code="ticket.code"`. In `KanbanColumn.vue` the `div.kcol-body` gains `ref="list"` and `:data-column="column.name"`, and its script adds `const list = useTemplateRef('list');` and `useLaneSortable(list);`.
- [x] **Step 2: Drag and drop.** Create `web/src/composables/useLaneSortable.js`:

```js
import { onBeforeUnmount, onMounted, toValue, watch } from 'vue';
import Sortable from 'sortablejs';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useDropPosition } from '@/composables/useDropPosition.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

// Drag and drop on one lane's list of cards. SortableJS moves the card in the page while it is dragged; on the drop
// the card is put back where Vue rendered it and the move is made through the store, which renders it in its new
// place, so the page and Vue's picture of it always agree.
export function useLaneSortable(list) {
  const { tickets } = useBoard();
  const { sort } = useBoardView();
  const { dropPosition } = useDropPosition();
  const { canWrite } = useMeta();
  const { move } = useTicketWrites();
  const { toast } = useToast();
  let sortable = null;

  const visible = (el) => [...el.querySelectorAll(':scope > [data-code]')].map((card) => card.dataset.code);
  const lane = (column) => tickets.value.filter((t) => t.column === column).map((t) => t.code);

  function onEnd(e) {
    const code = e.item.dataset.code;
    const column = e.to.dataset.column;
    const shown = visible(e.to);
    const at = shown.indexOf(code);
    const after = shown[at - 1] ?? null;
    const before = shown[at + 1] ?? null;
    e.item.remove();
    e.from.insertBefore(e.item, e.from.children[e.oldIndex] ?? null);
    if (e.from === e.to && e.oldIndex === e.newIndex) return;
    const manual = sort.field === 'manual';
    if (e.from === e.to && !manual) {
      toast('Switch to Manual order to reorder', 'info');
      return;
    }
    const others = lane(column).filter((c) => c !== code);
    move(code, column, manual ? dropPosition(lane(column), code, { after, before }) : others.length);
  }

  onMounted(() => {
    sortable = Sortable.create(toValue(list), {
      group: 'diskette-lanes',
      draggable: '[data-code]',
      animation: 150,
      delay: 150,
      delayOnTouchOnly: true,
      disabled: !canWrite.value,
      onEnd,
    });
  });
  watch(canWrite, (can) => sortable?.option('disabled', !can));
  onBeforeUnmount(() => sortable?.destroy());
}
```

The ghost, chosen and drag classes (`ghostClass`, `chosenClass`, `dragClass`) and their rules come from the approved mockup's `Sortable.create` call and `styles/editing.css`; add the three options to the call above and the rules, which style elements SortableJS creates outside Vue's scope, to `web/src/styles/app.css`.
- [x] **Step 3: Keyboard moves.** Create `web/src/composables/useCardMoves.js` exporting `useCardMoves()` with `onMoveKey(e)`, bound in `KanbanBoard.vue` as `@keydown.alt="onMoveKey"` beside the existing `@keydown="onKeydown"` (which already ignores keys with Alt). For a focused `.kcard` with `canWrite` and no Ctrl, Meta or Shift, and the key ArrowUp, ArrowDown, ArrowLeft or ArrowRight, it prevents the default and:
  - reads `code` from the card, the lane from the closest `[data-column]`, and `shown`, the codes of the lane's `:scope > [data-code]` children, in order;
  - ArrowUp or ArrowDown: under a sort other than `manual`, `announce('Switch to Manual order to reorder')` and stop; at the lane's first or last visible card, stop; otherwise `move(code, column, dropPosition(lane, code, { before: shown[i - 1] }))` for up or `{ after: shown[i + 1] }` for down, then `announce('<code> moved to position <i> of <shown.length> in <columnTitle(column)>')` with the new 1-based place;
  - ArrowLeft or ArrowRight: the target is the neighbor of the lane in `viewColumns`; at either end, stop; otherwise `move(code, target, null)` and `announce('<code> moved to <columnTitle(target)>')`;
  - after `nextTick`, focuses `.kcard[data-code="<code>"]` again.
- [x] **Step 4: The shortcuts list.** In `ShortcutsModal.vue`, after the `Move between cards` row add `<dt>Move the focused card</dt>` with `<dd><Kbd>Alt</Kbd><Kbd>↑</Kbd><Kbd>↓</Kbd><Kbd>←</Kbd><Kbd>→</Kbd></dd>`, in the markup the approved mockup's `index.html` gives that row.
- [x] **Step 5: Check.** Build and serve a scratch repo with five Todo tickets: `cd /storage/development/lioneil/diskette && make web && SCR=/tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board && rm -rf $SCR && mkdir -p $SCR/repo && go build -o $SCR/diskette ./cmd/diskette && cd $SCR/repo && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && $SCR/diskette init --key ABC --name Shop && $SCR/diskette team add bob --name 'Bob Builder' && $SCR/diskette new 'Cache the config' --column todo && $SCR/diskette new 'Fix the parser' --type bug --column todo && $SCR/diskette new 'Write the docs' --type task --column todo && $SCR/diskette new 'Fix the logger' --type bug --column todo && $SCR/diskette new 'Ship the release' --type task --column todo && git add -A && git commit -qm seed && $SCR/diskette serve --port 7701`; in a second terminal set the same `SCR`. At http://localhost:7701/board, filter Type to feature and task (Todo shows ABC-0001, ABC-0003, ABC-0005), drag ABC-0005 between ABC-0001 and ABC-0003, clear the filter: expect the lane ABC-0001, ABC-0005, ABC-0002, ABC-0003, ABC-0004, and `cd $SCR/repo && $SCR/diskette list status=todo` in the same order. Focus ABC-0003 and press Alt+Up: expect the announcement `ABC-0003 moved to position 3 of 5 in Todo` and the lane ABC-0001, ABC-0005, ABC-0003, ABC-0002, ABC-0004. Press Alt+Right: expect `ABC-0003 moved to In progress`. Sort by Priority and drag a Todo card within Todo: expect it back in place and the toast `Switch to Manual order to reorder`. Cleanup: Ctrl+C and `rm -rf $SCR`.
- [x] **Step 6: Commit.** `npm --prefix web run lint && npm --prefix web test && npm --prefix web run build` exit 0; `git add web/src && git commit -m "feat(web): move cards by drag and drop and with Alt and the arrow keys"`.

### Task 22: New ticket

**Files:**
- Create: `web/src/composables/useNewTicket.js`, `web/src/components/board/NewTicketModal.vue`
- Modify: `web/src/components/board/KanbanColumn.vue`, `web/src/App.vue`

**Interfaces:**
- Consumes: `useTicketWrites().create(fields) => Promise<Ticket | null>`; `useOverlay() => { active, open(name), close() }`; `useMeta() => { meta, canWrite }`; `useSprints() => { sprints, loadSprints() }`; `useBoard().columnTitle(name)`; `useRouter()`; `Modal.vue`, `DropMenu.vue`, `TextField.vue`, `Button.vue`.
- Produces: `useNewTicket() => { isOpen, column, form, error, open(column), close(), submit() }`; `NewTicketModal.vue`.

- [x] **Step 1: The behaviour.** Create `web/src/composables/useNewTicket.js`, with `column` and `form` as module-level refs so the lane's button and the modal share them. `open(name)`: sets `column`, resets `form` to `{ title: '', type: 'feature', priority: 'Medium', assignee: '', points: '', sprint: '' }` and `error = ''`, calls `loadSprints()` and `open('new-ticket')` on the overlay. `isOpen` is `active === 'new-ticket'`. `submit()`: a trimmed empty title sets `error = 'A ticket needs a title'` and sends nothing; otherwise `create({ title, type, priority, column, ...assignee, ...points as a number, ...sprint })` with the empty optional fields left out, and on success `close()` and `router.push('/board/<code>')`. `useRouter()` is called inside `useNewTicket`, which a component calls in its setup.
- [x] **Step 2: The modal and the button.** `NewTicketModal.vue` is a `Modal` titled `New ticket in <columnTitle(column)>` rendered while `isOpen` (teleported to `body`, as `SettingsModal.vue` does), with, in this tab order: a `TextField` **Title** (focused on open, `commit` calls `submit`, `error` under it), `DropMenu`s **Type**, **Priority**, **Assignee** (team, then Unassigned) and **Sprint** (No sprint, then the planned and active sprints), a `TextField` **Points** (`type="number"`, `commit` calls `submit`), then **Cancel** and **Create**. The Modal's `close` calls `close`, so Escape closes it; Escape inside an open menu closes only the menu. In `KanbanColumn.vue`, after `div.kcol-body` and outside it, render with `canWrite` a full-width **New ticket** `Button` with `IconPlus` that calls `open(column.name)`. Mount `<NewTicketModal />` in `App.vue` after `<SettingsModal />`. **Markup and CSS from the approved mockup** (the lane's New ticket button and modal in the mockup's `app.js` and `styles/editing.css`).
- [x] **Step 3: Check.** Build and serve a scratch repo with one ticket: `cd /storage/development/lioneil/diskette && make web && SCR=/tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board && rm -rf $SCR && mkdir -p $SCR/repo && go build -o $SCR/diskette ./cmd/diskette && cd $SCR/repo && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && $SCR/diskette init --key ABC --name Shop && $SCR/diskette team add bob --name 'Bob Builder' && $SCR/diskette new 'Cache the config' && git add -A && git commit -qm seed && $SCR/diskette serve --port 7701`; in a second terminal set the same `SCR`. At http://localhost:7701/board, Tab to Todo's **New ticket**, press Enter: expect the modal with the focus in Title. Type `Try the modal`, Tab to Type and pick task with the arrows and Enter, Tab to Points, type `2`, press Enter: expect the toast `Created ABC-0002`, the card at the bottom of Todo, the drawer open on ABC-0002, and `git -C $SCR/repo status --short` listing ` M .diskette/sequence` and `?? docs/dev/todo/ABC-0002/`, whose file has `type: task`, `points: 2`, `reporter: ada` and the task template's body. The drawer shows that body's `<!-- one or two sentences: what and why -->` as a greyed hint line and `<the single observable result>` greyed after **Done when:**. Cleanup: Ctrl+C and `rm -rf $SCR`.
- [x] **Step 4: Commit.** `npm --prefix web run lint && npm --prefix web test && npm --prefix web run build` exit 0; `git add web/src && git commit -m "feat(web): create a ticket in any lane"`.

### Task 23: Links, documents, archive and delete

**Files:**
- Create: `web/src/composables/useAddLink.js`, `web/src/composables/useAddDocument.js`, `web/src/components/ticket/AddDocumentModal.vue`, `web/src/composables/useTicketActions.js`, `web/src/components/ticket/TicketMenu.vue`
- Modify: `web/src/components/ticket/TicketLinks.vue`, `web/src/components/ticket/ItemDetail.vue`, `web/src/App.vue`

**Interfaces:**
- Consumes: `writes.link(code, kind, target)`, `writes.unlink(code, shownLink)`, `writes.addDoc(code, kind) => Promise<{kind, path} | null>`, `writes.archive(code)`, `writes.remove(code)` (each resolves false or null on a refusal, after its toast); `useTicketSearch(term: Ref<string>, commandMode: Ref<boolean>) => { items, parts }` (codes matched on the board's tickets, text through the server); `useMeta() => { meta, canWrite }` (`meta.doc_kinds`); `useConfirm().ask({ title, message, action, typed? })`; `useOverlay()`; `useTicketRoute() => { close() }`; `DropMenu.vue` with `role="menuitem"` and `:keep-open="false"`.
- Produces: `useAddLink(ticket, writes) => { kind, term, items, open, begin(), choose(code), cancel() }`; `useAddDocument() => { isOpen, code, kinds, newKind, error, open(ticket, writes), pick(kind), submit(), close() }`; `useTicketActions(ticket, writes) => { items, run(key) }`; `TicketMenu.vue`; `AddDocumentModal.vue`.

- [x] **Step 1: Links.** The Links section in `ItemDetail.vue` shows with `canWrite` even when the ticket has no links. `TicketLinks.vue` takes `writes` and `code` props; each link row gains, with `canWrite`, a remove `Button` (`IconX`, label `Remove the link to <code>`) that calls `writes.unlink(code, link)`, which removes a blocked-by or duplicated-by link from the other ticket's file. After the groups, **Add link** (`useAddLink`): `begin()` shows a kind `DropMenu` (blocks, relates to, duplicates, keys `blocks`, `relates`, `duplicates`) and a search `TextField`; `items` are `useTicketSearch(term, ref(false)).items` without this ticket; Enter on the field or a click on a result calls `choose(code)`, which calls `writes.link(ticketCode, kind, code)` and closes the form; Escape calls `cancel()`. The results list is a `role="listbox"` driven by the arrow keys as the palette's is. **Markup and CSS from the approved mockup** (Add link and the remove buttons in the mockup's `app.js` and `styles/editing.css`).
- [x] **Step 2: Documents.** The Documents section in `ItemDetail.vue` shows with `canWrite` even when empty and ends with an **Add document** `Button` calling `open(ticket, writes)` of `useAddDocument`, whose state is module level like `useNewTicket`. `kinds` is `spec` and `plan` followed by the other `meta.doc_kinds`, without duplicates and without the kinds this ticket's `docs` already has. `pick(kind)` and `submit()` (for `newKind`) call `writes.addDoc(code, kind)` and close on success. `newKind` must match `^[a-z][a-z0-9]*$` and be neither `ticket` nor `comment`, else `error = 'Use one lowercase word, such as design'`. `AddDocumentModal.vue` is a `Modal` titled `Add a document to <code>` with the kinds as a `role="listbox"` (arrow keys move, Enter picks) and a **New kind** `TextField` whose `commit` calls `submit`. Mount it in `App.vue`. **Markup and CSS from the approved mockup** (the Add document modal in the mockup's `app.js` and `styles/editing.css`).
- [x] **Step 3: The header menu.** `TicketMenu.vue`, rendered with `canWrite` in the drawer head before the close button, is a `DropMenu` (`role="menuitem"`, `:keep-open="false"`) on a `Button` with `IconEllipsis` labelled `More actions`, with the items of `useTicketActions(ticket, writes)`: `{ key: 'archive', label: 'Archive' }` and `{ key: 'delete', label: 'Delete permanently' }`. `run('archive')`: `ask({ title: 'Archive <code>?', message: 'It moves to the archived column, hidden from the board.', action: 'Archive' })`, then `writes.archive(code)` and, on success, `close()` of `useTicketRoute`. `run('delete')`: `ask({ title: 'Delete <code> permanently?', message: "This removes the ticket's folder with its documents and comments.", action: 'Delete', typed: code })`, then `writes.remove(code)` and `close()`. **Markup and CSS from the approved mockup** (the header menu and its two confirms in the mockup's `app.js` and `styles/editing.css`).
- [x] **Step 4: Check.** Build and serve a scratch repo with two tickets: `cd /storage/development/lioneil/diskette && make web && SCR=/tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board && rm -rf $SCR && mkdir -p $SCR/repo && go build -o $SCR/diskette ./cmd/diskette && cd $SCR/repo && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && $SCR/diskette init --key ABC --name Shop && $SCR/diskette team add bob --name 'Bob Builder' && $SCR/diskette new 'Cache the config' && $SCR/diskette new 'Fix the parser' && git add -A && git commit -qm seed && $SCR/diskette serve --port 7701`; in a second terminal set the same `SCR`. At http://localhost:7701/board/ABC-0001, from the keyboard only: Add link, kind blocks, search `parser`, Enter: expect `Linked ABC-0001 to ABC-0002` and `git -C $SCR/repo diff` adding `links: {blocks: [ABC-0002]}` to ABC-0001's frontmatter. Remove it: expect `Unlinked ABC-0001 and ABC-0002` and that line gone. Add document, pick design: expect `Added a design to ABC-0001` and `docs/dev/backlog/ABC-0001/ABC-0001-design-cache-the-config.md` holding `# Cache the config`. More actions, Archive, confirm: expect `Archived ABC-0001`, the drawer closed and the folder under `docs/dev/archived/`. Open ABC-0002, More actions, Delete permanently: expect **Delete** disabled until `ABC-0002` is typed, then `Deleted ABC-0002` and `docs/dev/backlog/ABC-0002` gone. Cleanup: Ctrl+C and `rm -rf $SCR`.
- [x] **Step 5: Commit.** `npm --prefix web run lint && npm --prefix web test && npm --prefix web run build` exit 0; `git add web/src && git commit -m "feat(web): link, add documents, archive and delete from the drawer"`.

### Task 24: The read-only board and the whole check

**Files:**
- Modify: the components of Tasks 18 to 23 where a control still shows without `canWrite`; `web/src/components/shells/AppBar.vue` for the read-only badge when the approved mockup has one
- Modify: this plan (this phase's Testing boxes)

**Interfaces:**
- Consumes: `useMeta().canWrite`.

- [x] **Step 1: Hide every control.** With `canWrite` false: no New ticket buttons, `Sortable` disabled and `onMoveKey` doing nothing, the fields as today's static rows, the title and body as plain text without the Edit description button, no Add link, no remove buttons, no Add document and no header menu; and, when the approved mockup has it, the app bar's `Read-only` badge with its tooltip. **Markup and CSS from the approved mockup** (the read-only board in the mockup's `app.js` and `styles/editing.css`).
- [x] **Step 2: The checks.** From `/storage/development/lioneil/diskette`:

```sh
test -z "$(gofmt -l .)" && go vet ./... && go test -count=1 ./...
npm --prefix web run lint && npm --prefix web test && npm --prefix web run build
ls web/dist/assets | grep -E '^useEditorKit-.*\.js\.gz$'   # one file: the editor's own chunk
grep -c useEditorKit web/dist/index.html                     # 0: the editor is not in the initial JavaScript
```

Expect every Go package `ok`, `Tests  22 passed (22)`, the build's `initial JavaScript: N KB gzipped (budget 150 KB)` with N at most 150, one `useEditorKit-<hash>.js.gz`, and `0`.
- [x] **Step 3: Run the Manual below** and tick the Testing boxes as each holds.
- [x] **Step 4: Commit.** `git add web/src && git commit -m "feat(web): hide every editing control on a read-only board"`.
- [x] **Step 5: Rehearse the User Testing Guide.** A subagent follows the `## User Testing Guide` cold, from a fresh shell, fixes what it breaks in the guide or the code, and records `*Rehearsed <date>: driven end to end, <N> steps corrected.*` in place of `*Not yet rehearsed.*`.
- [x] **Step 6: Hand off.** `cd /storage/development/lioneil/diskette && go build -o dist/ ./cmd/diskette && ./dist/diskette move DEV-0016 review`, then commit the plan and the board: `git add docs && git commit -m "docs: move DEV-0016 to review"`.

### Task 25: The fields as property chips

Approved by the user on 2026-10-30 after the drawer's field list (twelve one-line rows) pushed the description below the fold. The approved mockup is the drawer in `/storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup/` (`renderDrawer()` and the chip code in `app.js`, the chip rules in `styles/editing.css`; its brief is `/storage/development/lioneil/diskette/docs/sdd/DEV-0016-mockup-amend-2-brief.md`).

**Files:**
- Modify: `web/src/components/ticket/TicketMeta.vue` (the field block becomes the chip row and the meta line), `web/src/composables/useTicketFields.js` (which chips show, the `+ Add` list, popover state)
- Create: `web/src/components/ticket/FieldChip.vue` (one chip: a `Button` with glyph, value, accessible name and tooltip, opening a `DropMenu` or a popover) and the Lucide icons the mockup's chips use that are not in `web/src/components/icons/` yet

**Interfaces:**
- Consumes: `useTicketFields(ticket, writes)` and its setters from `080ad7a` (type, priority, column, assignee, points, due, labels, sprint, parent), `DropMenu.vue`, `TextField.vue` (props `error`, `autofocus`; emits `commit` and `cancel`), `useFormat()` (`formatDate`, `relativeTime`, `cap`), `useTicketRoute()` to open the parent.

- [x] **Step 1: The chip row.** Under the title, render one wrapping row: the core chips Type, Priority, Column and Assignee always; Points (`3 points`), Sprint (its name), Due (`Due Nov 2`, the danger color when past and the ticket is not resolved), Parent (the parent's code) and each label only when set; then `+ Add` while any of Points, Sprint, Parent, Labels or Due is empty, listing those fields. Each chip's accessible name and `title` read `<Field>: <value>`.
- [x] **Step 2: Editing.** A core chip opens the existing dropdown for its field. An optional chip, or a field picked from `+ Add`, opens a popover anchored to the chip with that field's editor: Points accepts only a whole number of zero or more (anything else shows `Points are a whole number` and sends nothing), Due a date field with a clear button (a date the browser reports as `validity.badInput`, half typed, is ignored and never sent as a clear), Sprint and Parent menus with `No sprint` and `No parent`, Labels the label editor. The Parent menu starts with `Open <code>`, which opens the parent in the drawer. Escape closes the menu or popover, restores any unsaved text and returns focus to the chip; `TextField`'s `cancel` is wired for this. Toasts keep their existing wording.
- [x] **Step 3: The meta line.** Below the chips: the reporter's avatar and `<reporter> opened this <time> · Updated <time>`, or `Opened <time> · Updated <time>` with no reporter. Each time is `<time :datetime="iso" :title="formatDate(iso)">` holding `relativeTime(iso)`, capitalized when it starts the phrase.
- [x] **Step 4: Read-only.** With `canWrite` false the chips are plain text with the same look and no hover, `+ Add` is absent, and the Parent chip is a link that opens the parent.
- [x] **Step 5: Markup and CSS from the approved mockup**, at 1440 and 390 px: the field block of a ticket with only core fields is about three lines, the chips wrap, and no popover leaves the screen.
- [x] **Step 6: Check.** `npm --prefix web run lint`, `npm --prefix web test` and `npm --prefix web run build` exit 0 with the initial JavaScript under its budget. In a browser on a scratch repo served on port 7702: each chip by mouse and keyboard, `+ Add` for each empty field, removing Sprint and Due, `Open <code>` from Parent, Escape restoring a half-typed Points value, the meta line's tooltips, and the read-only board over the LAN address; `git diff` in the scratch repo shows the expected frontmatter change after each edit.
- [x] **Step 7: Commit.** `git add web/src && git commit -m "feat(web): show a ticket's fields as compact property chips"`.

### Testing

- [x] **Unit** · `web/tests/useDropPosition.test.js`: a drop after a visible card, hidden cards keeping their places up and down a lane, a drop at the top, no neighbor, and `placeCard` across and within lanes without changing its input. `web/tests/useHints.test.js`: the feature template renders three hint lines and its placeholders as hints with no raw `<!--`, a hint in a list item, a comment holding markup rendered as text, a comment in code left as code, URLs and inline tags left alone. `web/tests/useEditorKit.test.js`: the plain body, the task list and the feature, bug and task templates open visually and round trip byte for byte, the feature template's comments, placeholders and `[ ]` are held as hints, an unpadded table opens on the Markdown tab, trailing whitespace is ignored.
- [x] **Feature** · N/A for the Vue code: the spec limits Vitest to the two composables, and the UI is proven in the browser by this phase's Manual. The server side of every operation is covered by `internal/httpserver/writes_test.go` from Phase 2.
- [x] **Verification** · Spec VP-1 (the SPA's requests), VP-2, VP-3, VP-4, VP-5 (the board), VP-6, VP-7 (the comparison with the mockup) and VP-8. Tick only after Verified when holds (use the verification skill).

##### Manual *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7, VP-8)*

Run every step in one shell: the steps share `SCR`, `D`, `F`, `LAN` and `PID`. After each browser step, `git -C $SCR/repo status --short` and `git -C $SCR/repo diff` show its change, and `git -C $SCR/repo add -A && git -C $SCR/repo commit -qm step` isolates the next one.

1. Build: `SCR=/tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board && rm -rf $SCR && mkdir -p $SCR/repo && cd /storage/development/lioneil/diskette && make web && go build -o $SCR/diskette ./cmd/diskette && D=$SCR/diskette && F=/storage/development/lioneil/diskette/web/tests/fixtures`.
2. Seed a repo with a two-person team: `cd $SCR/repo && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && $D init --key ABC --name Shop && $D team add bob --name 'Bob Builder' && $D new 'Cache the config' --column todo && $D new 'Fix the parser' --type bug --column todo && $D new 'Write the docs' --type task --column todo && $D new 'Fix the logger' --type bug --column todo && $D new 'Ship the release' --type task --column todo && $D new 'Plain body' --type task && $D edit ABC-0006 --body-file $F/plain.md && $D new 'Table body' --type task && $D edit ABC-0007 --body-file $F/table.md && $D new 'Task list body' --type task && $D edit ABC-0008 --body-file $F/tasks.md && $D new 'Checkout' --type epic && $D sprint new 'Board editing' && git add -A && git commit -qm seed`. Expect codes ABC-0001 to ABC-0009 and `SPRINT-0001`.
3. Serve: `$D serve --port 7702 > $SCR/serve.log 2>&1 & PID=$!; sleep 1; cat $SCR/serve.log`. Expect `serving Shop at http://localhost:7702`. Open http://localhost:7702/board in Chrome with DevTools' Network panel filtered on `api`.
4. VP-1: reload and use the board through steps 5 to 15. Expect every request to start with `/api/v1/`.
5. VP-4, no change without typing: open each of ABC-0001 (feature template: greyed hints in the rendered body, then Visual with the same hints and no bar), ABC-0002 (bug template: Visual with hints in its numbered steps, no bar), ABC-0008 (task list: Visual, no bar), ABC-0006 (plain: Visual, no bar) and ABC-0007 (table: the bar and the Markdown tab, the only one); in each click the body, then press Escape. Expect `git -C $SCR/repo status --short` empty.
6. VP-4, one word: in ABC-0006 click the body, change `filter` in the first sentence to `sort`, press Ctrl+Enter. Expect `Saved the description of ABC-0006` and `git -C $SCR/repo diff -U0` showing the `updated:` line and one body line changed.
7. VP-2 and VP-4, create in the second lane: Todo's **New ticket**, title `Try the board`, Enter. Expect `Created ABC-0010`, the card at the bottom of Todo, `?? docs/dev/todo/ABC-0010/` with ` M .diskette/sequence`, and the drawer showing the chips `Feature`, `Medium`, `Todo`, `Unassigned` and `+ Add`, then the feature template's guidance as greyed hint lines under its headings before anything is edited. In the New ticket modal, Tab visits Title, Type, Priority, Assignee, Sprint, then Points; step 18 compares this order with the mockup.
8. VP-2, every field of ABC-0010, one at a time, each followed by the `git diff` check. Use the chip route: click the chip (`Type: Feature`, `Priority: Medium`, `Assignee: Unassigned`) and choose from its menu. For Points, Sprint, Due, Parent and Labels, open `+ Add` and choose the field. Menu rows have role `menuitemradio`. Set Type to bug, Priority High, Assignee bob, Points 3, Due 2026-11-02 (type the date and press Enter), Labels `perf`, Sprint SPRINT-0001, Parent ABC-0009, title `Try the whole board`, and the body (on the Visual tab, delete one hint and type a sentence). Expect each to change only its own frontmatter line (or the body) and `updated:`, with the toasts `ABC-0010 is now a bug`, `ABC-0010 priority set to High`, `ABC-0010 assigned to bob`, `ABC-0010 set to 3 points`, `ABC-0010 due 2026-11-02`, `Labels of ABC-0010 set to perf`, `ABC-0010 added to SPRINT-0001`, `ABC-0010 parent set to ABC-0009`, `Renamed ABC-0010` and `Saved the description of ABC-0010`. Clear the title and press Enter: expect `A ticket needs a title` and no request.
9. VP-6 and VP-2, moves: filter Type to feature and task (Todo shows ABC-0001, ABC-0003, ABC-0005; ABC-0010 is a bug by now, so the filter hides it), drag ABC-0005 between ABC-0001 and ABC-0003, clear the filter. Expect the lane ABC-0001, ABC-0005, ABC-0002, ABC-0003, ABC-0004, ABC-0010, and `$D list status=todo` in that order, with `order:` 1 to 6 written to those six files. Drag ABC-0010 to In progress: expect its folder under `docs/dev/in-progress/` and `order: 1` written.
10. VP-6, the keyboard: focus ABC-0003, press Alt+Up. Expect `ABC-0003 moved to position 3 of 5 in Todo` read out (or shown in DevTools' accessibility tree for the live region) and the lane ABC-0001, ABC-0005, ABC-0003, ABC-0002, ABC-0004. Press Alt+Right: expect the live-region text `ABC-0003 moved to In progress`, ABC-0003 at the bottom of In progress below ABC-0010, and focus still on ABC-0003.
11. VP-6, Tab: from Todo's New ticket button, Tab through every lane's Collapse button, the cards and New ticket. Expect a visible focus ring on each stop. Then open a ticket's drawer and Tab from Close ticket through its controls: expect a visible focus ring on each stop (the resize handle shows a blue edge line), ending at More actions after Copy link.
12. VP-2, links and documents on ABC-0010: Add link opens the inline combobox `Search tickets to link` with the kind button `Blocks`; type `ABC-0001` and press Enter. Expect `links: {blocks: [ABC-0001]}` in ABC-0010's frontmatter. Remove it: expect that line gone. Add document: type `design` in the New kind field (placeholder `Such as runbook`) and press Enter. Expect the toast `Added a design to ABC-0010` and `ABC-0010-design-try-the-board.md` beside the ticket file.
13. VP-3: open ABC-0006, click inside a paragraph of its body (at Ctrl+End the typed text starts a new line at the end of the body), and type a word. In the shell, `$D edit ABC-0006 --priority High`. Expect `ABC-0006 changed on disk` within two seconds. Press Ctrl+Enter: expect `ABC-0006 changed since you started editing` with Keep mine, Take theirs and Copy mine. Choose Keep mine: expect the toast `Saved the description of ABC-0006` and `git -C $SCR/repo diff` with the typed word and `priority: High` both in the file.
14. VP-3, the API: `curl -s -X PATCH -H 'Content-Type: application/json' -d '{"title":"No hash"}' -w ' %{http_code}\n' http://127.0.0.1:7702/api/v1/tickets/ABC-0006`. Expect `{"error":{"code":"validation","message":"an edit needs expected_hash","hint":"send the hash the edit started from"}}` and ` 428`.
15. VP-2, archive and delete: ABC-0010, More actions, Archive, confirm: expect its folder under `docs/dev/archived/`. ABC-0002, More actions, Delete permanently, type `ABC-0002`, Delete: expect `docs/dev/todo/ABC-0002` gone. Then `$D list --all` lists the same tickets as the board plus the archived ABC-0010.
16. Stop it: `kill $PID; wait $PID`.
17. VP-5, the board from another device: `LAN=$(ip route get 192.0.2.1 | awk '{for (i = 1; i < NF; i++) if ($i == "src") print $(i + 1)}'); $D serve --host $LAN --port 7702 > $SCR/serve.log 2>&1 & PID=$!; sleep 1`. The serving machine may write at its own LAN address: open `http://$LAN:7702/board` in Chrome on this machine and expect New ticket buttons and editable fields. A request from a different address (another device, or on one machine a second local address such as 192.168.1.63, sent with `curl --interface 192.168.1.63`) gets 403 without `--allow-writes`: expect `restart diskette serve with --allow-writes`, no New ticket button, the Read-only badge, cards that do not drag, no More actions menu and plain text fields. Restart with `--allow-writes`, then with `--http`: both print `devices on your network can edit tickets as ada`, and the other address's POST returns 201. `kill $PID; wait $PID`.
18. VP-7: open the approved mockup (`python3 -m http.server 7701 --bind 127.0.0.1 --directory /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup`) and the built board (`cd $SCR/repo && $D serve --port 7702`) side by side, at 1440 and at 390 pixels wide. Compare the drawer's Type and More actions menus, the confirms and the New ticket field order (the mockup has Points before Sprint). Expect them to match; record any difference and fix it. Stop both servers.
19. VP-8: from `/storage/development/lioneil/diskette`, `test -z "$(gofmt -l .)" && go vet ./... && go test -count=1 ./... && npm --prefix web run lint && npm --prefix web test && npm --prefix web run build && ls web/dist/assets | grep -E '^useEditorKit-.*\.js\.gz$' && grep -c useEditorKit web/dist/index.html`. Expect every check to pass, one editor chunk, and `0`.
20. Cleanup: `cd /storage/development/lioneil/diskette && rm -rf $SCR`.

---
## User Testing Guide

*Rehearsed 2026-10-30: driven end to end, 13 steps corrected.*
*Needs you: Walkthrough step 6 the native date picker, steps 7 and 9 the mouse drags, step 14 a second device on the network, step 15 the side-by-side look at the mockup.*

### Setup

1. Build the binary with the board from the branch, in one shell that keeps `SCR` and `D` for every step: `SCR=/tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board && rm -rf $SCR && mkdir -p $SCR/repo && cd /storage/development/lioneil/diskette && git checkout feature/DEV-0016-web-board-editing && make web && go build -o $SCR/diskette ./cmd/diskette && D=$SCR/diskette`.
2. Make a scratch repo with a two-person team and tickets for each case: `cd $SCR/repo && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && $D init --key ABC --name Shop && $D team add bob --name 'Bob Builder' && $D new 'Cache the config' --column todo && $D new 'Fix the parser' --type bug --column todo && $D new 'Write the docs' --type task --column todo && $D new 'Fix the logger' --type bug --column todo && $D new 'Ship the release' --type task --column todo && $D new 'Plain body' --type task && $D edit ABC-0006 --body-file /storage/development/lioneil/diskette/web/tests/fixtures/plain.md && $D new 'Table body' --type task && $D edit ABC-0007 --body-file /storage/development/lioneil/diskette/web/tests/fixtures/table.md && $D new 'Checkout' --type epic && $D sprint new 'Board editing' && git add -A && git commit -qm seed`. Expect the codes ABC-0001 to ABC-0008 and `SPRINT-0001`.
3. Open a second terminal and run the board there in the foreground: `cd /tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board/repo && ../diskette serve --port 7702`. Leave it running; Ctrl+C in that terminal stops it. Expect `serving Shop at http://localhost:7702`.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7)*

1. Open http://localhost:7702/board in Chrome with DevTools open on the Network panel, filtered on `api`. Expect the board with Backlog, Todo, In progress, Review and Done, and every request starting with `/api/v1/`.
2. Click ABC-0006 (Plain body), then its description. Expect the editor on the Visual tab with no warning bar. Press Escape. Expect the editor closed with the drawer still open, no toast, and `git -C $SCR/repo status --short` printing nothing.
3. Click ABC-0001. Expect its description to show the feature template's guidance as greyed hint lines under the headings, and placeholders such as `specific role` greyed. Click the description. Expect the Visual tab with no warning bar and the same greyed hints. Click ABC-0007, then its description. Expect the bar `Some formatting here can't be edited visually` and the Markdown tab for its table. Press Escape twice each time, once to close the editor and once to close the drawer (a click on another card while the drawer is open only closes the drawer). Expect `git -C $SCR/repo status --short` still empty.
4. In ABC-0006's description change the word `filter` in the first sentence to `sort` and press Ctrl+Enter. Expect `Saved the description of ABC-0006` and `git -C $SCR/repo diff -U0` showing the `updated:` line and that one sentence changed. Run `git -C $SCR/repo commit -qam step`.
5. Press Todo's **New ticket** button. A New ticket in Todo dialog opens: type `Try the board` in Title and press Enter. Expect `Created ABC-0009`, a new card at the bottom of Todo, and its drawer open with the template's section guidance shown as greyed hint lines. Run `cd $SCR/repo && git add -A && git commit -qm created`, because the new ticket is not tracked yet.
6. *(needs you)* In ABC-0009's drawer change, one at a time: Type to bug, Priority to High, Assignee to bob, then from the **Add** chip Points to 3 (type 3, Enter), Due date to 2026-11-02 (the browser's date field takes digits in your locale's order, `11022026` for month first, then **Done**), Labels `perf` (type it, Enter, **Done**), Sprint to SPRINT-0001, Parent to ABC-0008, and finally click the title and type `Try the whole board`, Enter. After each change expect a toast in the words of that change, the card following along, and `git -C $SCR/repo diff -U0` showing only that field's line and `updated:`; run `git -C $SCR/repo commit -qam f` before the next one.
7. Filter the board by Type to feature and task. Todo shows ABC-0001, ABC-0003 and ABC-0005. *(needs you)* Drag ABC-0005 with the mouse between ABC-0001 and ABC-0003, expect the message `Moved ABC-0005 within todo`, then press **Clear** (the filter stays after a reload). Run `git -C $SCR/repo commit -qam drag`. Expect Todo in the order ABC-0001, ABC-0005, ABC-0002, ABC-0003, ABC-0004, ABC-0009, and `cd $SCR/repo && $D list status=todo` in the same order.
8. Click ABC-0003's card, then press Escape to close the drawer with the focus on the card, and press Alt+Up. Expect the card one place up, after ABC-0005. Press Alt+Right. Expect it at the bottom of In progress, still focused. Run `cd $SCR/repo && git add -A && git commit -qm keys`.
9. Open the sort control (it reads Manual order), choose Priority, and *(needs you)* drag a Todo card with the mouse to another place in Todo. Expect it back where it was and the message `Switch to Manual order to reorder`. Set the sort back to Manual order.
10. In ABC-0009: **Add link** (the kind already reads Blocks), type `config`, Enter. Expect `Linked ABC-0009 to ABC-0001` and the link in the drawer; remove it with the X at the end of its row, expecting `Unlinked ABC-0009 and ABC-0001`. Then **Add document**: the list offers Spec and Plan only, so type `design` in New kind and press Enter. Expect `Added a design to ABC-0009` and a Design row under Documents in the drawer. Run `cd $SCR/repo && git add -A && git commit -qm doc`.
11. Open ABC-0006, click its description and type a word. In the shell run `cd $SCR/repo && $D edit ABC-0006 --priority High`. Expect, above the editor, `ABC-0006 changed on disk` with Show changes and Reload. Press Ctrl+Enter. Expect `ABC-0006 changed since you started editing` with Copy mine, Take theirs and Keep mine. Choose Keep mine. Expect `git -C $SCR/repo diff` with your word and `priority: High` both in the file. Run `git -C $SCR/repo commit -qam keep`.
12. In ABC-0009 open **More actions** (the ellipsis button), choose Archive and confirm. Expect `Archived ABC-0009`, the drawer closed and the card gone. Open ABC-0002, More actions, Delete permanently. Expect Delete disabled until you type `ABC-0002`; then press Delete and expect `Deleted ABC-0002` and `ls $SCR/repo/docs/dev/todo` without `ABC-0002`. Run `cd $SCR/repo && git add -A && git commit -qm end`.
13. Run `cd $SCR/repo && $D list --all`. Expect the board's tickets, ABC-0009 in archived and no ABC-0002.
14. *(needs you)* In the second terminal, press Ctrl+C to stop the board, then serve it to the network read-only: `cd /tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board/repo && ../diskette serve --host $(ip route get 192.0.2.1 | awk '{for (i = 1; i < NF; i++) if ($i == "src") print $(i + 1)}') --port 7702`. Expect the warning `the board has no login, and anyone on your network can read every ticket` and the address it serves at. Open `http://<that address>/board` on a phone on the same network. Expect the board with no New ticket buttons, cards that do not drag, fields that do not open, and no More actions menu. Chrome on this machine keeps every editing control at that address, because the machine serving the board may always write. Press Ctrl+C, then run the same command with `--allow-writes` added: expect the extra warning `devices on your network can edit tickets as ada` and, after a reload on the phone, the editing controls back. Press Ctrl+C, then start the board again with `../diskette serve --port 7702`.
15. *(needs you)* Compare with the mockup: open a third terminal and run `python3 -m http.server 7703 --bind 127.0.0.1 --directory /storage/development/lioneil/diskette/docs/dev/review/DEV-0016/progress/mockup` in the foreground. With the board still running in the second terminal, look at http://127.0.0.1:7703/ and http://localhost:7702/board side by side at full width and in DevTools' device toolbar at 390 pixels wide: the drawer's fields, the title and description editing, the New ticket button and dialog, Add document, the confirms and the notices. Expect them to match the mockup you approved. The mockup opens on a sample ticket and has a notifications bell the board does not show. Press Ctrl+C in the third terminal to stop the mockup.

### Cleanup

1. Press Ctrl+C in the second terminal to stop the board, and close the second and third terminals.
2. `cd /storage/development/lioneil/diskette && rm -rf /tmp/claude-1000/-storage-development-lioneil-diskette/1fc2c4a9-7e3b-4315-b4c2-accb3936bb58/scratchpad/board`.
