# Read the wiki on the board

The board gets a Wiki page that shows the Markdown files under `docs/wiki/` as readable pages, with a home page, a tree of every page, an optional sidebar and footer, working links and live updates. Every page has its own address. The user approved the design and the mockup on 2026-12-24.

## Decisions

- **The home page falls back to the wiki's own README.** `/wiki` shows `home.md`, then `docs/wiki/README.md`. The project's root `README.md` was rejected: `/files/` serves only the folders in `LinkRoots` (`internal/config/config.go`), so that file and its images would need new server access.
- **Tickets open over the wiki page.** The address gains `?ticket=CODE`, because the wiki's path already names the page. Sending the reader to `/board/CODE` was rejected: closing the drawer would leave them on the board.
- **The page tree is in a rail inside the wiki page.** The app sidebar was rejected because it mixes navigation with content and can be hidden, and a header menu because it keeps the tree one click away and has no place for `sidebar.md`.
- **A folder's `README.md` is the folder's page.** `/wiki/coding` shows `coding/README.md`. When `coding.md` also exists, `/wiki/coding` shows `coding.md`, and the README keeps the address `/wiki/coding/README`.
- **The tree is a new component.** No existing component draws a nested list that expands and collapses.
- **The server compares modification times and sizes.** Reading every page once a second was rejected, since the refresh runs for as long as a browser is open.
- **There is no Create home page button.** DEV-0194 adds it with the editor it opens.

## User Stories

**US-1. As a board user**, _I want to open the wiki from the sidebar, with G then W or from the command palette_, **so that** _I can reach the notes from any page_. Where: this ticket.

**US-2. As a reader**, _I want `/wiki` to open a home page_, **so that** _I have a starting point_. Where: this ticket.

**US-3. As a reader**, _I want a tree of every page_, **so that** _I can find a page without knowing its path_. Where: this ticket.

**US-4. As a reader**, _I want a page with its title, last change, outline and footer, shown within 200 ms on a local board_, **so that** _I can read it comfortably_. Where: this ticket.

**US-5. As a reader**, _I want links to pages, headings, images and tickets to work_, **so that** _I can follow a reference and return to my place_. Where: this ticket.

**US-6. As a teammate**, _I want to copy a page's link or file path_, **so that** _I can share it or open it in an editor_. Where: this ticket.

**US-7. As a reader**, _I want changes on disk to appear within 2 seconds_, **so that** _I never read an old version_. Where: this ticket.

**US-8. As a keyboard or phone user**, _I want the same pages and tree_, **so that** _I can read without a mouse or a wide screen_. Where: this ticket.

**US-9. As a writer**, _I want to create, edit and delete pages_, **so that** _the wiki stays current_. Where: sibling: Create, edit and delete wiki pages (DEV-0194).

## Acceptance Criteria

### Opening the wiki

- AC-1: When the user presses G then W, picks Wiki in the sidebar or runs "Go to the wiki" in the command palette, the board shall open `/wiki`. (US-1)
- AC-2: The Keyboard shortcuts modal shall list G then W in its Go to group. (US-1)
- AC-3: When `/wiki` opens, the board shall show `home.md`, or `docs/wiki/README.md` when there is no `home.md`. (US-2)
- AC-4: If the wiki has pages but neither `home.md` nor `docs/wiki/README.md`, then `/wiki` shall show "No home page yet" beside the tree. (US-2)
- AC-5: If the wiki has no pages, then `/wiki` shall show "No wiki pages yet". (US-2)
- AC-6: When `/wiki/<path>` opens, the board shall show the page at that path, or `<path>/README.md` when there is no such page. (US-3, US-6)
- AC-7: If neither exists, then the board shall show "Page not found" with a link to the wiki home. (US-3)

### The rail

- AC-8: The tree shall list every page except the top-level `sidebar` and `footer`, with folders first and then pages by title at each level. (US-3)
- AC-9: The tree shall show a folder's `README.md` as the folder's own row, labelled with that page's title, whose name opens the page and whose chevron expands the folder. A folder with no README shall show its folder name, and clicking the name shall expand it. (US-3)
- AC-10: When a page opens, the tree shall expand the folders above it and mark its row with `aria-current="page"`. (US-3)
- AC-11: The tree shall show a folder expanded until the user collapses it, and when the user collapses a folder, the board shall keep it collapsed after a reload, for that project only. (US-3)
- AC-12: Where `sidebar.md` exists, the rail shall show it above the tree. (US-3)
- AC-13: When the user right-clicks a page's row, or presses Menu or Shift+F10 on it, the tree shall open a menu with Copy link and Copy file path. (US-6)

