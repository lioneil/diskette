# Paste or drop images into a ticket

A person who writes a ticket's description or a comment on the board can paste, drop or pick an image. The file goes in the ticket's folder and the text shows it in place. The same is possible from the CLI, MCP and the API. The ticket's Feature checklist holds the details, and this spec states the bar.

## Decisions

- **A file is sent when it is added.** The Markdown tab needs a real path at once, and the text is never saved before its image. The option rejected is to send the files on Save, which leaves no unused file but makes a failed save harder to recover from.
- **Images go in `images/` in the ticket's folder.** The folder moves and is committed with the ticket. The ticket file links `images/x.png`, and a comment links `../images/x.png`.
- **The Insert image button is after Link.** It scrolls with the other tools. The option rejected is a place beside the tabs, always in view. The user picked it on 2026-12-27.
- **Cancel removes the images added in that edit.** A wrong screenshot would otherwise stay in the ticket's folder and could be committed to a public repository. The user picked it on 2026-12-27. An image added and then taken out of the text before Save is removed for the same reason.
- **The server refuses to remove an image that a text of the ticket names.** The board removes only what the open edit added, and this check protects a file that another comment has started to use meanwhile.
- **The file's content decides its type and its extension.** A file name can be wrong, and the name decides how the file is served later.
- **The Visual tab learns images.** Today a text with an image opens on the Markdown tab, so an image could not be seen where it was added.
- **An image from a pasted web page is still left out.** Only an image file is added. A pasted page's own image tags would put links to other sites, or whole files as text, in the ticket.
- **An agent on another computer sends the image's bytes.** `ticket_attach` reads a file path only when it runs over stdio on this machine, so a token for the `/mcp` address cannot read this machine's files.
- **Removing an image has no command or MCP tool.** The API route exists for Cancel on the board. A person or an agent removes the file from the ticket's folder.

## User Stories

**US-1. As someone who files a bug on the board**, _I want to paste, drop or pick a screenshot_, **so that** _I can show the problem without leaving the browser_. Where: this ticket.

**US-2. As someone writing in the Visual tab**, _I want to see the image in the text_, **so that** _I know it is the right one and in the right place_. Where: this ticket.

**US-3. As someone who added an image**, _I want to describe it_, **so that** _a person who cannot see it knows what it shows_. Where: this ticket.

**US-4. As someone who added the wrong image**, _I want to remove it or cancel_, **so that** _it does not stay in the repository_. Where: this ticket.

**US-5. As someone whose image is refused**, _I want to know why and keep my text_, **so that** _I can fix it without starting again_. Where: this ticket.

**US-6. As someone on a phone**, _I want to add a photo from the camera or the library_, **so that** _I can report what I see_. Where: this ticket.

**US-7. As an agent or a script**, _I want to attach an image and get its Markdown_, **so that** _I can use it in a description or a comment_. Where: this ticket.

**US-8. As a reader of a board I may not change**, _I want to see the images with no control that fails_, **so that** _I know what I can do_. Where: this ticket.

**US-9. As a reader of a ticket**, _I want its images shown in the description and the comments_, **so that** _I see what the writer saw_. Where: exists: `imageSource` in `web/src/composables/useMarkdownLinks.js` and `file` in `internal/httpserver/files.go`.

## Acceptance Criteria

### Adding

- AC-1: When the user pastes an image file in an editor, the board shall add it at the cursor. (US-1)
- AC-2: When the user drops an image file on an editor, the board shall add it at the cursor. (US-1)
- AC-3: When the user presses Insert image, the board shall open the file picker for images. (US-1, US-6)
- AC-4: When several files are added at once, the board shall add each one in the order given. (US-1)
- AC-5: While a file is held over an editor, the editor shall show "Drop the image to add it". (US-1)
- AC-6: While a file is being sent, the editor shall show a row with its name in place of the image. (US-1)
- AC-7: While a file is being sent, Save, Post and Keep mine shall be off, the Ctrl+Enter key included. (US-1)
- AC-8: When an image is added, the cursor shall be behind it. (US-1)
- AC-9: When a clipboard holds an image and a text other than the names of its files, the board shall paste the text. (US-1)
- AC-10: When a file is added on the Markdown tab, the board shall write its Markdown at the cursor. (US-1)
- AC-11: The board shall announce the start, the end and the failure of each send. (US-1, US-5)
- AC-12: Insert image shall work on both tabs. (US-1, US-6)

### Seeing and describing

