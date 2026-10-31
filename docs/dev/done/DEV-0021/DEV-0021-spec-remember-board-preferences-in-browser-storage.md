# Remember board preferences in browser storage

**Code:** DEV-0021 · **Date:** 2026-10-31 · **Ticket:** [DEV-0021-ticket-remember-board-preferences-in-browser-storage.md](DEV-0021-ticket-remember-board-preferences-in-browser-storage.md)

## Summary

The web board keeps its collapsed lanes and the desktop sidebar's shown or hidden state in `localStorage`, so a reload or a new tab opens the board the way the user left it. One module lists every key the board saves, and every key uses the `diskette.` prefix, which renames the theme key from `dk-theme` to `diskette.theme` with a one-time migration.

## Decisions

The user approved these on 2026-10-31.

- Collapsed lanes are saved per project, keyed by the project folder that `/api/v1/meta` returns as `dir`. Every project serves on port 7700 by default, so projects share one storage origin, and their lane names differ.
- The key list is a plain module, `web/src/preferences.js`, exporting the key names with a comment for each. Each composable imports its key from it and keeps its own guarded read and write, the pattern `useBoardView` and `useRecent` already follow. No shared read or write helper.
- The theme key becomes `diskette.theme`. When only `dk-theme` is present, both the script in `index.html` and `useTheme` use its value, write it under `diskette.theme` and remove `dk-theme`.
- Filters and sort stay saved once per browser under `diskette.board.view`, unchanged.

## Design

### The key list

`web/src/preferences.js` exports one frozen object:

| Name | Key | Holds |
|---|---|---|
| `theme` | `diskette.theme` | `light` or `dark`; absent means system |
| `oldTheme` | `dk-theme` | the theme an earlier version saved; read once, moved to `theme` and removed |
| `boardView` | `diskette.board.view` | the board's filters and sort |
| `lanes` | `diskette.board.lanes` | a map from project folder to the names of its collapsed lanes |
| `sidebar` | `diskette.sidebar` | whether the sidebar is shown on desktop |
| `recent` | `diskette.recent` | the codes of the tickets opened most recently |
| `drawerWidth` | `diskette.drawer.width` | the ticket drawer's width in pixels |

`index.html` reads the theme before the first paint and cannot import the module, so it spells `diskette.theme` and `dk-theme` itself, and the module's comment says so. `useBoardView`, `useRecent`, `useTheme`, `useSidebar` and `ItemDetail.vue` take their key from the module.

### Collapsed lanes

`useBoardView` restores the collapsed set once the project folder and the columns are known (both arrive with the meta and board load), taking the saved names for that folder and keeping only the names of columns the project has. A column that is not in the saved list starts expanded. Every change to the set writes this folder's entry, holding only names of existing columns, and leaves other folders' entries as they were. Collapse, expand and isolate keep their current behaviour.

### Sidebar

`useSidebar` saves `shown` to `diskette.sidebar` when it changes on desktop. A toggle on a phone never writes. At load on desktop, and when the window grows from phone width to desktop width, the sidebar takes the saved value, defaulting to shown. On a phone it starts closed, whatever was saved.

### Errors

Storage that throws, holds JSON that does not parse, or holds a value of the wrong shape leaves the defaults: every lane expanded, the sidebar shown on desktop, the system theme. A write that throws is ignored and the preference lasts until the page closes.

## Acceptance Criteria

1. Two collapsed lanes are still collapsed after a reload.
2. A sidebar hidden on desktop stays hidden after a reload; on a phone the sidebar starts closed whatever was saved.
3. A saved lane that no longer exists is ignored, and a newly added column starts expanded.
4. Blocked storage or unreadable data falls back to the defaults without an error.
5. Every preference key uses the `diskette.` prefix, and `web/src/preferences.js` lists what is saved.

## Verification Plan

### VP-1: Lanes survive a reload, per project (AC1, AC3)

- **Preconditions:** the board served from a project with at least three visible columns; Vitest with happy-dom.
- **Expectations:** collapsing two lanes and reloading shows the same two collapsed. Saved data for another folder is untouched by a change here and does not affect this project. A saved name that is not a column is dropped, and a column missing from the saved list is expanded.
- **Verified when:** unit tests cover restore per folder, stale names and other folders' entries, and the browser check shows two lanes still collapsed after a reload.

### VP-2: Sidebar state survives a reload on desktop only (AC2)

- **Preconditions:** the board at 1440 px and at 390 px.
- **Expectations:** hiding the sidebar at 1440 px and reloading keeps it hidden. At 390 px the sheet starts closed after a reload whatever was saved, and opening it there writes nothing.
- **Verified when:** unit tests cover desktop restore, the phone start and that phone toggles do not write, and the browser check at both widths agrees.

### VP-3: Bad storage falls back to the defaults (AC4)

- **Preconditions:** `localStorage` that throws, and keys holding malformed JSON or wrong shapes.
- **Expectations:** the board loads with every lane expanded, the sidebar shown on desktop and the system theme, and no error in the console.
- **Verified when:** unit tests cover a throwing storage and malformed values for lanes and sidebar.

### VP-4: One list of `diskette.` keys, and the theme migrates (AC5)

- **Preconditions:** a browser holding `dk-theme` set to `dark` and no `diskette.theme`.
- **Expectations:** the first load paints dark, `diskette.theme` holds `dark`, and `dk-theme` is gone. A search of `web/src` and `web/index.html` finds no storage key outside `preferences.js` other than the two the `index.html` script spells.
- **Verified when:** a unit test covers the `useTheme` migration, the grep finds no other key literal, and the browser check shows the dark theme kept.
