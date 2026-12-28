# Double-click on a description opens the editor

The first click on a description opens its editor, so a double-click never selects a word. An Edit button takes over opening the editor, and a click on the text only selects.

## Root cause

`click` in `web/src/composables/useBodyEditor.js` calls `open()` unless the click follows a link or some text is already selected:

```js
const click = (e) => {
  if (e.target.closest('a') || String(window.getSelection()).trim()) return;
  open();
};
```

The first click of a double-click finds no selection, so the editor replaces the text before the second click. `BodyEditor.vue` binds it on the whole reading block, with `tabindex="0"`, Enter and Space.

## Code grounding

- Modify: `web/src/components/ticket/BodyEditor.vue`, the reading block and its styles.
  - **Props:** none new.
  - **Reuse:** `Button.vue` with `icon`, and `IconPencil.vue`, as the drawer header's buttons in `ItemDetail.vue` use them.
  - **Tier and composition:** the empty line becomes its own component, because it has its own keys and styles. `BodyEditor.vue` stays a molecule made of `Block`, `Button`, `Markdown` and `MarkdownWindow`. No native element.
  - **Classes:** `body-editor-edit` for the button's place. It is searched in `web/src` before use.
- Modify: `web/src/composables/useBodyEditor.js`, `click` and `close`.
  - `click` is removed with its line in the JSDoc. `close` puts the focus on the Edit button, or on the empty line when the description is empty.
  - `open` still measures `.body-editor-editable`, which stays the class of the reading block.
- Create: `web/src/components/ticket/BodyEditorEmpty.vue`, the empty line.
  - **Events:** `open`, with a call-signature `@type`.
  - **Tier and composition:** `Block` with `role="button"`, around `MarkdownWindow`.
  - **Classes:** `body-editor-empty`.
- Modify: `web/src/components/document/Markdown.vue`, the `narrowLead` prop, which narrows a leading image or diagram beside a float. The read-only view does not set it.
- Modify: `web/src/composables/useBodyEditor.js`, a watcher that moves the focus when a change on disk replaces the focused control.
- **Shared defaults:** none change.
- **Tests:** none, under Testing effort. No existing test covers the click.
- **Layers:** the web board only. The `E` key keeps calling `edit` through `useDrawerShortcuts.js`.
- **Mirrors:** the approved mockup, `progress/mockup/`, option (a) of Edit button.

## Fix

### Task 1: Edit button in place of the click

**Breaking cases:** a description that starts with a table, a code block or a list next to the button (the float may push or cover it); a description deleted down to nothing, then canceled (the focus target changes from the button to the empty line).

- [x] With write access and a description, the reading block has the Edit button at its top right, floated so the first lines wrap around it, always visible. It is a small icon button (24 px, with a 14 px pencil, and a 40 px tap area on a phone), `aria-label="Edit the description"`, `aria-keyshortcuts="E"` and `title="Edit the description (E)"`. It opens the editor.
- [x] The reading block has no click handler, `tabindex`, Enter, Space, hover fill, text cursor or "Click to edit" hint. A double-click selects a word and a triple-click a paragraph.
- [x] With write access and no description, "No description yet. Click to add one." still opens the editor with a click, Enter or Space, and keeps its focus ring. Its hidden "Click to edit" hint is removed, because it repeats the line. It shows no Edit button.
- [x] Without write access nothing changes, and there is no Edit button.
- [x] Closing the editor by Save, Cancel or Escape puts the focus on the Edit button, or on the empty line, without a scroll.
- [x] The box does not move when the editor opens. Lines beside the button can wrap differently in the editor.
- [x] Commit: `fix: select description text with a double-click`

## Verification

- [x] **Unit** · N/A: no test is added. The existing suite runs after sign-off.
- [x] **Verification** · the original symptom is tried again in a real browser: a double-click selects the word and no editor opens.

## User Testing Guide

*Rehearsed 2026-12-28: driven once, 2 steps corrected and re-driven.*
*Needs you: starting the server in Setup step 2.*

### Setup

1. The test board is already made, in `/tmp/claude-1000/s/804230398688/scratchpad/edit-button/`, with the new build beside it.
2. Start it, and stop it with Ctrl+C when you are done:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/edit-button/project
   XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/edit-button/config ../diskette serve --port 7797
   ```

### Walkthrough

1. Open http://127.0.0.1:7797/board/INK-0001 and double-click the word "Customers" in the description. Expect the word to be selected and no editor to open.
2. Triple-click the same paragraph. Expect the whole paragraph to be selected.
3. Press the pencil at the top right of the description. Expect the editor to open.
4. Press Escape. Expect the description to come back, with the focus ring on the pencil.
5. Press `E`. Expect the editor to open. Type a word and save it with Ctrl+Enter. Expect the word in the description.
6. Open http://127.0.0.1:7797/board/INK-0002, which starts with a table. Expect the pencil beside the table, with nothing covered. INK-0006 starts with an image: expect the same, with no blank space above the image.
7. Open http://127.0.0.1:7797/board/INK-0003, which has no description. Expect no pencil. Click "No description yet. Click to add one." and expect the editor to open.

### Cleanup

1. Stop the server with Ctrl+C.
