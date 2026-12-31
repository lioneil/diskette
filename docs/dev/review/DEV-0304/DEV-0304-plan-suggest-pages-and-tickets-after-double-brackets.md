# Suggest pages and tickets after double brackets

**Goal:** typing `[[` in a Markdown editor of the board opens a list of wiki pages and tickets, and a pick writes a link that opens the item.

**Architecture:** what the `@` list does for any list (finding what is typed, the place, the keys, the insertion, the ARIA names) moves from `useMarkdownEditorMentions` into `useMarkdownEditorSuggest`, and each list becomes a thin caller. `useWikiLinkSuggestions` holds the pure rules: what opens the list, which items match and in what order, and the text of a pick. `useMarkdownEditorWikiLinks` joins the two, and `MarkdownEditorWikiLinks` draws the list.

**Tech stack:** Vue 3, TipTap 3.35.3 with `@tiptap/pm`. No new dependency.

## Global constraints

- The approved look is the mockup at `/Users/lioneil/Code/lioneil/diskette/docs/dev/in-progress/DEV-0304/progress/mockup/index.html`, with choice (a) in each of the four.
- The strings are exactly: "Pages", "Tickets", "Pages and tickets" (the list's name), "3 pages and 1 ticket" (announced, with "1 page" and "2 tickets" alone when only one kind matches), "Link to a page or a ticket" (the shortcut row).
- No ticket codes or process words in source, tests or source commits. Commit subjects are imperative Conventional Commits with no body, no trailer and no attribution.
- No em or en dashes, in code comments too. US spelling.
- `tdd: off`. One new test file, `web/tests/useWikiLinkSuggestions.test.js`.
- The initial JavaScript stays under its 155 KB budget (146 KB before this work), which `npm run build` prints.
- The `@` list looks and behaves as before.

## Code grounding

- Create: `web/src/composables/useMarkdownEditorSuggest.js`: what any list that opens on typing does in the Markdown editor, on both tabs.
  - Reuse: the body of `useMarkdownEditorMentions.js` (`typed`, `look`, `pick`, `onKeydown`, the watchers and the listeners), moved here. `useListNavigation` for the highlight and `useAnnounce` for the count, as there.
  - Composable state: per editor, inside the function; document listeners released with `onScopeDispose`, as `useMarkdownEditorMentions.js` does.
  - Tests: none; checked in Chrome.
- Rename: `web/src/composables/useMarkdownEditorMentionPlace.js` to `useMarkdownEditorSuggestPlace.js`: the list's greatest height becomes an argument, in place of the constant `HEIGHT`.
  - Shared defaults: its one caller, `useMarkdownEditorMentions.js`, passes 232 through `useMarkdownEditorSuggest`.
- Modify: `web/src/composables/useMarkdownEditorMentions.js`: keeps the team, the handles, the rule `typedAfterAt`, the text `@handle ` and the repaint of the colors when the team changes; the rest comes from `useMarkdownEditorSuggest`. What it returns keeps its names, so `MarkdownEditorMentions.vue` does not change.
- Modify: `web/src/composables/useEditorKit.js`, `mentionsExtension`: `insertMention` and `endMentionStep` become `insertSuggestion(range, text, href)` and `endSuggestionStep()`; with an address the text goes in with a `link` mark, and what is typed next does not take the mark. `insertContent` with a link mark in `useMarkdownEditorLink.js` (`apply`) is the closest existing one, and it has no undo step of its own.
- Create: `web/src/composables/useTicketTitles.js`: every ticket's title by its code, shared by all callers, loaded on request and again on live updates.
  - Reuse: moved out of `useWikiLinkRender.js` (`tickets`, `loadTickets`, `wire`, `wantTickets`), which calls it from now on. `useBoard` does not fit: it leaves out the hidden columns.
  - Composable state: module level, the watchers in one detached `effectScope`, as in `useWikiPages.js`.
- Create: `web/src/composables/useWikiLinkSuggestions.js`: the pure rules of the list.
  - Reuse: `useWikiLinkResolver` (`resolve`) says what a name opens, and `useWikiLinkSyntax` (`parse`) reads a name back. `useWikiPageName` (`folderOf`) gives a folder.
  - Tests: core, new `web/tests/useWikiLinkSuggestions.test.js`, because a wrong pick is a link that opens the wrong page.
- Create: `web/src/composables/useMarkdownEditorWikiLinks.js`: per editor, mirrors `useMarkdownEditorMentions.js`: made with arguments by `useMarkdownEditor`, and read by its part with none.
- Create: `web/src/components/document/MarkdownEditorWikiLinks.vue`: the list.
  - Tier and composition: molecule of `Sheet`, `Block` (`role="group"`) and `MarkdownEditorWikiLink` in a `Teleport`, as `MarkdownEditorMentions.vue`.
  - Classes: `markdown-editor-wiki-links`; it does not exist in `web/src`.
- Create: `web/src/components/document/MarkdownEditorWikiLinksGroup.vue`: a heading over the rows of one kind.
  - Props: `title`, own to the group. The rows go in the default slot.
  - Tier and composition: molecule of two `Block`s, the outer one with `role="group"` and `aria-labelledby` from `useId`.
  - Classes: `markdown-editor-wiki-links-group-heading`; it does not exist in `web/src`.
- Create: `web/src/components/document/MarkdownEditorWikiLink.vue`: one row.
  - Props: `item`, `word` and `selected`, own to the row, as `MarkdownEditorMention.vue` has.
  - Tier and composition: `Button` (`unstyled`, `role="option"`), `Flex` with its `gap` given, `HighlightedText`, `IconFileText`, `IconTicket`.
  - Classes: `markdown-editor-wiki-link` and `markdown-editor-wiki-link-*`; none exists in `web/src`.
  - Events and docs: `pick` and `select`, a call-signature `@type`, as `MarkdownEditorMention.vue`.
- Create: `web/src/components/icons/IconTicket.vue`: Lucide "ticket", in the format of `IconFileText.vue`. No icon there shows a ticket.
- Modify: `web/src/composables/useTextMatches.js`, `parts`: an optional third argument turns a text into the form it is compared in, lower case by default. Its other callers, `useShortcutsList.js`, `useTicketSearch.js` and `MarkdownEditorMention.vue`, pass two and keep what they have.
- Modify: `web/src/composables/useMarkdownEditor.js` (makes the list, offers it the keys after `@`, closes it on Ctrl+Enter, provides it), `web/src/composables/useMarkdownEditorParts.js` (`wikiLinks` in the typedef), `web/src/components/document/MarkdownEditor.vue` (draws it, the `path` prop).
  - Props: `path`, the project-relative path of the file the text is in. No factory declares it; `Markdown.vue` has the same prop with the same meaning.
- Modify: the callers of `MarkdownEditor`: `web/src/components/wiki/WikiPageEditor.vue` passes the path it gives `ConflictNotice` too, and `web/src/components/ticket/BodyEditor.vue` and `CommentEditor.vue` pass `images.path()`.
- Modify: `web/src/composables/useTicketImages.js`: returns the `path` function it has, so a new comment's path is worked out in one place.
- Modify: `web/src/composables/useShortcutTable.js`: one row in `writing`.
- Modify: `docs/wiki/guide/linking.md`: a section on the list.
- Storage: none. Layers: only the web board changes. `useWikiPages` and `listTickets` already read what the list needs from `/api/v1/wiki/pages` and `/api/v1/tickets`.

## Confidence

- High: the matching, the text of a pick and the way each form saves; the saving was run against the pinned TipTap on 2026-12-31 (the spec's "Proven before the build").
- Untested: that text typed after a picked Markdown link stays out of the link on the Visual tab. TipTap's link mark is inclusive, so the command removes the stored mark; Task 3 proves it in Chrome.
- Rejected: TipTap's suggestion add-on, since it does not reach the Markdown tab; a second copy of the `@` composable, since a fix would have to be made twice.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-5, AC-11, AC-26, AC-27, AC-34 | VP-1, VP-4, VP-5 | Tasks 1 to 3, `web/tests/useWikiLinkSuggestions.test.js` |
| US-2 | AC-6 to AC-10 | VP-1 | Task 2, `web/tests/useWikiLinkSuggestions.test.js` |
| US-3 | AC-12 to AC-14, AC-20, AC-21, AC-35 | VP-2, VP-4 | Tasks 1 and 3 |
| US-4 | AC-15 to AC-19 | VP-2 | Task 2, `web/tests/useWikiLinkSuggestions.test.js` |
| US-5 | AC-22 to AC-25, AC-36 | VP-3 | Tasks 1 and 3 |
| US-6 | AC-29, AC-30 | VP-5 | Task 3 |
| US-7 | AC-31 | VP-5 | Task 3 |
| US-8 | AC-28 | VP-4 | Tasks 2 and 3 |
| US-9 | AC-32, AC-33 | VP-5 | Task 3 |

## Phase 1: the list after double brackets

One slice: the shared part has no use to anyone until the second list is there.

### Task 1: share what the `@` list does

**Kind:** core (it moves the code that edits the writer's text)
**Breaking cases:** a pick after an image and a line break in the same paragraph replaces the right letters (targets offsets that skip atoms); Escape, then text typed before the `@`, keeps the list closed for that `@` (targets a dismissed place that does not move along)

**Files:**

- Create: `web/src/composables/useMarkdownEditorSuggest.js`
- Rename: `web/src/composables/useMarkdownEditorMentionPlace.js` to `web/src/composables/useMarkdownEditorSuggestPlace.js`
- Modify: `web/src/composables/useMarkdownEditorMentions.js`, `web/src/composables/useEditorKit.js`

**Interfaces:**

- Produces:

  ```
  useMarkdownEditorSuggest(
    { editor, area, tab, isReadonly },
    {
      height: number,
      mark: string,
      read: (before: string) => { word: string, lead: number } | null,
      isClosedIn?: (marks: readonly Mark[]) => boolean,
      find: (word: string) => Item[],
      write: (item: Item, place: { isSource: boolean, before: string, after: string }) => { text: string, href?: string },
      closing?: string,
      say: (items: Item[]) => string,
    },
  ) -> { id, isOpen, isTyping, items, word, selected, position, select, pick, close, onKeydown }

  useMarkdownEditorSuggestPlace(id, height, editor, area, tab, match, close) -> { position, place, release }

  editor.commands.insertSuggestion(range: { from: number, to: number }, text: string, href?: string)
  editor.commands.endSuggestionStep()
  ```

  An `Item` has a `code` that tells it from the others, which `useListNavigation` needs. `read` gives the letters typed and the length of what opened the list before them (1 for `@`, 2 for `[[`). `mark` is the character that, typed again, ends what Escape closed. `find` gets the letters in lower case. `before` and `after` are the text of the block, or of the source, on each side of what a pick replaces. When the text right behind the cursor is `closing`, a pick replaces it too. `say` gives what is announced when it changes, and an empty text announces nothing. `isTyping` is true while the cursor is behind what opens the list, also with no item.

- [x] **Step 1: Move the code.** The new composable takes everything in `useMarkdownEditorMentions` that does not name the team. Its comments move with it, reworded where they say "mention" or "`@`".
- [x] **Step 2: Rename the commands** in `useEditorKit.js`, and add the address to `insertSuggestion`: the text takes the marks at the start of the range without a `link`, plus a `link` with that `href`, and the stored marks are left without a `link`. `MentionStorage.typedText` and `paintMentions` stay.
- [x] **Step 3: Make `useMarkdownEditorMentions` a caller,** with height 232, mark `@`, `typedAfterAt`, the text `@handle ` and "1 team member" or "3 team members". It returns the names it returned before.
- [x] **Step 4: Check** with `npm run lint:js`, `npm run lint:types` and `npx vitest run tests/useMentions.test.js tests/useEditorKit.test.js` in `web/`, then try `@` in Chrome on both tabs: open, narrow, arrows, Enter, Tab, a press, Escape, Undo, and both breaking cases. Covered by: User Testing Guide step 20.
- [x] **Step 5: Commit:** `refactor: share the typing list of the Markdown editor`.

### Task 2: the rules and the titles

**Kind:** core (a wrong rule writes a link to the wrong page)
**Breaking cases:** a page named `ABC-0002` beside a ticket of that code gets a Markdown link (targets a name check that knows only pages); the title `Notes [draft]` gives `[[draft]]` (targets a label that breaks the link)

**Files:**

- Create: `web/src/composables/useWikiLinkSuggestions.js`, `web/src/composables/useTicketTitles.js`, `web/tests/useWikiLinkSuggestions.test.js`
- Modify: `web/src/composables/useWikiLinkRender.js`, `web/src/composables/useTextMatches.js`

**Interfaces:**

- Consumes:

  ```
  useWikiLinkResolver().resolve(name, from, pages: string[], keys: string[], isTicket: (code) => boolean) -> { kind, page, ticket }
  useWikiLinkSyntax().parse(inner) -> { name, heading, anchor, label }
  useWikiPageName().folderOf(path) -> string
  ```

- Produces:

  ```
  useWikiLinkSuggestions() -> {
    typedAfterBrackets(before: string): string | null,
    keyOf(text: string): string,
    find(word: string, pages: WikiPage[], tickets: Map<string, string>, path: string): Item[],
    write(item: Item, pages: WikiPage[], tickets: Map<string, string>, path: string,
      place: { isSource: boolean, before: string, after: string }): { text: string, href?: string },
  }
  Item = { code: string, kind: 'page' | 'ticket', title: string, detail: string }

  useTicketTitles() -> { titles: ShallowRef<Map<string, string> | null>, load: () => void }

  useTextMatches().parts(text, q, keyOf = (t) => t.toLowerCase())
  ```

  `detail` is the page's path or the ticket's code. An item's `code` is its `kind`, a colon and its `detail`, so a page and a ticket never share one. `path` is the project-relative path of the file being written, such as `docs/wiki/coding/vue/forms.md`; the page it stands for is found as `draw` in `useWikiLinkRender.js` finds it, and is empty for a ticket's file.

- [x] **Step 1: What opens the list.** `typedAfterBrackets` gives the letters by this pattern, or null:

  ```
  /(?:^|[^!\\])\[\[([^[\]|#\n]*)$/
  ```

- [x] **Step 2: Matching and order.** `keyOf` lowers the case and turns each space into a hyphen, so a text and its key have the same length. A match ranks 0 at the start of a text, 1 behind a `-` or a `/`, and 2 anywhere else, over the title, the file name and the path of a page and the code and the title of a ticket; the best rank counts. Pages sort by rank, then, when the word is not empty, the folder of the page being written first, then path. Tickets sort by rank, then by the number in the code, the highest first. The sidebar and the footer are left out. Each kind is cut to 50 after sorting, pages come before tickets.
- [x] **Step 3: The text of a pick.** A ticket gives `[[CODE]]`. For a page, a name opens it when `parse(name).name === name`, it holds none of `[ ] / \` or a line break, and `resolve` gives that page. The first that holds is used:
  1. the title opens the page: `[[Title]]`;
  2. the file name opens the page: `[[file|Title]]`, or `[[file]]` when the title holds `[`, `]` or a line break;
  3. a Markdown link with the title and the relative address from the folder of `path`, each segment encoded with `encodeURIComponent` and its `(` and `)` as `%28` and `%29`, ending in `.md`.

  In the source (`isSource`), the pipe of a label, and one in the label, is written `\|` when the rest of the line holds a `|` outside double brackets, since that line can be a table row; a `\|` in any other line reads the same. A Markdown link in the source is one text, `[title](address)`, with a backslash before each of these characters in the title:

  ```
  \ ` * _ [ ] < > |
  ```

  On the Visual tab the answer is the plain title and `href`, and the editor's writer escapes it.
- [x] **Step 4: Test the rules** in `web/tests/useWikiLinkSuggestions.test.js`, with a table per function: what opens (`[[`, `a [[b c`, `![[`, `\[[`, `[[a]]`, `[[a#`, `[[a|`); the order for `comp` from `docs/wiki/coding/vue/forms.md` and from `docs/wiki/coding/react/hooks.md`; a space that matches a hyphen; ticket codes across a change of digits (`ABC-9999` and `ABC-10000`); the cut at 50; and each form of a pick, both breaking cases, a table row, `../` across folders, and a ticket's file at `docs/dev/todo/ABC-0001/ABC-0001-ticket-a.md`. Break one rule at a time, the folder preference and the ticket check, see the test fail, and restore it.
- [x] **Step 5: Move the titles** out of `useWikiLinkRender.js` into `useTicketTitles.js` with no change of behavior: requests that overlap share one, only the latest writes, a failure keeps the last list and the next request asks again, and live updates reload once wanted.
- [x] **Step 6: The comparison** in `useTextMatches.js`: `keyOf` makes both the text and the search comparable.
- [x] **Step 7: Check** with `npm run lint:js`, `npm run lint:types` and `npx vitest run tests/useWikiLinkSuggestions.test.js tests/useWikiLinkResolver.test.js tests/useMarkdown.test.js` in `web/`.
- [x] **Step 8: Commit** in two: `refactor: share the titles of every ticket`, then `feat: find the page or ticket for a double-bracket link`.

### Task 3: the list

**Kind:** peripheral
**Breaking cases:** text typed right after a picked Markdown link is not linked (targets the inclusive link mark); going down past the last ticket shows the "Pages" heading again (targets a scroll that stops at the first row)

**Files:**

- Create: `web/src/composables/useMarkdownEditorWikiLinks.js`, `web/src/components/document/MarkdownEditorWikiLinks.vue`, `web/src/components/document/MarkdownEditorWikiLink.vue`, `web/src/components/icons/IconTicket.vue`
- Modify: `web/src/composables/useMarkdownEditor.js`, `web/src/composables/useMarkdownEditorParts.js`, `web/src/components/document/MarkdownEditor.vue`, `web/src/components/wiki/WikiPageEditor.vue`, `web/src/components/ticket/BodyEditor.vue`, `web/src/components/ticket/CommentEditor.vue`, `web/src/composables/useTicketImages.js`, `web/src/composables/useShortcutTable.js`, `docs/wiki/guide/linking.md`

**Interfaces:**

- Consumes: `useMarkdownEditorSuggest(editorParts, options)` with height 264, mark `[`, `closing` `]]`, `isClosedIn` true for a `link` mark, and a lead of 2; `useWikiLinkSuggestions()`; `useTicketTitles()`; `useWikiPages()` with `pages`, `state` and `load`.
- Produces:

  ```
  useMarkdownEditorWikiLinks(editor, area, tab, isReadonly, () => props.path) -> what useMarkdownEditorSuggest returns, and
    groups: ComputedRef<{ kind: string, title: string, items: { item: Item, index: number }[] }[]>
  ```

- [x] **Step 1: The composable.** When `isTyping` turns true it asks for the pages, unless they have loaded, and for the titles. `find` works with what has loaded, so a late answer opens the list and a failed one leaves its group out.
- [x] **Step 2: The list.** A `Sheet` as in `MarkdownEditorMentions.vue`, with `data-popover="wiki-links"`, 360 px wide and at most `calc(100vw - 16px)`:

  ```
  Teleport (to="body")
    Sheet (role="listbox", aria-label="Pages and tickets") .markdown-editor-wiki-links
      MarkdownEditorWikiLinksGroup (title)                          one per group, role="group" named by its heading
        MarkdownEditorWikiLink (item, word, selected)               one per item
  ```

  The heading has 6 px above, 3 px below and 10 px on each side, weight 600, the smallest font size token and `--text-dim`. The first row of a group has a `scroll-margin-top` of the heading's height, so its heading shows with it.
- [x] **Step 3: The row.** `Button` as in `MarkdownEditorMention.vue`, with the kind's icon (16 px, `--text-dim`, hidden from assistive technology) beside the title over the detail in `--fs-sm` and `--text-dim`. Each line is cut with an ellipsis and has its matches in bold through `parts(text, word, keyOf)`. The row is at least 44 px high at 760 px and under, with the icon centered.
- [x] **Step 4: Wire it.** `useMarkdownEditor` makes it beside `mentions`, offers a key to `mentions` first and then to it, closes both on Ctrl+Enter, and provides it as `wikiLinks`. `MarkdownEditor.vue` draws `<MarkdownEditorWikiLinks />` after `<MarkdownEditorMentions />` and takes `path`; the three callers pass it.
- [x] **Step 5: The shortcut row,** after `@` in `writing`:

  ```
  { keys: ['[['], label: 'Link to a page or a ticket', write: true },
  ```

- [x] **Step 6: The guide.** A section "Finding a page or a ticket" after "Forms" in `docs/wiki/guide/linking.md`, that says: typing `[[` in an editor of the board opens a list of pages and tickets; letters narrow it by title, path or code; the arrow keys, Enter or Tab pick, and Escape closes it. A picked page is linked by its name, with its title as the label when the two differ. When another page has the same file name and `[[name]]` would open that one, the pick is a Markdown link. Reread the whole page after it.
- [x] **Step 7: Check in Chrome** on the demo board: light, dark, retro light and retro dark; 1440 px and 390 px; the highlighted row, hover, a long title, the list above the line near the bottom of the window, both tabs, a wiki page, a description and a comment, and both breaking cases. Run `npm run lint` and `npm run build` in `web/`, and read the size it prints. Covered by: User Testing Guide steps 2 to 21.
- [x] **Step 8: Commit** in two: `feat: suggest pages and tickets after double brackets`, then `docs: describe the list of pages and tickets`.

### Testing

- [x] **Unit** · `web/tests/useWikiLinkSuggestions.test.js`: what opens the list, the order and the cut, and the text of each pick.
- [x] **Feature** · N/A: the board's behavior is checked in Chrome, by the project's testing policy.
- [x] **Verification** · Spec VP-1 to VP-5.

##### Manual *(covers VP-1 to VP-5)*

1. Run `bash /Users/lioneil/Code/lioneil/diskette/docs/dev/in-progress/DEV-0304/progress/demo.sh`, which serves the demo on http://localhost:7799.
2. Drive every step of the User Testing Guide's Walkthrough in Chrome.
3. For VP-4, hold back `/api/v1/wiki/pages` and `/api/v1/tickets` in the browser for 2 seconds, and expect the list to open by itself. Reload the page, refuse both, and expect typing to go on.
4. For VP-5, read `aria-controls`, `aria-activedescendant`, the group names and the live region while the list is open, and compare the list's box with `visualViewport` at 390 px.
5. Stop the demo with the commands of the User Testing Guide's Cleanup.

## User Testing Guide

*Rehearsed 2026-12-31: driven once, 9 steps corrected and re-driven.*
*Needs you: nothing.*

### Setup

1. Make and serve the demo project. It has 13 wiki pages, 60 tickets and a team of two:

   ```
   bash /Users/lioneil/Code/lioneil/diskette/docs/dev/in-progress/DEV-0304/progress/demo.sh
   ```

### Walkthrough *(covers VP-1 to VP-5)*

1. Open http://localhost:7799/wiki/coding/vue/forms and press the pencil button, "Edit the page". The Visual tab is open.
2. At the end of the text type a space and `[[`. Expect a list with "Pages" and page rows, each a title over a path, with no Sidebar and no Footer.
3. Press Up once. Expect the last ticket to be highlighted. Press Down once. Expect the first page and the "Pages" heading.
4. Type `comp`. Expect `coding/vue/components` first, `coding/react/components` second, then under "Tickets" `ABC-0004`, with "comp" in bold.
5. Press Enter. Expect `[[Components]]` with the cursor behind it.
6. Type ` [[comp`, press Down and Enter. Expect a link that reads "Components". Type ` and more`. Expect it outside the link.
7. Type ` [[getting`, press Tab. Expect `[[onboarding|Getting started]]`.
8. Press Ctrl+Z (Cmd+Z on a Mac). Expect `[[getting` back, with the list closed. Press Backspace, type `g` and press Enter. Expect `[[onboarding|Getting started]]` again.
9. Type a space and `[[release n`, with a space before the `n`. Expect "Release notes" first. Press Enter. Expect `[[Release notes]]`.
10. Type ` [[draft` and press Enter. Expect `[[draft]]`.
11. Type ` [[abc-0002` and press Enter. Expect `[[ABC-0002]]`.
12. Type ` [[` and press Escape. Expect the list to close, the edit to stay open and `[[` to stay. Type `x`. Expect the list to stay closed.
13. Type ` [[Forms#Rules|the rules]]` by hand. Expect the list to close at `#` and the text to stay as typed.
14. Press Save. Expect links for each pick. Press the first "Components" link and expect the page that says "Names and files." Go back, press the second one and expect the page that says "React components." Go back.
15. Edit the page again, open the Markdown tab, click at the end of the text and press Enter. Type ` | b |`, press Home, type `| [[getting` and press Enter. Expect the line to read `| [[onboarding\|Getting started]] | b |`.
16. Press End and Enter, then type a backtick and `[[`. Expect no list. Press Backspace three times, then type `![[`. Expect no list. Press Cancel, then Discard.
17. Open http://localhost:7799/board/ABC-0001, edit the description, click after the last line and press Enter. Type `[[comp` and press `coding/react/components` with the mouse. Save, press the link and expect the page that says "React components."
18. Go back to http://localhost:7799/board/ABC-0001 and write a comment with `[[vue`. Press Enter and post it. Press the link and expect the page that says "The Vue guide."
19. Go back to http://localhost:7799/board/ABC-0001. In a terminal run the commands below, which add a page after 15 seconds and remove it 15 seconds later:

    ```
    sleep 15
    printf '# Harbor rules\n' > /tmp/link-demo/docs/wiki/harbor-rules.md
    sleep 15
    rm /tmp/link-demo/docs/wiki/harbor-rules.md
    ```

    Return to the browser at once and keep it in front, since the list closes when the text loses the focus. Edit the description, click after the last line, press Enter and type `[[harbor`. Expect "Harbor rules" to appear in the open list, then to go away.
20. Type ` @sa` and press Enter. Expect `@sam ` in the link color, as before this work.
21. Press Cancel and Discard, then `?`. Scroll to While writing and expect `[[` "Link to a page or a ticket". Press Escape. Set the device toolbar of the browser's DevTools to 390 px. Edit the description again, click after the last line and type `[[`. Expect the list inside the window, clear of the line you type.

### Cleanup

1. Stop the demo and remove it:

   ```
   /Users/lioneil/Code/lioneil/diskette-DEV-0304/diskette -C /tmp/link-demo down
   rm -rf /tmp/link-demo
   ```
