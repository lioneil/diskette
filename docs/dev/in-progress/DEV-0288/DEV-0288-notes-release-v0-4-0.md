# Release notes of v0.4.0

The text for the GitHub release page, from the next heading on. The heading above and this line are not part of it.

## What's new in 0.4.0

Version 0.4.0 adds comments and images to the board, records the history of each ticket, and displays due dates on cards. It also removes replies to comments, which affects scripts and agents that use them.

**Comments**
- Comments can be written, edited and deleted in the ticket drawer. Only the author of a comment can change it.
- Typing `@` in a comment or a description opens a list of the team. Handles of team members are displayed in the link color.
- The commands `diskette comment edit` and `diskette comment delete` do the same in the terminal. Both actions are also available through MCP and the API.

**Images**
- Images can be pasted, dropped or selected in the description and in comments. Diskette accepts PNG, JPEG, GIF, WebP and SVG files of up to 10 MB, and saves them in the folder of the ticket.
- Each image is centered, with its description below it.
- The command `diskette attach` adds an image from the terminal. Agents can add images through MCP.

**History**
- Each change of a ticket is recorded with its time, its author, and the old and new values.
- The ticket drawer has a History tab beside the comments. The same entries are available with `diskette show CODE --history`, through MCP and the API.
- Each change is a separate file in `.diskette/history/`, so branches that change the same ticket merge their histories without a conflict.

**Board**
- Due dates are displayed on the cards, on the Planning page and in the Tickets table. Overdue tickets are red, and tickets due today or tomorrow are amber.
- The Due filter finds overdue tickets, tickets with a given date, and tickets with no due date. `diskette list` accepts the same filter, such as `due=overdue`.
- Dragging a selected card moves every selected card.
- Settings has a sidebar with five categories: Appearance, Board, Project, This board and About.

**Upgrading from 0.3.0**
- The command `diskette self-update` installs this release. Restart any running boards after the update.
- Replies to comments are removed. The `--reply-to` flag of `diskette comment` and the `reply_to` field of the MCP tool `ticket_comment` are refused, so scripts and agents must stop using them. Existing replies remain as ordinary comments.
- Commit the files in `.diskette/history/` with your tickets. The history of an existing ticket starts at its next change.

**Known issue**
- If the Back or Forward button of the browser changes the filter of the board during a drag, a card can disappear until the page is reloaded. The ticket files are not affected.

[Full list of changes](https://github.com/lioneil/diskette/compare/v0.3.0...v0.4.0)
