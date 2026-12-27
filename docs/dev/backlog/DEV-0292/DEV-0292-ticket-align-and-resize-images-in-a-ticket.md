---
title: Align and resize images in a ticket
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-12-27T13:03:14+08:00
updated: 2026-12-27T13:03:14+08:00
---

### Goal

**As someone who adds screenshots to a ticket**, _I want to set the size of an image and place it left, center or right_, **so that** _a large screenshot does not push the text apart and a small one is where I want it_.

### Need / Pain / Gain

An image in a ticket shows at its own size, up to the width of the text, and is centered. A full screenshot takes most of the drawer, even when the reader needs only a glance at it. There is no control for either on the board.

### Business Value

Tickets with several screenshots stay short enough to read.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A. The controls are reached with Tab from a selected image.

#### Context menu entry

N/A. The controls belong to the selected image in the editor.

#### Keyboard navigation

With an image selected in the Visual tab, Tab goes through its controls: the description, Save, Remove, and the new alignment and size controls. Arrow keys move within the alignment group. Escape returns to the text. Every size a mouse can set can also be set with the keyboard.

#### Accessibility

Each control has a name and a pressed state, and a change of alignment or size is announced. The controls are visible over light and dark images, in all four themes.

#### Components and styling

It extends the selected image's controls from DEV-0280, which has Remove over the image and the description under it. The user approves a mockup of the controls before they are built. The words under an image follow its alignment and its width.

#### Responsive layout

At 390 px an image is never wider than the text, whatever size was set, and text does not wrap beside it. No sideways page scroll at 1440 px or 390 px.

#### Read-only board

A viewer sees each image at its size and place, with no controls.

#### Empty, loading and error states

An image with no size or alignment is centered at its own size, as today. A size or an alignment in the file that Diskette cannot read is ignored, and the file is left as it is.

#### Live updates

Size and alignment are part of the text, so a change from the CLI, an agent or another browser appears as any edit of the text does, with the same conflict notice.

#### CLI, MCP and API parity

Unchanged. Every way to edit a ticket's text can write the notation.

#### Bulk operations

N/A. It applies to one image in one text.

#### Documentation

The Images section of `docs/wiki/guide/ticket-files.md` shows the notation and how other Markdown apps display it.

### Out of Scope

- Cropping, rotating or drawing on an image.
- Making the image file itself smaller.
- Several images side by side in a grid.

### Additional information

- Source: the user's request on 2026-12-27, while reviewing DEV-0280.
- Design: none yet. A mockup comes first.
- Related: DEV-0280, whose image controls this extends.
- Open questions:
  - How the file stores size and alignment. Standard Markdown has no notation for either. HTML in the file, such as an `img` tag with `width` and `align`, is readable by some other apps, and the editor has to learn to show and edit it. A notation of Diskette's own is shorter, and other apps would show it as text or ignore it.
  - Whether the size is a choice of a few widths, such as small, medium and full, or a handle to drag.
  - Whether text wraps beside a left or right image, or the image keeps its own line.
