---
title: Show a ticket's featured image on its kanban card
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
created: 2026-10-31T09:33:05+08:00
updated: 2026-10-31T09:33:16+08:00
rank: 54272
---

Show a ticket's featured image at the top of its kanban card, so a ticket about a screen or a design is recognisable at a glance. The featured image is the last image in the ticket's body that points at a file in the project, the rule agent-kit's board used.

### Need / Pain / Gain

agent-kit's board showed the last artifact image of a ticket on its card. Diskette's port of the board dropped `featured_image`, so a card is text only, and a ticket whose body holds a screenshot or a mockup looks like every other card until it is opened. A body image already renders in the ticket drawer through `/files`, so the image is there; the card just never shows it.

### Business Value

Visual tickets (UI bugs, mockups, design changes) are found on the board by sight, and the board keeps a feature agent-kit users relied on.

### User Story

As someone scanning the board, I want a ticket that carries a screenshot to show it on its card, so that I can find the visual tickets without opening each one.

### Acceptance Criteria

1. [ ] **Given** a ticket whose body has one or more images with a relative path to a file in the project, **when** the board loads, **then** its card shows the last of them above the title, scaled to the card's width and cropped to a fixed height.
2. [ ] **Given** a ticket whose body has no image, only external images (`http:`, `https:`, `//`), or images whose file is not found, **when** the board loads, **then** its card looks as it does today, with no empty frame.
3. [ ] The API returns each ticket's featured image as a `featured_image` URL under `/files/`, or `null`, worked out by the server from the body.
4. [ ] An image that fails to load hides its frame, and the card keeps its normal layout.
5. [ ] The image is decorative on the card: it has an empty `alt`, and the card's accessible name is unchanged.
6. [ ] Editing a ticket's body from the CLI, an agent or the drawer updates its card's image on the next live update.

### Feature checklist

#### Settings entry

A `Show card images` switch in the Settings modal's Board section, on by default, saved in browser storage under a `diskette.` key listed in `web/src/preferences.js`.

#### Keyboard shortcut

N/A: showing an image is not an action.

#### Context menu entry

N/A: no action to add. Opening the image itself stays in the drawer.

#### Keyboard navigation

N/A: the image is not focusable and adds no Tab stop. The card is reached and opened as today.

#### Accessibility

`alt=""` and no role, so screen readers read the card as before. The image frame has no text over it, so contrast is unchanged in both themes. `loading="lazy"`, and no animation, so reduced motion needs nothing.

#### Components and styling

Gesso's kanban card has no image slot. The mockup decides the frame (height, crop, radius, the gap to the title), and the class is added to Gesso first if it belongs in the guide, then copied here. The user approves the mockup before the UI is built.

#### Responsive layout

At 1440 px the image spans the card's width at a fixed height. At 390 px the same, with the card at the phone column width. No sideways scroll at either.

#### Read-only board

The same as a writable board: viewing the image needs no write access, and `/files` already serves it to a read-only board.

#### Empty, loading and error states

No image: the card as today. Loading: the frame holds its height with the `--surface-2` fill so the card does not jump. Error: the frame is removed. No toast for any of them.

#### Live updates

A body edited from the CLI, an agent or another browser recomputes `featured_image` on the server, and the card swaps or drops its image on the next live update.

#### CLI, MCP and API parity

`featured_image` is a field of the ticket in `/api/v1` and in the MCP ticket listing. `diskette show` prints it as a `featured image` line when it is set. No new command.

#### Documentation

The README gains a line saying the last project image in a ticket's body becomes its card's image. No wiki page covers writing tickets yet.

### Out of Scope

- Choosing a featured image other than the last one, for example through a frontmatter field.
- Uploading or attaching images from the board.
- Thumbnails or resized copies on the server.

### Additional Information

- Design: mockup needed before building; Gesso has no card image yet.
- Related: DEV-0004 (the board port that dropped `featured_image`). agent-kit's rule is `featured_image` in `tools/docs/server.py`, with its tests in `tools/docs/test_server.py`.
- Open questions: agent-kit only took images under an `artifacts/` folder; this ticket takes any relative image in the project. Should it be limited to the ticket's own folder?
