# Description editor loses the cursor and undo

**Expected.** When a save of a description is refused, the cursor shall return to the text. When the text of the Markdown tab has changed, a switch to the Visual tab shall be one step that Undo takes back, down to the text the edit started with. The first is AC-43 of DEV-0035's spec, which covers comments only. No spec covers the second.

**Where.** `save` and `keep` in `web/src/composables/useBodyEditor.js`, and `fillVisual` in `web/src/composables/useMarkdownEditor.js`.

## Code grounding

- Modify: `web/src/composables/useBodyEditor.js`: `save`, `keep` and `reload`.
  - **Reuse:** mirrors `send` in `web/src/composables/useCommentEditor.js`, which returns the cursor after a refusal. The two editors differ in what they do around the request (a failure banner, an `isSending` state), so no shared helper is made.
- Modify: `web/src/composables/useMarkdownEditor.js`: `fillVisual`, `fill`, `mountEditor` and `setTab`. The comment editor uses the same file and gets the fix too.
- Modify: `web/src/composables/useEditorKit.js`: a new `endStep`, which ends the editor's step of the undo history as `endImageStep` in the same file does. It is there because only this file loads TipTap.
- Modify: `.gitattributes`: `docs/dev/` and `.diskette/history/` start collapsed in a pull request, at the user's request on 2026-12-29.
- **Tests:** none, under Testing effort. Neither fault has come back after a fix.
- **Layers:** the web board only.

## Root cause

**The cursor.** `save` closes the editor when the save went through and does nothing when it was refused:

```js
if (await session.save(text, `Saved the description of ${ticket().code}`)) keepAndClose();
```

A refusal for a newer version on disk turns the Save button off. A button that is turned off loses the focus, so it goes to the page, where a letter runs a board shortcut. `keep` has the same gap. `reload` has it too when Reload is pressed with the keyboard, because the button goes with its notice.

**Undo.** Each switch to the Visual tab replaces its whole text outside the undo history:

```js
editor.value.chain().setMeta('addToHistory', false).setContent(draft.value, { contentType: 'markdown' }).run();
```

The history then holds steps for text that no longer exists, and drops them. This also happens when nothing changed on the Markdown tab.

## Fix

- [x] `save` and `keep` go through one `send`, which closes after a save and otherwise puts the cursor back where it was. `reload` puts it back after it fills the text.
- [x] `fillVisual` replaces the text on a tab switch as an undo step of its own, so a letter typed right after the switch is not undone with it.
- [x] `fill`, which Reload uses, makes a new editor with an empty undo history. Otherwise Undo would bring back the text that Reload replaced, and a Save would then overwrite the version on disk with no notice.
- [x] When a refusal arrives late, a field that took the focus while the save ran keeps it.
- [x] A switch back with no change on the Markdown tab leaves the Visual tab's text and its history alone.
- [x] An edit that opens on the Markdown tab creates the Visual tab with the text the edit started with, then applies the change as a step, so Undo works there too.

## Verification

- [x] **Reproduced** on the build before the fix, 2026-12-29, in Chrome: after a refused save the focus is on the page, and `m` opens the Move menu. After a switch with a change, Ctrl+Z changes nothing.
- [x] **Re-tested** on the fixed build: the focus is in the text and `m` is typed there, after Save with the mouse and after Keep mine and Reload with the keyboard. Undo goes `Alpha start. typed source`, `Alpha start. typed`, `Alpha start.`, and Redo goes back. The same holds in a comment and in an edit that opens on the Markdown tab.
- [x] Happy path: a switch with no change keeps the undo steps. At the start text, Escape closes without asking, except for a text that the Visual tab rewrites (such as a list written with `*`), which still counts as changed.
- [x] **Review fixes re-tested** in Chrome, 2026-12-29, against the build before them: Undo after a switch and a Reload stays at the version on disk, a letter typed right after a switch is a step of its own, and a late refusal leaves the focus where the user moved it.

## User Testing Guide

*Rehearsed 2026-12-29: driven once, 3 steps corrected and re-driven.*
*Needs you: starting the server in Setup step 2.*

### Setup

1. The test board is already made, in `/tmp/claude-1000/s/804230398688/scratchpad/editor-undo/guide/`, with the new build one folder up.
2. Start it, and stop it with Ctrl+C when you are done:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/editor-undo/guide/project
   XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/editor-undo/guide/config ../../diskette-after serve --port 7798
   ```

### Walkthrough

1. Open http://127.0.0.1:7798/board/INK-0001. Press the pencil on the description and type a word.
2. Change the ticket on disk from a second terminal:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/editor-undo/guide/project
   XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/editor-undo/guide/config ../../diskette-after edit INK-0001 --body "Changed on disk."
   ```

3. The notice "INK-0001 changed on disk" is already showing; leave it, and press Save with the mouse. Expect the notice "INK-0001 changed since you started editing", with the cursor still in the text.
4. Press `m`. Expect the letter in the text, and no Move menu.
5. Open http://127.0.0.1:7798/board/INK-0002, and confirm that the unsaved text can go. Press the pencil and type a word on the Visual tab.
6. Switch to the Markdown tab (the `</>` icon at the right of the toolbar), type another word, and switch back to the Visual tab (the book icon beside it).
7. Press Ctrl+Z until nothing changes. Expect the second word to go first, then the first, down to "Alpha start."
8. Press Ctrl+Shift+Z twice. Expect both words back.
9. Open http://127.0.0.1:7798/board/INK-0003 and confirm again that the unsaved text can go. Press Edit under the comment, type a word on the Visual tab, type another on the Markdown tab, and switch back to the Visual tab. Press Ctrl+Z until nothing changes. Expect the second word to go first, then the first, down to "Comment start."

### Cleanup

1. Stop the server with Ctrl+C.
