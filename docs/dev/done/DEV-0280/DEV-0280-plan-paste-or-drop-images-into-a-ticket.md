# Paste or drop images into a ticket

**Goal:** an image can be pasted, dropped, picked or attached to a ticket, and is seen, described and removed where the text is written.

**Architecture:** the domain gets `Attach` and `RemoveImage`, and the CLI, MCP and the API call them. On the board, TipTap gets an Image node, and the shared `MarkdownEditor` gets the composable and the parts that take files, send them and clean up what no text names.

**Tech stack:** Go, cobra, the MCP Go SDK, Vue 3, TipTap 3.35.3 with ProseMirror decorations from `@tiptap/pm`. No new dependency.

## Global constraints

- The approved look is the mockup at `docs/dev/in-progress/DEV-0280/progress/mockup/index.html`, with the choice "After Link, scrolls with the tools" and "Its file is removed".
- The strings are exactly: "Insert image", "Drop the image to add it", "Adding export-button.png…", "sales.pdf was not added" with "Use a PNG, JPEG, GIF, WebP or SVG image." or "An image can be up to 10 MB." or "The board cannot reach Diskette. Add the image again once it is running.", "Image description", "Remove image".
- A text with no image behaves and saves as before, in the description and in comments.
- No ticket codes or process words in source, tests or source commits. Commit subjects are imperative Conventional Commits with no body, no trailer and no attribution.
- No em or en dashes, in code comments too.
- `tdd: off`. Tests are one Go test file for the domain rules and one case in `web/tests/useEditorKit.test.js`.
- The initial JavaScript stays under its 150 KB budget (147 KB before this work). The editor kit is a lazy chunk.

## Code grounding

- Create: `internal/domain/images.go`: `Attach`, `RemoveImage`, the type check and the naming.
  - Reuse: `mutate` and `Get` in `service.go`, `store.Slug`, `store.Write`, `s.Now` for the date name; the loop for a free name mirrors `Comment` in `comments.go`, and the folder removal mirrors `DeleteComment`.
  - Tests: core, new `internal/domain/images_test.go`, because the server writes files that a browser names.
  - Layers: every way in calls this file; no caller repeats a rule.
- Modify: `internal/api/api.go`: `Image`.
- Create: `internal/httpserver/images.go`: the upload and the removal, both through `write`. `decodeBody` in `writes.go` reads JSON only, so the upload reads bytes itself.
- Modify: `internal/httpserver/server.go`, `New`: the two routes.
- Create: `internal/cli/attach.go`: `attachCmd`, which mirrors `docCmd` in `doc.go`. Modify `root.go` to add it.
- Modify: `internal/mcpserver/server.go` and `tools.go`: `ticket_attach`, and `New` gets `localFiles bool`. Callers: `internal/cli/mcp.go` passes true, `internal/httpserver/mcp.go` false, `server_test.go` true.
- Modify: `docs/wiki/guide/commands.md`, `ticket-files.md`, `ai-agents-and-mcp.md`.
- Modify: `web/src/api/client.js`: `upload(url, file)`, since only this file calls `fetch`. Create `web/src/api/images.js`: `addImage(code, file, name)` and `deleteImage(code, name, keepalive)`.
- Create: `web/src/components/icons/IconImage.vue`: Lucide "image", in the format of `IconLink.vue`.
- Modify: `web/src/composables/useEditorKit.js`: the Image node, the sending row's decoration, and `createEditor(text, element, resolveImage)`.
  - Tests: `web/tests/useEditorKit.test.js`, one round-trip case, because a wrong writer changes files on disk.
- Create: `web/src/composables/useMarkdownEditorImages.js`: adding, the queue, the refusal, the selected image and the clean-up. It mirrors `useMarkdownEditorLink.js`: the editor makes it, and a part calls it with nothing.
  - Composable state: per editor; listeners released with `onScopeDispose`.
