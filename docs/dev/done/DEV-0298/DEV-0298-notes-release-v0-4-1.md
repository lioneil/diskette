# Release notes of v0.4.1

The text for the GitHub release page, from the next heading on. The heading above and this line are not part of it.

## What's new in 0.4.1

Version 0.4.1 is a patch release with fixes for the description and the comments in the ticket drawer, and a new item in the context menu of a card.

**Ticket drawer**
- A double-click on a description selects a word, and a triple-click selects a paragraph. A click on the text no longer opens the editor.
- The editor opens with the new Edit button at the top right of the description, or with the `E` key. An empty description still opens with a click.
- When a save of a description is refused, the cursor returns to the text, so typing can continue.
- Undo in the editor continues to work after a change in the Markdown tab and a switch back to the Visual tab.
- Edit and Delete under a comment are displayed as icons.

**Board**
- The context menu of a card has a Copy code item, which copies the code of the ticket. It is also available on a read-only board.
- Copy file path has a file icon in this menu, so it differs from Copy code.

**Command line**
- A binary built from source prints its commit and the date of the commit with `diskette --version`. Release binaries print the version, as before.

**Upgrading from 0.4.0**
- The command `diskette self-update` installs this release. Restart any running boards after the update. No other step is needed.

**Known issue**
- If the Back or Forward button of the browser changes the filter of the board during a drag, a card can disappear until the page is reloaded. The ticket files are not affected.

[Full list of changes](https://github.com/lioneil/diskette/compare/v0.4.0...v0.4.1)