- AC-13: The Visual tab shall show an image at most as wide as the text, with its file resolved against the ticket or the comment. (US-2, US-6)
- AC-14: When a text with a Markdown image is opened, the editor shall open on the Visual tab and save the image's Markdown unchanged. (US-2)
- AC-15: When an image is selected by a click or an arrow key, the editor shall show Image description under the image, with Save inside the field, and Remove image over the image's top right corner. (US-3, US-4)
- AC-16: When the user types in Image description, the image's alternative text shall change with it. (US-3)
- AC-17: A new image shall have no alternative text until the user writes one, whichever way it is attached. (US-3)
- AC-18: When the user presses Save or Enter in Image description, the field shall close and the cursor shall return to the text, with the edit still open. (US-3)
- AC-39: When the user presses Escape in Image description, the old description shall return, the field shall close and the edit shall stay open. (US-3)
- AC-40: The board shall show an image's description centered under it, in the editor and in the saved description and comments. (US-2, US-3)
- AC-44: The board shall center an image on a line of its own, in the editor and in the saved description and comments. (US-2)
- AC-41: While an image in the editor has no description, the board shall show "Describe the image" under it. (US-3)
- AC-42: When the user clicks the words under an image in the editor, Image description shall open for that image. (US-3)
- AC-43: While the pointer is over an image in the editor, the board shall show Remove image over it. (US-4)
- AC-19: When the user presses Remove image, the image shall leave the text, and Undo shall bring it back. (US-4)

### Files

- AC-20: When an image is attached, the domain shall write it in `images/` in the ticket's folder. (US-1, US-7)
- AC-21: The file name shall be the slug of the given name, or `image-<date>-<time>` when there is no usable name, with the extension of the content's type. A name that Windows reserves, such as `con`, shall get `image-` before it. (US-1, US-7)
- AC-22: When the name is taken, the domain shall add the next free number, such as `login-2.png`, and never replace a file. (US-1, US-7)
- AC-23: When an edit ends without a save, the board shall remove the files that the edit added. (US-4)
- AC-24: When an edit is saved, the board shall remove the files it added that the saved text does not name. (US-4)
- AC-25: If a text of the ticket names the image, then the API shall refuse to remove it with 409. (US-4)
- AC-26: When Copy mine closes an editor, the board shall keep the files that the copied text names. (US-4)
- AC-38: While another open edit on the page names a file that an ended edit added, the board shall keep the file until that edit ends. (US-4)

### Refusals

- AC-27: If a file's content is not PNG, JPEG, GIF, WebP or SVG, then the domain shall refuse it and name the five types. (US-5, US-7)
- AC-28: If a file is over 10 MB (10 × 1024 × 1024 bytes), then the domain shall refuse it and name the limit. (US-5, US-7)
- AC-29: If a file is refused or cannot be sent, then the editor shall show its name and the reason above the buttons. (US-5)
- AC-30: If a file is refused or cannot be sent, then the text shall stay as typed and the edit open. (US-5)

### Other ways in

- AC-31: When `diskette attach CODE FILE` runs, the CLI shall print the image's Markdown for the ticket file. (US-7)
- AC-32: Where `--json` is given, `diskette attach` shall print the file's path and its Markdown for the ticket file and for a comment. (US-7)
- AC-33: The MCP tool `ticket_attach` shall attach base64 data with a name and return the same fields. (US-7)
- AC-34: Where the MCP server runs over stdio, `ticket_attach` shall also take a file path. (US-7)
- AC-35: If `ticket_attach` gets a file path over HTTP, then it shall refuse it and ask for the data. (US-7)

### Read-only board

- AC-36: While the board cannot be written, it shall show no editor, no Insert image and no drop highlight. (US-8)
- AC-37: If a client that may not write sends or removes an image, then the API shall answer 403. (US-8)

## Design

### Domain: `internal/domain/images.go`

`Attach(code, name string, data []byte) (api.Image, error)` checks the size and the type, names the file and writes it inside `mutate`. `RemoveImage(code, name string) error` removes one file from `images/`, and the folder when it is empty. A name with a folder in it is not found. It refuses a file that the ticket file, a comment or a document of the ticket names. `api.Image` holds `name`, `path` (from the project folder), `markdown` (for the ticket file) and `comment_markdown` (for a comment). The type comes from `net/http`'s `DetectContentType`, and an SVG from an XML document whose root element is `svg`.

### API

`POST /api/v1/tickets/{code}/images?name=login.png` takes the file's bytes as its body and answers 201 with `api.Image`. A body over the limit is refused with 422 without being read whole. `DELETE /api/v1/tickets/{code}/images/{name}` answers 204, 404 or 409. Both pass the Host, Origin and write guards of `ServeHTTP`.

### CLI and MCP

`diskette attach CODE FILE` is in `internal/cli/attach.go`. `ticket_attach` takes `code` and either `name` with `data`, or `file`. `mcpserver.New` is told whether it may read files, which only `diskette mcp` allows.

### Editor