- Modify: `web/src/composables/useMarkdownEditorParts.js`: `images` in the shared parts. `useMarkdownEditor.js` makes it and exposes `keepImages`.
- Modify: `web/src/composables/useMarkdownEditorToolbar.js`: the `image` tool after `link`, which works on both tabs.
- Create: `web/src/components/document/MarkdownEditorImage.vue`: the description strip. Molecule: `Sheet`, `TextField` with its `label`, `Button`.
- Create: `web/src/components/document/MarkdownEditorDrop.vue`: the highlight. Create `MarkdownEditorSending.vue`: the row that the Markdown tab shows.
- Create: `web/src/components/document/MarkdownEditorPicker.vue`: the hidden file input. A native input, because no control in `components/controls/` picks a file.
- Modify: `web/src/components/document/MarkdownEditor.vue`: the parts and an `images` prop. The refusal is a `Banner` with `color="error" inset location="bottom"`, as in `CommentEditor.vue`.
- Create: `web/src/composables/useTicketImages.js`: the `images` object for one ticket: send, remove and resolve.
- Modify: `BodyEditor.vue`, `useBodyEditor.js`, `CommentEditor.vue`, `useCommentEditor.js`, `CommentItem.vue`, `CommentComposer.vue` and `TicketComments.vue`: pass `images`, and `path` and `root` where they are missing.
- Class names: each is its component's kebab-case name, such as `markdown-editor-image`, searched in `web/src` before use. `markdown-editor-link` is taken by the link box.
- Shared defaults: none changes.

## Confidence

- An inline atom in the kit follows `Hint` in `useEditorKit.js`. The node is written here because `@tiptap/extension-image` is not installed and would read any pasted `img`.
- Untested when this was written: how `@tiptap/markdown` hands an `image` token to `parseMarkdown`, and whether Chrome reports `Files` for an image dragged inside the page. Task 3 and Task 4 prove each in Chrome.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-12, AC-17, AC-20 to AC-22 | VP-1, VP-3 | Task 1, `internal/domain/images_test.go`; Task 4 |
| US-2 | AC-13, AC-14, AC-40, AC-44 | VP-4 | Task 3, Task 5, `web/tests/useEditorKit.test.js` |
| US-3 | AC-15 to AC-18, AC-39 to AC-42 | VP-4 | Task 3, Task 5 |
| US-4 | AC-15, AC-19, AC-23 to AC-26, AC-38, AC-43 | VP-2, VP-4, VP-5 | Task 1, Task 3, Task 4, Task 5 |
| US-5 | AC-11, AC-27 to AC-30 | VP-1, VP-6 | Task 1, Task 4 |
| US-6 | AC-3, AC-12, AC-13 | VP-3, VP-4 | Task 4, User Testing Guide step 13 |
| US-7 | AC-20 to AC-22, AC-27, AC-28, AC-31 to AC-35 | VP-1 | Task 1, Task 2 |
| US-8 | AC-36, AC-37 | VP-2, VP-6 | Task 2, Task 4 |

## Phase 1: images outside the board

This phase gives agents and scripts the whole feature: a file goes in the ticket's folder and its Markdown comes back.

### Task 1: the domain rules

**Kind:** core
**Breaking cases:** a PDF named `scan.png` is refused (targets trusting the name); `../../x.png` as a name to remove is not found and removes nothing (targets a path outside the folder)

**Files:**

- Create: `internal/domain/images.go`
- Modify: `internal/api/api.go`
- Test: `internal/domain/images_test.go`

**Interfaces:**

- Consumes: `(s *Service) mutate(fn func() error) error`, `store.Slug(title string) string` (gives "untitled" for a title with no usable character), `store.Write(path string, data []byte, expectedHash string) (string, error)`
- Produces:

  ```go
  type Image struct {
  	Name            string `json:"name"`
  	Path            string `json:"path"`
  	Markdown        string `json:"markdown"`
  	CommentMarkdown string `json:"comment_markdown"`
  }

  const MaxImage = 10 << 20

  func (s *Service) Attach(code, name string, data []byte) (api.Image, error)
  func (s *Service) RemoveImage(code, name string) error
  ```

