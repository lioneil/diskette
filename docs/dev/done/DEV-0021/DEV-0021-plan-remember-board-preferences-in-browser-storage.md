# Remember board preferences in browser storage: Implementation Plan

**Code:** DEV-0021 · **Date:** 2026-10-31 · **Ticket:** [DEV-0021-ticket-remember-board-preferences-in-browser-storage.md](DEV-0021-ticket-remember-board-preferences-in-browser-storage.md) · **Spec:** [DEV-0021-spec-remember-board-preferences-in-browser-storage.md](DEV-0021-spec-remember-board-preferences-in-browser-storage.md)

**Goal:** Collapsed lanes (per project) and the desktop sidebar state survive a reload, every storage key is listed in `web/src/preferences.js` under the `diskette.` prefix, and the theme key moves from `dk-theme` to `diskette.theme` without losing a saved choice.

**Design:** Approved by the user on 2026-10-31: the key list as a plain module, each composable keeping its own guarded read and write; lanes keyed by `meta.dir`; the theme migrated in place. No visible change, so no mockup.

**Architecture:** No server change. `preferences.js` exports the keys. `useBoardView` restores the collapsed set when `meta.dir` and the columns are known and writes this folder's entry on each change. `useSidebar` reads and writes `diskette.sidebar` on desktop only. `useTheme` and the `index.html` script read `diskette.theme`, falling back to `dk-theme` once and moving it. `useRecent` and `ItemDetail.vue` take their keys from the module.

## Tasks

### Task 1: The key list and the theme migration

- [x] `web/src/preferences.js`: a frozen object naming `theme`, `boardView`, `lanes`, `sidebar`, `recent` and `drawerWidth`, each with a one-line comment, and a note that the `index.html` script spells the theme keys itself.
- [x] `useBoardView`, `useRecent` and `ItemDetail.vue` import their keys from it; no key literal left in `web/src` outside the module.
- [x] `useTheme.js` and the `index.html` script read `diskette.theme`; when it is absent and `dk-theme` holds `light` or `dark`, they use that value, write it under `diskette.theme` and remove `dk-theme`. Vitest (happy-dom) for the migration in `useTheme`.

### Task 2: Collapsed lanes per project

- [x] `useBoardView.js`: restore the collapsed set from `diskette.board.lanes[meta.dir]` once the folder and columns are known, keeping only names of existing columns; write this folder's entry on every change, leaving other folders' entries; guard reads and writes as the filters do.
- [x] Vitest (happy-dom): restore per folder, a stale name dropped, a new column expanded, another folder's entry untouched, malformed JSON and a throwing storage leaving every lane expanded.

### Task 3: Desktop sidebar state

- [x] `useSidebar.js`: on desktop `shown` starts from `diskette.sidebar` (default shown); a change while on desktop writes it; on a phone it starts closed and toggles never write; growing from phone to desktop width takes the saved value.
- [x] Vitest (happy-dom): desktop restore, phone start, no write from a phone toggle, malformed value falls back to shown.

## Verification

- [x] `npm --prefix web run lint` exits 0.
- [x] `npm --prefix web test` passes, including the new tests.
- [x] `npm --prefix web run build` exits 0 within the budget.
- [x] `grep -rn "'diskette\.\|'dk-theme" web/src web/index.html` finds key literals only in `preferences.js` and the `index.html` script.
- [x] The Manual walkthrough below, done by the user on 2026-10-31.

## Manual

Run `make build` from the repo root, then `./diskette serve` in the foreground and open http://localhost:7700. Stop it with Ctrl+C when done.

1. Collapse two lanes and reload. The same two lanes are collapsed, and each one's toggle reads `Expand <lane>`.
2. At 1440 px, hide the sidebar and reload. It stays hidden. Show it again and reload: it is shown.
3. Hide the sidebar at 1440 px, then narrow the window to 390 px and reload. The sidebar sheet is closed. Open and close it, widen to 1440 px: the sidebar is hidden, as saved on desktop.
4. In DevTools, set `diskette.board.lanes` to `{"<this project's folder>":["no-such-lane"]}` and reload. Every lane is expanded and the console has no error.
5. Set `diskette.board.lanes` and `diskette.sidebar` to `not json` and reload. Every lane is expanded, the sidebar is shown, no console error.
6. Remove `diskette.theme`, set `dk-theme` to `dark` and reload. The page paints dark from the first frame, `diskette.theme` holds `dark` and `dk-theme` is gone.