### The page

- AC-14: The page shall show its last-modified time as a relative time. (US-4)
- AC-15: If a page has no level-one heading, then the board shall show its title above the text. (US-4)
- AC-16: While a page has three or more headings of levels one to three, the board shall show an outline of that page alone. (US-4)
- AC-17: Where `footer.md` exists, the board shall show it under every page. (US-4)
- AC-18: If loading a page or the page list fails, then the board shall show an error with Retry. (US-4)

### Links

- AC-19: When the user follows a relative link to a page or a folder's README, from a wiki page or a ticket document, the board shall open that page in the wiki. (US-5)
- AC-20: When a followed link names a heading, the board shall scroll to that heading. (US-5)
- AC-21: If a link on a wiki page names a Markdown file under `docs/wiki/` that does not exist, then the board shall show it as plain text with the tooltip "Page not found". (US-5)
- AC-22: The board shall load an image under `docs/wiki/` from `/files/`. (US-5)
- AC-23: When the user follows a link from a wiki page to a ticket's file, the board shall open the ticket's drawer over the page. (US-5)
- AC-24: When the drawer closes, the board shall show the same page at the same scroll position. (US-5)
- AC-25: While the drawer over a wiki page holds an unsaved edit, when an action would replace or close the ticket, the board shall ask before discarding the edit. (US-5)
- AC-36: When the user goes back to an earlier wiki page with the browser's Back button, the board shall show it at the scroll position it had. (US-5)

### Live updates

- AC-26: When a page is added, edited or deleted on disk, the tree shall show the change within 2 seconds without a reload. (US-7)
- AC-27: When the open page, `sidebar.md` or `footer.md` is edited on disk, the board shall show the new text within 2 seconds and keep the scroll position. (US-7)
- AC-28: When the open page is deleted on disk, the board shall show "This page was deleted" with a link to the wiki home. (US-7)
- AC-29: When only wiki pages change, the board shall not load the tickets again. (US-7)

### Keyboard, phone and accessibility

- AC-30: The tree shall be one Tab stop in which Up, Down, Home and End move between rows, Right and Left expand and collapse a folder, and Enter opens the row's page. (US-8)
- AC-31: When the user presses Escape in the tree, the board shall move the focus to the page's heading. (US-8)
- AC-32: When a page opens by an action in the wiki, the board shall move the focus to the page's heading and announce its title. Where a message is shown in place of a page, the message's title shall take the focus and be announced. (US-8)
- AC-33: The tree shall use the roles `tree` and `treeitem`, with `aria-expanded` on folders and `aria-level` on every row. (US-8)
- AC-34: While the window is 760 px wide or narrower, the board shall show the rail as a sheet opened by a Pages button in the page header, and hide the outline. (US-8)
- AC-35: The wiki shall not scroll the browser page sideways at 390 px. (US-8)

## Design

### Server: page events

`refresh` in `internal/httpserver/events.go` compares the wiki's pages with the last refresh, as `announceSprints` does for sprint files. A new method in `internal/domain/wiki.go` returns each page's path with its modification time and size, through the same `pagePaths` and `wikiFile` rules that decide what a page is, and without reading any file. Only an added or updated page is read, for its hash.

`api.Event` gains `page`, the page's path. A page event has an empty `code`, and a ticket or sprint event leaves `page` out. The first refresh only records the pages. An error while listing the wiki leaves the last record as it was, so it never announces every page as removed.

### Web: route, store and live updates

`/wiki/:path(.*)*` is a lazy route in `web/src/router.js`. `web/src/api/wiki.js` fetches the list and one page. A `useWiki` composable holds the list, the open page, `sidebar` and `footer` at module level. It resolves an address to a page by the rules of AC-3 and AC-6, using the list.