- [x] **Step 1: Write the type check.** `http.DetectContentType` gives PNG, JPEG, GIF and WebP. An SVG is an XML document whose first element is `svg` in any case, read with `encoding/xml` tokens after an optional byte order mark, declaration, comments and doctype. The extensions are `.png`, `.jpg`, `.gif`, `.webp` and `.svg`, from the content. Anything else, an empty file included, is a `fail.Validation`: `<name> is not an image Diskette can show`, hint `use a PNG, JPEG, GIF, WebP or SVG image`. Over `MaxImage`: `<name> is over 10 MB`, hint `an image can be up to 10 MB`.
- [x] **Step 2: Write the naming.** Only the last segment of the given name counts, split on `/` and `\`. The base is `store.Slug` of it without its extension. A name with no letter or digit from `a` to `z` and `0` to `9` gives `image-20261227-055012` from `s.Now()`. A taken name gets `-2`, `-3` and so on, found with `os.Lstat` on the whole file name, extension included.
- [x] **Step 3: Write `Attach`.** It checks the data before the lock, then in `mutate` gets the ticket, makes `images/` beside the ticket file and writes the file. The alternative text is the given name without its extension, or the date name's base, with `\`, `[` and `]` escaped by a backslash and line breaks turned into spaces. `Markdown` is `![alt](images/x.png)` and `CommentMarkdown` is `![alt](../images/x.png)`.
- [x] **Step 4: Write `RemoveImage`.** The name must match `^[a-z0-9][a-z0-9-]*\.(png|jpg|gif|webp|svg)$`, else it is not found: `DEV-0001 has no image x.png`. In `mutate`, when any `.md` file under the ticket's folder contains `images/` followed by the name, it is a `fail.Conflict`: `x.png is used in <file name>`, hint `take it out of the text first`. Then the file is removed, and the folder when empty.
- [x] **Step 5: Test.** In `images_test.go`, with the service helper of `domain_test.go`: each of the five types by content with a wrong extension in the name; a PDF named `.png`, an empty file and a file of `MaxImage + 1` bytes, with no `images/` folder left; the same name twice gives `login.png` and `login-2.png` with the first one's bytes unchanged; `截图.png` gives the date name; `RemoveImage` of an image named by a comment is a conflict, of an unnamed one removes it and the folder, and of `../DEV-0001-ticket-x.md` is not found.
- [x] **Step 6: Run** `go test ./internal/domain/` and commit: `feat: keep a ticket's images in its folder`.

### Task 2: the CLI, MCP, the API and the guide

**Kind:** peripheral (each calls the domain)
**Breaking cases:** `ticket_attach` with `file` over `/mcp` is refused and reads nothing (targets a remote token reading local files); a 12 MB body gets 422 (targets the 1 MiB JSON limit answering in its place)

**Files:**

- Create: `internal/cli/attach.go`, `internal/httpserver/images.go`
- Modify: `internal/cli/root.go`, `internal/cli/mcp.go`, `internal/httpserver/server.go`, `internal/httpserver/mcp.go`, `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`, `internal/mcpserver/server_test.go`, `docs/wiki/guide/commands.md`, `docs/wiki/guide/ticket-files.md`, `docs/wiki/guide/ai-agents-and-mcp.md`

**Interfaces:**

- Consumes: `Attach(code, name string, data []byte) (api.Image, error)`, `RemoveImage(code, name string) error`, `domain.MaxImage`
- Produces: `mcpserver.New(svc *domain.Service, mu sync.Locker, version string, localFiles bool) *mcp.Server`; `POST /api/v1/tickets/{code}/images?name=login.png` (201, `api.Image`); `DELETE /api/v1/tickets/{code}/images/{name}` (204, 404, 409)

