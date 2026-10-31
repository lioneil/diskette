# Adopt Gesso's pressed state and contextual button variants: Implementation Plan

**Code:** DEV-0043 · **Date:** 2026-10-31 · **Ticket:** [DEV-0043-ticket-adopt-gesso-s-pressed-state-and-contextual-button-variants.md](DEV-0043-ticket-adopt-gesso-s-pressed-state-and-contextual-button-variants.md)

**Goal:** The board's two Gesso style files match Gesso v13, without its project card and chat card, so buttons get the pressed state and the contextual variants, and `--text-dim` takes v12's higher contrast values.

**Design:** Approved by the user on 2026-10-31: all of v13 except the project and chat cards, which the board does not use. No board button changes variant.

## Tasks

### Task 1: Copy the v13 blocks

- [x] `web/src/styles/imago-tokens.css`: Gesso v13's `imago-tokens` block, header `Copied verbatim from Gesso v13.`
- [x] `web/src/styles/imago-components.css`: Gesso v13's `imago-components` block without the project card and chat card sections, with a header that says so.
- [x] `Button.vue` documents itself and each prop in JSDoc, listing the contextual variants.

## Verification

- [x] `npm --prefix web run lint` exits 0.
- [x] `npm --prefix web test` passes (90 tests).
- [x] `npm --prefix web run build` exits 0 within the budget.
- [x] A diff against Gesso v13's blocks shows only the header and the two card sections.
- [x] The Manual walkthrough below, done by the user on 2026-10-31.

## Manual

Run `make build` from the repo root, then `./diskette serve` in the foreground and open http://localhost:7700. Stop it with Ctrl+C when done. Do each step in the light theme, then again in the dark theme (Settings, Theme).

1. Press and hold a filter button in the board toolbar. While held it shows an inner shadow and a grey tint, and both go on release.
2. Click `New ticket` at the foot of a lane, then press and hold the modal's `Create` button without releasing over it (drag off before letting go). The solid button darkens with the inner shadow while held.
3. In Settings, press and hold the theme option that is already selected. It shows a deeper inner shadow with no extra tint, and its label stays readable.
4. Open a ticket, click `Add document`, and press and hold the dialog's outline `Add` button, dragging off before release. Its border and fill turn to the accent while held.
5. Look at the dim text on a card (points, counts) and in the ticket drawer's field labels. It reads a little stronger than before in both themes, and nothing else on the page changed.
6. At 390 px, tap a toolbar button. It shows the pressed state while the finger is down.