`useLiveUpdates` passes a page event to the wiki and reloads neither the board nor the sprints for it. A gap in the stream, such as a reconnect, reloads the list and the open page. A refetch replaces the text in place.

### Web: the open ticket

`useTicketRoute` stays the one place that reads the open ticket. On `/wiki` it reads the `ticket` query value, and `open` and `close` set and remove it while keeping the path and the heading. On the other pages it works as before. `useEditGuard` compares the ticket in both forms. The unsaved-edit check is the part of this work where a mistake loses the user's text, so `web/tests/useTicketRoute.test.js` is extended for the query form.

### Web: links

`resolveLink` in `web/src/composables/useMarkdownLinks.js` recognises a Markdown file under `docs/wiki/` and returns its wiki route. A link to a ticket's file from a wiki page returns the open page with `?ticket=CODE`, and with `doc` when it names one of the ticket's documents. A wiki page passes the list of known pages, so a missing one becomes plain text. A ticket document has no such list and always links, and a missing page then shows "Page not found".

### Web: components

`components/wiki/` holds `WikiMainWindow` (the header, the rail, the page and the states), `WikiRail` (`sidebar.md` and the tree), `WikiPageTree` and `WikiPage` (the text, the last change, the footer and the outline). They reuse `Markdown` at its reading size, `OutlineRail`, `Sheet`, `EmptyState`, `SkeletonLines`, `RelativeTime` and `DropMenu` with `useContextMenu`. The outline names its group "Page", where `useOutline` says "Ticket" today. Collapsed folders are stored through `useFolderStorage` under a new `PREFERENCES` key.

The approved mockup sets the layout, sizes and copy of these components.

### Documentation

The README describes the wiki among its features, and its Planned section keeps only the parts that have not shipped.

## Verification Plan

### VP-1: Open and find pages (covers AC-1 to AC-13)

- **Preconditions:** a scratch board with nested folders, folder READMEs, a page with the same name as a folder, and `home`, `sidebar` and `footer` pages that can be removed.
- **Expectations:** each entry point opens the wiki, each address shows the page the rules name, and the tree matches the files.
- **Verified when:** each criterion is seen in a real browser, with and without `home.md`, `README.md`, `sidebar.md` and any page at all.

### VP-2: Read a page (covers AC-14 to AC-18)

- **Preconditions:** the same board, with a page without a level-one heading, a page with many headings and a wide table.
- **Expectations:** the page shows its title, last change, outline and footer, and a stopped or failing server leads to the error with Retry.
- **Verified when:** each is seen in a real browser in light and dark, and a page on a local board appears within 200 ms of the click.

### VP-3: Follow links (covers AC-19 to AC-25, AC-36)

- **Preconditions:** a page that links to another page, a folder README, a heading, a missing page, an image, a ticket and a ticket's spec, and a ticket whose description links to a page.
- **Expectations:** each link goes where its criterion says, and closing the drawer returns to the same place.
- **Verified when:** each link is followed in a real browser, the unsaved-edit question is seen for closing the drawer and for the browser's Back button, and the extended `useTicketRoute` tests pass.

### VP-4: Live changes (covers AC-26 to AC-29)

- **Preconditions:** a page open in the browser and a terminal in the project.
- **Expectations:** adding, editing and deleting files changes the tree and the open page in place.
- **Verified when:** each change appears within 2 seconds, and the network log shows no ticket request after a wiki-only change.

### VP-5: Keyboard, phone and accessibility (covers AC-30 to AC-35)

- **Preconditions:** the board of VP-1 at 1440 px and at 390 px.
- **Expectations:** every page can be reached and read without a mouse and on a phone's width.
- **Verified when:** the keys are pressed in a real browser with the focus read after each, the roles are read from the accessibility tree, and the page's scroll width at 390 px equals its client width.

## Amendments

- 2026-12-24, planning: AC-36 added. US-5 promises a return to the reader's place, and the page scrolls in its own element, which the browser does not restore.
- 2026-12-24, implementation: AC-9 changed to name each folder row's label, as the approved mockup settled it: the README's title, or the folder name when there is no README.
- 2026-12-24, implementation: AC-11 changed to state that a folder starts expanded, since only collapsed folders are stored.
- 2026-12-24, review: AC-32 changed to include the messages, such as "Page not found", which left the focus on the document body.