- [x] **Step 1: The CLI.** `attach CODE FILE`, short "Add an image to a ticket", example `diskette attach DEV-0001 ~/Pictures/login.png`. It refuses a folder or a file over the limit from its size, before reading it. It prints `Markdown`, or the whole `api.Image` with `--json`. Shell completion gives tickets, then files.
- [x] **Step 2: The API.** The body is read with `http.MaxBytesReader` at `MaxImage` bytes, before the lock. A larger body gets the domain's own refusal with 422. `name` may be missing.
- [x] **Step 3: MCP.** `ticket_attach` takes `code`, `name?`, `data?` (base64) and `file?`. Exactly one of `data` and `file` is needed. Without `localFiles`, a `file` is refused: `ticket_attach cannot read a file on this address`, hint `send its bytes in base64 as data, with a name`. The description says to put `markdown` in a ticket and `comment_markdown` in a comment. Read the file and decode the data before taking the lock. The SDK stops a request at 4 MiB, so `New` in `internal/httpserver/server.go` sets `MaxRequestBodyBytes: 14 << 20` in its `StreamableHTTPOptions`, which holds 10 MB in base64. The bearer token is checked before the body is read.
- [x] **Step 4: The guide.** `commands.md` gets the `diskette attach` section in its alphabetical place, in the shape of the other sections, from the real `--help`. `ticket-files.md` gets `images/` in the tree, a row in File names and a short section: the two relative paths, the types, the limit, and that nothing removes an image that no text names any more. `ai-agents-and-mcp.md` gets the tool's row and the sentence on `file`.
- [x] **Step 5: Try it** in a scratch project with a scratch `XDG_CONFIG_HOME`: the CLI, stdio MCP, `/mcp` with a token, and both routes with `curl`. Run `go vet ./...` and `go test ./...`, and commit: `feat: attach an image from the CLI, MCP and the API`.

### Testing

- [x] **Unit** · `internal/domain/images_test.go`: types by content, naming, refusals and removal.
- [x] **Feature** · N/A: the ways in hold no rule of their own, and the Manual drives each one.
- [x] **Verification** · Spec VP-1 and VP-2. Passed 2026-12-27: AC-20, 21, 22, 27, 28, 31 to 35 (VP-1) and AC-25, 37 (VP-2), on a fresh build with the CLI, stdio, `/mcp`, `curl` and a Docker container as the other device.

##### Manual *(covers VP-1, VP-2)*

1. In a scratch project with ticket `INK-0001`, run `diskette attach INK-0001 "Login page.png"`, and expect `![](images/login-page.png)`.
2. Run it again, and expect `images/login-page-2.png`.
3. Attach a JPEG, a GIF, a WebP and an SVG, and expect one file each with its own extension.
4. Attach a PDF named `scan.png` and a file of 10485761 bytes, and expect each refusal with no new file.
5. Call `ticket_attach` over stdio with `file`, then with `data`, and over `/mcp` with each. Expect the refusal only for `file` over `/mcp`.
6. Send an image with `curl --data-binary` to the POST route, and expect 201. Remove it with DELETE, and expect 204.
7. Name an image in a comment and remove it with DELETE, and expect 409 with the file kept.
8. Send both requests to a board from an address that may not write, and expect 403 twice.

## Phase 2: images on the board

### Task 3: images in the Visual tab

**Kind:** core (the writer decides what is saved on disk)
**Breaking cases:** `![a \[b\]](images/x.png "Title")` between two words opens on the Visual tab and saves byte for byte (targets a lost title and lost escapes); a description edited, undone and edited again saves the last one (targets a stale selection)

**Files:**

- Create: `web/src/composables/useMarkdownEditorImages.js`, `web/src/composables/useTicketImages.js`, `web/src/components/document/MarkdownEditorImage.vue`
- Modify: `useEditorKit.js`, `useMarkdownEditor.js`, `useMarkdownEditorParts.js` in `web/src/composables/`, `MarkdownEditor.vue`, `BodyEditor.vue`, `CommentEditor.vue`, `CommentItem.vue`, `CommentComposer.vue` and `TicketComments.vue`
- Test: `web/tests/useEditorKit.test.js`

**Interfaces:**

- Consumes: `imageSource(src: string, fromPath: string, root: string): string` from `useMarkdownLinks()`
- Produces: `createEditor(text, element = null, resolveImage = (src) => src)`; the `images` prop of `MarkdownEditor`, an object or null:

  ```js
  /**
   * @typedef {object} EditorImages
   * @property {(src: string) => string} resolve - The URL that shows an image's source, empty for one not loaded.
   * @property {(file: File, name: string) => Promise<{ name: string, src: string, alt: string }>} send - Adds a file.
   * @property {(name: string, keepalive?: boolean) => Promise<void>} remove - Removes a file that send added.
   */
  ```

