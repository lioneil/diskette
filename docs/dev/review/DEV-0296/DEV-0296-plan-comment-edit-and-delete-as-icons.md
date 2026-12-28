# Comment Edit and Delete as icons

**Goal:** Edit and Delete under a viewer's own comment are icon buttons, a pencil and a trash can.

**Architecture:** One component changes, `CommentActions.vue`. Its two buttons take the icon form of `Button` at the size of the description's Edit button. The events, the accessible names and the delete question stay.

## Code grounding

- Modify: `web/src/components/ticket/CommentActions.vue`, the two buttons and the margin of `.comment-actions`.
  - **Props:** none new.
  - **Reuse:** `Button.vue` with `icon` and `size="small"`, as the Edit button in `BodyEditor.vue` uses it, so both pencils are the same size. `title` gives the tooltip.
  - **Tier and composition:** still a molecule made of `Flex` and `Button`. No native element.
  - **Classes:** `comment-actions`, which exists and is used only here.
  - **Events and docs:** `edit` and `delete` stay. `data-action="edit"` stays, because `useCommentItem.js` finds the button with it to return the focus.
  - **Icons:** `IconPencil.vue` and `IconTrash2.vue`, both existing.
  - **Tests:** none, under Testing effort. No existing test covers the component.
  - **Layers:** the web board only.
- **Mirrors:** the approved mockup in DEV-0295's folder, `progress/mockup/`. One difference: the mockup copied the drawer's "Copy the ticket code" button, which is `x-small`. The build uses `small`, the size the user approved for the description's Edit button, which also gives a 40 px tap area on a phone.

## Phase 1: icon buttons

### Task 1: icons in place of the words

**Kind:** peripheral

**Breaking cases:** the 40 px tap area on a phone puts the icon further inside its button, so one margin cannot line up both widths; the focus after Escape must find the new button.

- [x] Edit shows a pencil and Delete a trash can, 14 px in a 24 px button, with a 40 px tap area at 640 px and narrower.
- [x] Each has the tooltip "Edit" or "Delete" and keeps its `aria-label`, which names the comment's author and time.
- [x] The left edge of the pencil lines up with the comment's text: a margin of -5 px, and -13 px on a phone.
- [x] Commit: `feat(web): show comment actions as icons`

### Testing

- [x] **Unit** · N/A: no test is added. The existing suite runs after sign-off.
- [x] **Feature** · N/A: no test is added.
- [x] **Verification** · the ticket's Done when, in Chrome at 1440 px and 390 px in both themes: icon and text start at the same pixel, Enter, Space and a tap work, and the focus returns after Escape and after a canceled delete.

##### Manual

N/A: the User Testing Guide covers the whole change.

## User Testing Guide

*Rehearsed 2026-12-29: driven once, 0 steps failed, 2 steps reworded.*
*Needs you: starting the server in Setup step 2.*

### Setup

1. The test board is already made, in `/tmp/claude-1000/s/804230398688/scratchpad/comment-icons/`, with the new build beside it.
2. Start it, and stop it with Ctrl+C when you are done:

   ```
   cd /tmp/claude-1000/s/804230398688/scratchpad/comment-icons/guide/project
   XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/comment-icons/guide/config ../../diskette serve --port 7798
   ```

### Walkthrough

1. Open http://127.0.0.1:7798/board/INK-0001 and scroll to the comments. Expect a pencil and a trash can on their own row under each of ada's two comments, starting at the left edge of the text, and none under sam's.
2. Rest the mouse on each icon. Expect the tooltips "Edit" and "Delete".
3. Press the pencil under "The label prints twice on the old printer." Expect the comment's editor.
4. Press Escape. Expect the comment to come back, with the focus ring on its pencil.
5. Press Tab, then Space. Expect the question "Delete this comment?" Press Cancel. Expect the focus ring on the trash can.
6. Press the trash can under "A second comment, to delete." and confirm with Delete. Expect the comment to go away.
7. Switch the theme between light and dark in Settings, under Appearance, and narrow the window to phone width. Expect the icons to stay visible and to start at the left edge of the text.

### Cleanup

1. Stop the server with Ctrl+C.
