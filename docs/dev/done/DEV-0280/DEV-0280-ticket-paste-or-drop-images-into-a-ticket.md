---
title: Paste or drop images into a ticket
type: feature
priority: Medium
reporter: lioneil
labels: [v1, web]
points: 8
created: 2026-12-26T11:35:07+08:00
updated: 2026-12-27T13:39:58+08:00
sprint: SPRINT-0012
rank: 21672
resolved: 2026-12-27T13:39:58+08:00
---

### Goal

**As someone who files a bug from the board**, _I want to paste, drop or upload a screenshot into a ticket_, **so that** _I can show the problem without leaving the browser_.

### Need / Pain / Gain

A ticket already shows an image that its Markdown points to, since `internal/httpserver/files.go` serves project files. To add one, the person has to save the file into the ticket's folder and type its relative path by hand. A screenshot is the most useful part of many bug reports, and today it takes the most steps.

### Business Value

Bug reports arrive with the picture in them, and the picture is committed with the ticket.

### Feature checklist

#### Settings entry

N/A: images go in the ticket's own folder, so there is nothing to choose.

#### Keyboard shortcut

N/A for a new key: paste is the browser's own Ctrl+V or ⌘V while an editor has the focus.

#### Context menu entry

Unchanged.

#### Keyboard navigation

The editor's toolbar gets an Insert image button after Link, which opens the file picker and is reached like its other buttons. After an insert, the caret is behind the image. An arrow key onto an image selects it and shows its description, and Tab goes to the field.

#### Accessibility

The button's name is Insert image. A new image has no alternative text until the user writes its description. The upload's start, end and failure are announced.

#### Components and styling

Reuses the description editor and its toolbar, and the comment editor of DEV-0035. New: a drop highlight on the editor, a row that names the file being sent, and the image's description field. The mockup was approved on 2026-12-27.

#### Responsive layout

At 390 px the button opens the phone's own picker, which offers the camera and the photo library. A wide image scales to the width of the text.

#### Read-only board

No button and no drop highlight. The server refuses an upload with the same 403 as other writes.

#### Empty, loading and error states

While the file is sent, a row shows its name. A refused type or size says which types and what size are allowed, and the text typed so far is kept.

#### Live updates

The image file is written before the ticket text that names it, so another browser never shows a broken image.

#### CLI, MCP and API parity

`diskette attach CODE FILE` copies a file into the ticket's folder and prints the Markdown for it, with a matching MCP tool and API route.

#### Bulk operations

N/A: an image belongs to one text.

#### Documentation

The Ticket files page of the wiki guide says where the images are, and the Commands page gets the new command.

### Out of Scope

- Files other than images, such as logs and PDFs.
- Resizing, cropping or drawing on an image.
- Images in wiki pages, which DEV-0194 decides.

### Additional information

- Source: the user's list for v1.0.0 and after, 2026-12-26.
- Design: a mockup is approved before the UI is built.
- Related: DEV-0035 (comments from the board, built first), DEV-0194.
- Decided 2026-12-26: PNG, JPEG, GIF, WebP and SVG are accepted, up to 10 MB each, and `check` does not report an image that no text names any more. An SVG can hold script: the headers that `file` in `internal/httpserver/files.go` sends keep one opened on its own from running it with the board's origin.
- Decided 2026-12-27: the button is after Link and scrolls with the tools; an image added before Cancel is removed; a file is sent when it is added, into the ticket's `images/` folder.
- The Visual tab cannot show an image today, so a text with one opens on the Markdown tab. Adding that took the ticket from 5 to 8 points on 2026-12-27.
- Open questions: none.