- [x] **Step 1: The node.** Inline, atom, selectable, not draggable, with `src`, `alt` and `title`. It reads the `image` token and writes `![alt](src "title")`, with the token's raw text while no attribute has changed. It renders an `img` with the resolved source, `alt`, `draggable="false"` and `data-source` with the source as written. `parseHTML` accepts only an `img[data-source]`, so an image of a pasted page is left out as today. Check an image in a link, in bold, in a list and in a table cell: each round-trips or opens on the Markdown tab as it does today.
- [x] **Step 2: Its look.** The rules of `.markdown :deep(img)` in `Markdown.vue` (`max-width: 100%`, `height: auto`, `var(--radius-sm)`), and a 2 px accent outline with a 2 px offset while selected. An image that cannot load shows its alternative text.
- [x] **Step 3: The description.** `MarkdownEditorImage` shows while the selection is one image: the field "Image description" with the alternative text, and Remove image at the right, on `var(--surface-2)` between the text and the notice. A click on the image puts the focus in the field with its text selected; an arrow key leaves the focus in the text, so Backspace removes the image and Tab goes to the field. Typing changes the node at once as one undo step per pause, as ProseMirror's history groups it. Enter and Escape return the cursor behind the image. Escape here never reaches the editor's `onKeydown`, which would cancel the edit. The strip is off while the editor is `readonly`, and hidden on the Markdown tab.
- [x] **Step 4: The sources.** `useTicketImages` builds the `images` object from the ticket's code, the text's path and the root. A new comment has no file, so its path is the ticket's folder plus `comments/new.md`. `send` and `remove` arrive with the board's upload; this task gives `resolve`.
- [x] **Step 5: Test.** One case in `web/tests/useEditorKit.test.js`: `fidelity` of a body with an image that has a title, escapes and text on both sides gives `isMarkdownNeeded` false and the same text.
- [x] **Step 6: Check in Chrome** at 1440 and 390 px in light and dark: a tall and a wide image, the selection, focus and hover. Run `cd web && npx vitest run tests/useEditorKit.test.js` and `npm run lint`, and commit: `feat: show and describe images in the editor`.

### Task 4: add images on the board

**Kind:** peripheral (UI wiring; the domain holds the rules)
**Breaking cases:** three files dropped at once, the second a PDF, add the first and the third in order and name the second (targets a queue that stops); Cancel while a file is being sent leaves no file (targets an answer that comes after the editor is gone)

**Files:**

- Create: `web/src/api/images.js`, `web/src/components/icons/IconImage.vue`, `MarkdownEditorDrop.vue`, `MarkdownEditorPicker.vue` and `MarkdownEditorSending.vue` in `web/src/components/document/`
- Modify: `web/src/api/client.js`, `useMarkdownEditorImages.js`, `useMarkdownEditorToolbar.js`, `useMarkdownEditor.js`, `useEditorKit.js`, `useTicketImages.js`, `useBodyEditor.js`, `useCommentEditor.js` in `web/src/composables/`, `MarkdownEditor.vue`

**Interfaces:**

- Consumes: `POST /api/v1/tickets/{code}/images?name=login.png` with the file as its body, which answers `{ name, path, markdown, comment_markdown }`; `DELETE /api/v1/tickets/{code}/images/{name}`; the `images` object with `resolve`, `send` and `remove`
- Produces: `keepImages(): void` on the exposed `MarkdownEditor`, which marks the current text as the one that stays

