# Mention a teammate from a dropdown

**Goal:** typing `@` in a comment or a description opens a list of the team, and a handle on the team reads in the link color.

**Architecture:** `useMentions` holds the text rules. `useMarkdownEditorMentions`, made by `useMarkdownEditor` as it makes the link and the images, watches the text on either tab and gives the list its members, its place and its keys. `MarkdownEditorMentions` draws the list. A ProseMirror decoration colors the Visual tab, and `useMarkdown` colors saved text.

**Tech stack:** Vue 3, TipTap 3.35.3 with `@tiptap/pm`. No new dependency.

## Global constraints

- The approved look is the mockup at `docs/dev/review/DEV-0289/progress/mockup/index.html`, with the choices "On one line" and "At the cursor".
- The strings are exactly: "Team members" (the list's name), "Agent", "1 team member" and "3 team members" (announced), "Mention a team member" (the shortcut row).
- No ticket codes or process words in source, tests or source commits. Commit subjects are imperative Conventional Commits with no body, no trailer and no attribution.
- No em or en dashes, in code comments too.
- `tdd: off`. One new test file, `web/tests/useMentions.test.js`.
- The initial JavaScript stays under its 150 KB budget (148 KB before this work).
- A text with no `@` behaves and saves as before.

## Code grounding

- Create: `web/src/composables/useMentions.js`: the text rules, pure functions.
  - Reuse: nothing on the board reads mentions; it mirrors `mentionPattern` and `stripCode` in `internal/domain/comments.go`.
  - Tests: new `web/tests/useMentions.test.js`, because the rules are tricky and must agree with the server's.
- Create: `web/src/composables/useTextAreaCaret.js`: the box of a character in a textarea, measured in a hidden copy. `useCaretTo.js` only places a caret.
- Create: `web/src/composables/useMarkdownEditorMentions.js`: per editor, mirrors `useMarkdownEditorLink.js` (made with arguments, read by its part with none). Listeners released with `onScopeDispose`.
  - Reuse: `useListNavigation` for the highlight and the arrows if its keys fit (an entry needs a `code` or a `label`), `useMeta` for the team, `useAnnounce` for the count.
- Create: `web/src/components/document/MarkdownEditorMentions.vue`: molecule of `Sheet`, `Button` (`unstyled`, `role="option"`), `Flex`, `Avatar`, `HighlightedText`, `Badge`, in a `Teleport` to the body. It mirrors the rows of `CommandPaletteDialog.vue` and the `Sheet` of `MarkdownEditorLink.vue`. `Popover.vue` does not fit: it has a 12 px padding, and its entrance would replay.
  - Classes: `markdown-editor-mentions` and `markdown-editor-mentions-*`, searched in `web/src`, free.
- Modify: `web/src/composables/useMarkdownEditorParts.js` (`mentions` in the typedef), `useMarkdownEditor.js` (make it, give it keys first, provide it), `web/src/components/document/MarkdownEditor.vue` (draw it, the color rule).
- Modify: `web/src/composables/useEditorKit.js`: a `mentions` extension with a decoration, as `SendingImage` has.
- Modify: `web/src/composables/useMarkdown.js` and `web/src/components/document/Markdown.vue`: a `mentions` prop and the color rule. Callers that pass it: `BodyEditor.vue` (two), `CommentItem.vue`, `ConflictNotice.vue`. The wiki and the document drawer do not.
- Modify: `web/src/composables/useShortcutTable.js`: one row in `writing`.
- Modify: `docs/wiki/guide/teams.md`, Mentions.
- Shared defaults: none changes. Storage and icons: none.
- Layers: only the web board. `checkHandle` and `mentions` in `internal/domain` already do the server's part.

## Confidence

- Untested when this was written: that attributes set on ProseMirror's own element survive its redraws, and that a decorated word takes typing cleanly. Task 1 proves both in Chrome.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-3, AC-18 | VP-1, VP-4 | Task 1, `web/tests/useMentions.test.js` |
| US-2 | AC-4, AC-5 | VP-1 | Task 1 |
| US-3 | AC-6 to AC-8 | VP-1 | Task 1 |
| US-4 | AC-9 to AC-11 | VP-2 | Task 1 |
| US-5 | AC-12 to AC-14 | VP-1, VP-3 | Task 2, `web/tests/useMentions.test.js` |
| US-6 | AC-15, AC-16 | VP-4 | Task 1 |
| US-7 | AC-17 | VP-4 | Task 1 |

## Phase 1: mentions on the board

### Task 1: the list

**Kind:** peripheral, with `useMentions` as core (it must agree with the server)
**Breaking cases:** `mail ada@` and `` `x @ `` open nothing (targets a match with no look at what is before it); a pick in the middle of a paragraph with an image and a line break before it replaces the right letters (targets offsets that skip atoms)

**Files:**

- Create: `web/src/composables/useMentions.js`, `web/src/composables/useTextAreaCaret.js`, `web/src/composables/useMarkdownEditorMentions.js`, `web/src/components/document/MarkdownEditorMentions.vue`, `web/tests/useMentions.test.js`
- Modify: `web/src/composables/useMarkdownEditor.js`, `web/src/composables/useMarkdownEditorParts.js`, `web/src/components/document/MarkdownEditor.vue`, `web/src/composables/useShortcutTable.js`, `docs/wiki/guide/teams.md`

**Interfaces:**

- Produces:

  ```
  useMentions() -> {
    typedAfterAt(before: string): string | null,
    isInCode(before: string): boolean,
    mentionsIn(text: string, handles: string[]): { from: number, to: number }[],
  }
  useTextAreaCaret() -> { boxAt(field: HTMLTextAreaElement, index: number): DOMRect }
  ```

- [x] **Step 1: The text rules.** `typedAfterAt` gives the letters between `@` and the end of `before`, or null, by this pattern:

  ```
  /(?:^|[\s([{])@([\p{L}\p{N}-]*)$/u
  ```

  `mentionsIn` finds handles as the server does, strips trailing hyphens, and keeps those in `handles`. The range covers `@` and the handle:

  ```
  /(?<![\p{L}\p{N}._@])@([a-z0-9][a-z0-9-]*)/gu
  ```

  `isInCode` walks the runs of backticks and tildes as `stripCode` does, on the text before the cursor only. A run of three or more with no closing run is code. A shorter backtick run with no partner is code while no blank line follows it.
- [x] **Step 2: Watch the text.** On the Visual tab, a TipTap `update` whose transaction is typing opens the list or narrows it. A transaction that is a paste, or that has `addToHistory` false, does not open it. The text before the cursor comes from the cursor's own block, with an atom as one other character and a hard break as a line break, so its length gives the offsets. A `code_block`-like parent (`type.spec.code`) or a code mark at the cursor opens nothing. On the Markdown tab, the `input` event of the source field does the same, a paste excepted. A selection change only narrows or closes an open list. Escape closes it until the cursor leaves that `@`.
- [x] **Step 3: Keys.** In `onKeydown` of `useMarkdownEditor.js`, before anything else, the open list takes Up, Down, Enter, Tab and Escape with no modifier and stops them. A key pressed while an input method composes is left alone. Ctrl+Enter closes the list and saves.
- [x] **Step 4: Pick.** On the Visual tab, one transaction replaces the range with the text. On the Markdown tab, select the range and insert with `document.execCommand('insertText')`, falling back to `setRangeText` and an `input` event, as the insertion in `useMarkdownEditorImages.js` does, so Undo works. A press on a member keeps the focus in the text (`mousedown` prevented).
- [x] **Step 5: Draw and place.** A 280 px list of at most 232 px, 44 px rows at 760 px and under, under the line 6 px from it, or above when there is no room, 8 px from the edges of `window.visualViewport`. The side stays the same while the list is open, so it does not jump as it narrows. It follows scrolling and resizing. The highlighted member is scrolled into view, and the pointer moving over a member highlights it. `data-popover="mentions"` keeps the board's shortcuts off.
- [x] **Step 6: Tell assistive technology.** Set `aria-controls`, `aria-activedescendant` and `aria-autocomplete="list"` on the text while the list is open, and take the first two off when it closes. Announce the number of members when it changes.
- [x] **Step 7: The rest.** The shortcut row `{ keys: ['@'], label: 'Mention a team member', write: true }` in `writing`, and one paragraph in the Mentions part of `teams.md`: typing `@` on the board opens the list, and a handle on the team reads in the link color.
- [x] **Step 8: Test** the three functions in `web/tests/useMentions.test.js`, try the list in Chrome, and commit: `feat: mention a teammate from a list in the editor`.

### Task 2: the color

**Kind:** peripheral
**Breaking cases:** `@ada` in a link keeps the link (targets a span put in an anchor); a comment with `@adam` when only `ada` is on the team stays plain (targets a match of the first letters)

**Files:**

- Modify: `web/src/composables/useEditorKit.js`, `web/src/composables/useMarkdownEditor.js`, `web/src/components/document/MarkdownEditor.vue`, `web/src/composables/useMarkdown.js`, `web/src/components/document/Markdown.vue`, `web/src/components/ticket/BodyEditor.vue`, `web/src/components/ticket/CommentItem.vue`, `web/src/components/ticket/ConflictNotice.vue`

**Interfaces:**

- Consumes: `mentionsIn(text: string, handles: string[]): { from: number, to: number }[]`
- Produces: `createEditor` takes a function that gives the team's handles; `Markdown.vue` gets `mentions: { type: Boolean, default: false }`

- [x] **Step 1: The editor.** A plugin decorates each mention outside code with the class `markdown-editor-mention`, worked out again when the document changes. The decoration is never part of the saved text.
- [x] **Step 2: Saved text.** With `mentions`, `useMarkdown` puts each mention of the rendered text in a `span` with the class `markdown-mention`, skipping `code`, `pre` and `a`. It paints again when the list of handles changes, compared as one text, so a live update with the same team does not repaint.
- [x] **Step 3: The style.** Both classes take `color: var(--accent)`, the color of `a`, and nothing else.
- [x] **Step 4: Try it** in Chrome in the four themes, and commit: `feat: show a mention of a teammate in the link color`.

### Testing

- [x] **Unit** · `web/tests/useMentions.test.js`: what opens the list, code, and which handles are mentions.
- [x] **Feature** · N/A: the board's behavior is checked in Chrome, by the project's testing policy.
- [x] **Verification** · Spec VP-1 to VP-4.

##### Manual *(covers VP-1 to VP-4)*

The User Testing Guide's steps, run in Chrome on a scratch board.

## User Testing Guide

*Rehearsed 2026-12-27: driven once, 1 step corrected and re-driven.*
*Needs you: Setup step 2 (start the board), and Walkthrough step 11 (a phone).*

### Setup

1. The scratch project is already made by a script: a team of seven with two agents, and a ticket `INK-0001` with a description and a comment. To make it again from the start:

   ```
   /tmp/claude-1000/s/804230398688/scratchpad/mentions/setup.sh
   ```

2. Start the board, and leave it running:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/mentions/project
   export XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/mentions/config
   /storage/development/lioneil/diskette/diskette serve --port 7792
   ```

### Walkthrough *(covers VP-1 to VP-4)*

1. Open http://127.0.0.1:7792/tickets/INK-0001. Expect `@mara` in the description and `@ada` in the comment in the link color. Expect `@bob` and the `@sam` in code to stay plain.
2. Press Add a comment and type `Can you check it, @`. Expect the list of seven members, with "Agent" on Claude and Review Bot.
3. Type `ar`. Expect Mara Silva alone, with "ar" in bold in the name and the handle. Press Enter. Expect `@mara` in the link color, and a space behind it.
4. Type `and @re`. Expect Review Bot and Sam Reyes. Press Down, then Tab. Expect `@sam`.
5. Type `or @zed`. Expect the list to close at `z`, and `@zed` to stay plain.
6. Type a space and `@`, then press Escape. Expect the list closed and the comment still open. Press Backspace.
7. Open the Markdown tab. Type `@yu`, and click Yuki Tanaka. Expect `@yuki` and a space in the text. Press Ctrl+Z, and expect `@yu` back.
8. Type a space, a backtick and ` @`. Expect no list, because the text is code. Press Ctrl+Enter. Expect "zed is not on the team" and the text kept, since a comment can name only members. Delete everything behind `@sam` and press Ctrl+Enter. Expect the comment posted with `@mara` and `@sam` in the link color.
9. Click the description, put the cursor at the end of the first paragraph, and type ` @cla` and Enter. Press Save, and expect `@claude` in the link color.
10. Press `?` and scroll down. Expect `@` as "Mention a team member" under While writing.
11. Optional, on a phone in the same network: stop the board, start it with `serve --port 7792 --http`, open this computer's address with `:7792` and try step 2 again. Any device on the network can change this scratch board while it runs. Expect the list beside the line and above the keyboard. A narrow browser window shows the same layout without the keyboard.

### Cleanup

1. Stop the board with Ctrl+C.
2. Remove the project:

   ```
   rm -r /tmp/claude-1000/s/804230398688/scratchpad/mentions
   ```
