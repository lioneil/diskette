---
title: Show a ticket's featured image on its kanban card
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
created: 2026-10-31T09:33:05+08:00
updated: 2026-11-25T23:32:34+08:00
rank: 54272
resolved: 2026-11-25T23:32:34+08:00
---

Show a ticket's featured image at the top of its kanban card, so a ticket about a screen or a design is recognisable at a glance. The card's cover is the first image in the ticket's body: a file in the project, resolved as the drawer resolves it, or an `http:` or `https:` image.

### Need / Pain / Gain

agent-kit's board showed the last artifact image of a ticket on its card. Diskette's port of the board dropped `featured_image`, so a card is text only, and a ticket whose body holds a screenshot or a mockup looks like every other card until it is opened. A body image already renders in the ticket drawer through `/files`, so the image is there; the card just never shows it.

### Business Value

Visual tickets (UI bugs, mockups, design changes) are found on the board by sight, and the board keeps a feature agent-kit users relied on.

### User Story

As someone scanning the board, I want a ticket that carries a screenshot to show it on its card, so that I can find the visual tickets without opening each one.

### Acceptance Criteria

1. [x] **Given** a ticket whose body has one or more images, **when** the board loads, **then** its card shows the first of them above its type and code, across the card's full width, up to 160 px high and cropped past it.
2. [x] **Given** a ticket whose body has no image, or images only inside code or HTML comments, **when** the board loads, **then** its card looks as it does today, with no empty frame.
3. [x] The API returns each ticket's first body image as `cover`, its source as written in the body, worked out by the server; the key is left out when the body has none. The web board resolves a relative source to its `/files/` URL.
4. [x] An image that fails to load hides its frame, and the card keeps its normal layout.
5. [x] The image is decorative on the card: it has an empty `alt`, and the card's accessible name is unchanged.
6. [x] Editing a ticket's body from the CLI, an agent or the drawer updates its card's image on the next live update.

### Feature checklist

#### Settings entry

None: covers always show. The `Show card covers` switch is split to DEV-0187.

#### Keyboard shortcut

N/A: showing an image is not an action.

#### Context menu entry

N/A: no action to add. Opening the image itself stays in the drawer.

#### Keyboard navigation

N/A: the image is not focusable and adds no Tab stop. The card is reached and opened as today.

#### Accessibility

`alt=""` and no role, so screen readers read the card as before. The image frame has no text over it, so contrast is unchanged in both themes. `loading="lazy"`, and no animation, so reduced motion needs nothing.

#### Components and styling

An `img` with the class `kanban-card-cover` in `KanbanCard.vue`, resolved by the new `useTicketCover` composable through `useMarkdownLinks`, which the drawer's Markdown now shares. It reaches the card's top, left and right edges past its padding, keeps its shape up to 160 px high and is cropped past it, and its top corners follow the card's. The user reviewed the built card on 2026-11-25.

#### Responsive layout

At 1440 px the cover spans the card's width up to 160 px high. At 390 px the same, with the card at the phone column width. No sideways scroll at either.

#### Read-only board

The same as a writable board: viewing the image needs no write access, and `/files` already serves it to a read-only board.

#### Empty, loading and error states

No image: the card as today. Loading: no placeholder; the lazy image takes its own height when it loads. Error: the image is removed. No toast for any of them.

#### Live updates

A body edited from the CLI, an agent or another browser recomputes `cover` on the server, and the card swaps or drops its image on the next live update.

#### CLI, MCP and API parity

`cover` is a field of the ticket in `/api/v1`, in the MCP tickets and ticket resources, and in `diskette list --json` and `diskette show --json`. No new command. The `cover` line in the plain `diskette show` is split to DEV-0187.

#### Documentation

The README line about covers is split to DEV-0187. No wiki page covers writing tickets yet.

### Out of Scope

- Choosing a cover other than the first image, for example through a front matter field.
- Uploading or attaching images from the board.
- Thumbnails or resized copies on the server.

### Additional Information

- Design: mockup needed before building; Gesso has no card image yet.
- Related: DEV-0004 (the board port that dropped `featured_image`). agent-kit's rule is `featured_image` in `tools/docs/server.py`, with its tests in `tools/docs/test_server.py`.
- Open questions: none. agent-kit only took images under an `artifacts/` folder; the built card takes any image in the body, a relative one or an `http:` or `https:` one.
- Decided on 2026-11-25: built with the first body image as the cover, external `http:` and `https:` images included, and the field named `cover`; the user reviewed the commit and asked for the ticket to close. The Settings switch, the plain `diskette show` line and the README line are split to DEV-0187.