- [x] **Step 1: Taking files.** The editor's frame listens for `paste`, `dragover`, `dragleave` and `drop` in the capture phase, so TipTap and the text area never see a file. A paste counts when the clipboard has a file and no `text/plain` that is more than spaces. A drag counts when its types include `Files` and it did not start in this page. An editor with no `images`, or a `readonly` one, takes nothing and leaves the event alone. The picker takes several files with `accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"`.
- [x] **Step 2: Naming a paste.** A browser names a pasted screenshot `image.png`. For a paste with that name, send no name, and show "Adding image…". Every other file keeps its name.
- [x] **Step 3: Sending.** Files go one after another. The browser checks the type and the 10 MB limit first. While a file is sent, a row with its name is in the text: a ProseMirror widget decoration on the Visual tab, which edits around it move, and `MarkdownEditorSending` under the source on the Markdown tab. The image goes where the row is, or at the cursor when there is no row, and the cursor goes behind it unless the user has moved it. Save, Post and Ctrl+Enter are off meanwhile. A refusal shows its banner until the next file or the next save, and several refusals in one drop show the last one with all of them announced.
- [x] **Step 4: Announcing.** Through `useAnnounce`: `Adding login.png`, `login.png added`, `login.png was not added. Use a PNG, JPEG, GIF, WebP or SVG image.`
- [x] **Step 5: Cleaning up.** The composable remembers each name that `send` returned. When the editor's scope ends, it removes each one that the kept text does not name with `images/` and the name. The kept text is empty until `keepImages` is called, which the owners do after a save, Keep mine or Copy mine that went through, before they close. A file whose answer comes after the scope ended is removed then, and not put in any text. On `pagehide` with `persisted` false, the same removal runs with `keepalive`. A failed removal is silent, since a 409 means that another text uses the file.
- [x] **Step 6: The button.** `image` is after `link` in the insert group, with `IconImage`. It works on both tabs, so `canRun('image')` depends only on `images` and `readonly`, and without `images` the tool is not shown. On the Markdown tab it is the toolbar's one Tab stop.
- [x] **Step 7: Check in Chrome** at 1440 and 390 px in light and dark: paste, drop, the picker, both tabs, both editors, hover, focus and Tab order, the highlight, the row, each refusal, the server stopped while a file is sent, Cancel during a send, Discard, leaving the ticket, and a link from a comment to an image that another comment added. Then run `cd web && npm run lint && npm run build`, check the initial JavaScript against 150 KB, and commit: `feat: paste, drop and pick images on the board`.

### Task 5: the description under its image

**Kind:** core (the node view must not change what is saved)
**Breaking cases:** typing in the field keeps the focus after each key (targets a node view made again on each change); Escape after a second edit restores the description of the second opening (targets a stale start value)

- [x] **Step 1:** Draw each image of the Visual tab with its description, its field and Remove image, as the mockup `progress/mockup/amend.html` shows.
- [x] **Step 2:** Show the description under the images of the saved description and comments.
- [x] **Step 3:** Check in Chrome at 1440 and 390 px in every theme, and commit: `feat: show an image's description under it`.
- [x] **Step 4:** Attach a new image with an empty description, on the board, the CLI, MCP and the API, and commit: `feat: leave a new image without a description`.

### Testing

- [x] **Unit** · `web/tests/useEditorKit.test.js`: an image round-trips. The whole web suite: 2757 passed.
- [x] **Feature** · N/A: happy-dom has no clipboard files, drags or layout; the Manual drives a real Chrome.
- [x] **Verification** · Spec VP-4 again, for Task 5. Driven in Chrome on 2026-12-27: AC-15 to AC-19 and AC-39 to AC-44 pass. VP-5 was driven again and passes.
- [x] **Verification** · Spec VP-3, VP-4, VP-5 and VP-6. Driven in Chrome on 2026-12-27 on a fresh build:
  - AC-1 to AC-12: pass (VP-3). Paste between two words, several dropped files with one refused, the picker by keyboard, both tabs, both editors, the row, the highlight and the announcements. A drag from a real desktop was not driven.
  - AC-13 to AC-19: pass (VP-4). The description by mouse and by keyboard, Remove image and undo, 390 px, and the same hash after a save with no change.
  - AC-23, AC-24, AC-26 and AC-38: pass (VP-5). Each way an edit ends with one editor, and 15 cases with two.
  - AC-29, AC-30 and AC-36: pass (VP-6). A PDF, a file over 10 MB, a wrong content, a stopped server, and a board opened from another address.

##### Manual *(covers VP-3, VP-4, VP-5, VP-6)*