`useEditorKit.js` gets an inline Image node that keeps the source as written and shows the one a `resolveImage` function gives. It reads only its own markup back from the clipboard. The placeholder is a ProseMirror decoration, so it never enters the text or the undo history, and it moves with the text around it. `useMarkdownEditorImages.js` takes the files, sends them one after another and remembers what this edit added. `MarkdownEditorImage.vue` is the description field, `MarkdownEditorDrop.vue` the highlight and `MarkdownEditorSending.vue` the row. The owner of the editor gives it an `images` object that sends, removes and resolves; an editor without one has no Insert image and takes no files.

### Errors

The reasons shown are "Use a PNG, JPEG, GIF, WebP or SVG image.", "An image can be up to 10 MB." and "The board cannot reach Diskette. Add the image again once it is running." The browser checks the type and the size before it sends. The server checks both again.

## Verification Plan

### VP-1: Attach outside the board (covers AC-20, AC-21, AC-22, AC-27, AC-28, AC-31, AC-32, AC-33, AC-34, AC-35)
- **Preconditions:** a scratch project with one ticket, an image of each type, a PDF named `.png` and a file one byte over the limit.
- **Expectations:** each image is written once with the right name and Markdown, and each wrong file is refused with nothing written.
- **Verified when:** the CLI, stdio MCP and HTTP MCP runs show the outputs and the files on disk match.

### VP-2: The API and its guards (covers AC-25, AC-37)
- **Preconditions:** a board served from the scratch project, and a second one reached from an address that may not write.
- **Expectations:** an unnamed image is removed, a named one is kept, and the read-only client changes nothing.
- **Verified when:** the answers are 201, 204, 409 and 403 and the files match them.

### VP-3: Add an image (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12)
- **Preconditions:** Chrome on a served board, with the description and a new comment opened in turn.
- **Expectations:** paste, drop and the picker each put the image where the cursor is, on both tabs.
- **Verified when:** the saved Markdown holds the image at that place, and the row, the highlight and the announcements were seen.

### VP-4: See, describe and remove an image (covers AC-13, AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-39, AC-40, AC-41, AC-42, AC-43, AC-44)
- **Preconditions:** a saved description and a saved comment, each with an image.
- **Expectations:** both open on the Visual tab with the image loaded, and the description is edited by mouse and by keyboard.
- **Verified when:** the saved Markdown holds the new description, and an edit that changed nothing leaves the file's bytes unchanged, at 1440 px and 390 px.

### VP-5: No file is left behind (covers AC-23, AC-24, AC-26, AC-38)
- **Preconditions:** an open edit that added two images.
- **Expectations:** Cancel, leaving the ticket and a save without one image each remove what no text names.
- **Verified when:** the `images/` folder holds only the images that the saved or copied text names.

### VP-6: Refusals and the read-only board (covers AC-29, AC-30, AC-36)
- **Preconditions:** an open edit with typed text, a PDF, a file over the limit, a stopped server and a read-only board.
- **Expectations:** each failure shows its reason and keeps the text.
- **Verified when:** the three reasons show with the text unchanged, and the read-only board has no editor.

## Amendments

- 2026-12-27, review: AC-7 changed from "Save and Post shall be off" to "Save, Post and Keep mine shall be off". Keep mine saved the text without the image and said nothing.
- 2026-12-27, review: AC-9 changed from "holds both text and an image" to "holds an image and a text other than the names of its files". macOS is reported to put a copied file's name on the clipboard as text.
- 2026-12-27, review: AC-17 changed from "without the extension" to "without an image extension". A name such as `v1.2 release` was cut at its dot.
- 2026-12-27, review: AC-21 changed: a name that Windows reserves gets `image-` before it. Some Windows versions cannot check out a repository with `con.png`.
- 2026-12-27, review: AC-38 added. Cancel in the description removed a file that an open comment named.
- 2026-12-27, review: known limits of AC-23 recorded. A file stays when the page goes away before the server's answer arrives, or when the server cannot be reached. An unsaved text in another browser does not keep a file.
- 2026-12-27, user review: AC-15 changed: the field moves from between the text and the buttons to under its image, with Save as an icon inside it, and Remove image becomes an icon over the image.
- 2026-12-27, user review: AC-18 changed from "Enter or Escape" to "Save or Enter", and AC-39 added: with a Save button, Escape puts the old description back.
- 2026-12-27, user review: AC-40 to AC-43 added. The description shows under the image, in the editor and after saving. Wiki pages and documents keep their images without it.
- 2026-12-27, user review: AC-17 changed from "shall be its file name without an image extension" to "no alternative text until the user writes one". A file name says nothing about the picture, and the board now shows the words under the image.
- 2026-12-27, user review: AC-44 added. Images are centered by default, each on its own line. Wiki pages and documents do not change.