1. Serve a scratch project with `INK-0001`, open its description and paste a screenshot between two words. Expect the image there and the cursor behind it.
2. Save, and expect one file in `images/` and its Markdown in the ticket file.
3. Open a new comment on the Markdown tab, drop two images, and expect two `../images/` lines at the cursor. Post, and expect both shown.
4. Open the description again, and expect the Visual tab. Select the image, change its description and save. Expect only the alternative text changed in the file.
5. Open it, change nothing and press Save. Expect the file's hash unchanged.
6. Add two images, take one out and save. Expect the one that is named, and no other new file.
7. Add an image and press Cancel, then Discard. Expect its file gone. Do the same by opening another ticket.
8. Drop a PDF, then a file of 10485761 bytes, then stop the server and drop an image. Expect each reason with the text unchanged.
9. Repeat 1 and 4 at 390 px, and expect no sideways scroll.
10. Open the board from an address that may not write, and expect no editor and the images shown.

## User Testing Guide

*Rehearsed 2026-12-27: driven once, 3 steps corrected and re-driven.*
*Needs you: Setup step 2 (start the board), and Walkthrough step 14 (a phone).*

### Setup

1. The scratch project is made by a script: a team of `ada` (you) and `sam`, a ticket `INK-0001` with a description and a comment, and a `pictures` folder with `Login page.png`, `Wide table.jpg`, `sales.pdf` and `recording.gif`, which is over 10 MB. To make it again from the start:

   ```
   /tmp/claude-1000/s/804230398688/scratchpad/images/setup.sh
   ```

2. Start the board, and leave it running:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/images/project
   export XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/images/config
   /storage/development/lioneil/diskette/diskette serve --port 7790
   ```

3. Open a second terminal:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/images/project
   export XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/images/config
   alias dk=/storage/development/lioneil/diskette/diskette
   ```

### Walkthrough *(covers VP-1 to VP-6)*

1. Open http://127.0.0.1:7790/tickets/INK-0001 and click the description. Take a screenshot to the clipboard, put the cursor after the first sentence and press Ctrl+V. Expect the image there, with "Describe the image" under it.
2. Click the image. Expect a field under it with a Save icon inside, and a Remove icon over the image. Type `The export button after a click` and press the Save icon. Expect those words centered under the image.
3. Press the main Save button. Expect the image in the description with its words under it, and `ls docs/dev/*/INK-0001/images` to show one file.
4. Click the description again. Expect the Visual tab with the image. Click the words under it, type something else and press Escape. Expect the old words back and the editor still open.
5. Drag `Login page.png` and `sales.pdf` over the editor together. Expect "Drop the image to add it". Drop them, and expect the image added and "sales.pdf was not added".
6. Move the pointer over the new image and press the Remove icon at its top right. Press Ctrl+Z, and expect it back.
7. Press Cancel, then Discard. Expect `ls docs/dev/*/INK-0001/images` to show only the file of step 3.
8. Press Add a comment. Press Insert image, the picture icon after Link in the toolbar, and pick `Wide table.jpg`. If the icon is out of view, swipe the toolbar sideways, or hold Shift and turn the mouse wheel over it. Expect it no wider than the text. Press Post, and expect it in the comment with no words under it.
9. Press Edit on that comment, open the Markdown tab and expect `![](../images/wide-table.jpg)`. Press Cancel.
10. Click the description to edit it, and drop `recording.gif` on the editor. Expect "An image can be up to 10 MB." and the text kept. Press Cancel.
11. In the second terminal, attach a file, and expect `![](images/login-page.png)`:

    ```
    dk attach INK-0001 "../pictures/Login page.png"
    ```

12. Attach `../pictures/sales.pdf` with the same command, and expect the refusal that names the five types.
13. Use one image in two open editors:

    - Click the description and drop `Login page.png` on it.
    - In the second terminal, run `ls docs/dev/*/INK-0001/images`. Expect the new file, `login-page-2.png`.
    - Press Add a comment, open its Markdown tab and type:

      ```
      ![login](../images/login-page-2.png)
      ```

    - Press Cancel on the description, then Discard.
    - Press Post on the comment. Expect the image in the comment, with "login" under it.
14. On a phone, open a board served with `--host` and `--allow-writes`, edit the description and press Insert image. Expect the phone's own picker with the camera and the library.

### Cleanup

1. Press Ctrl+C in the first terminal, and remove the project:

   ```
   rm -r /tmp/claude-1000/s/804230398688/scratchpad/images
   ```
