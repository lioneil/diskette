# Suggest pages and tickets after double brackets

Someone who writes on the board types `[[` and picks a wiki page or a ticket from a list, and the editor writes a link that opens what they picked. The ticket's Feature checklist holds the details, and this spec states the bar.

## Decisions

- **Pages come first, then tickets, each under a heading.** The user approved it on 2026-12-31. One list with the best match first was rejected.
- **A row has two lines:** the title, then the page's path or the ticket's code. The user approved it on 2026-12-31. A single line cuts long titles and paths sooner.
- **A page whose title differs from its file name gets a label,** such as `[[onboarding|Getting started]]`. The user approved it on 2026-12-31. The label stays as written when the title changes later. A title that finds the page by itself, such as `Release notes` for `release-notes.md`, is inserted without a label.
- **A page that its name cannot reach gets a Markdown link,** such as `[Components](../react/components.md)`. The user approved it on 2026-12-31. Two pages can share a file name, and `[[components]]` opens only one of them. Leaving the other one out of the list was rejected, because the writer could not find it.
- **The `@` list and this list share their code** for finding what is typed, placing the list, the keys and the names for assistive technology. TipTap's suggestion add-on was rejected, because it covers the Visual tab only.
- **What a link opens is decided by `useWikiLinkResolver`,** which draws the saved links too, so the list and the saved link always agree.
- **The sidebar and footer pages are not in the list,** as they are not in the page tree. The home page is.
- **Each group shows its best 50 matches.** A project can have hundreds of tickets, and one or two letters bring the right one to the top.
- **The list stays closed in the text of a Markdown link on the Visual tab,** because brackets there are plain text. The Markdown tab does not check for it.

## User Stories

**US-1. As someone writing on the board**, _I want a list of pages and tickets to open when I type `[[`_, **so that** _I can link to one without knowing its exact name or code_. Where: this ticket.

**US-2. As someone with a large wiki and many tickets**, _I want to type a few letters of a title, a path or a code_, **so that** _the right one is at the top_. Where: this ticket.

**US-3. As someone who found the page or the ticket**, _I want to pick it with the keyboard, the mouse or a finger_, **so that** _I go on typing behind a finished link_. Where: this ticket.

**US-4. As a reader**, _I want the link to open the page the writer picked and to read well_, **so that** _I can trust it_. Where: this ticket.

**US-5. As someone who types the link by hand**, _I want the list to close and leave my text_, **so that** _I can link to a heading or to a page that does not exist yet_. Where: this ticket.

**US-6. As someone who uses a screen reader**, _I want to hear the list and the highlighted item_, **so that** _I can use it too_. Where: this ticket.

**US-7. As someone on a phone**, _I want the list inside the screen and clear of the line I type_, **so that** _I can read and press an item_. Where: this ticket.

**US-8. As a writer who shares the wiki with others**, _I want the list to follow pages and tickets that change_, **so that** _I never pick one that is gone_. Where: this ticket.

**US-9. As someone new to the board**, _I want the guide and the Keyboard shortcuts window to name `[[`_, **so that** _I find the list_. Where: this ticket.

**US-10. As someone who edits a ticket's document**, _I want the same list there_, **so that** _it works everywhere I write_. Where: N/A: the board shows documents and has no editor for them.

**US-11. As an agent or a script**, _I want to look up what a link opens_, **so that** _I can write a correct one_. Where: exists: `diskette wiki resolve`.

## Acceptance Criteria

### Opening and narrowing

- AC-1: When the user types `[[`, the board shall open the list of pages and tickets at the cursor, on the Visual tab and on the Markdown tab, in a wiki page, a ticket's description and a comment. (US-1)
- AC-2: While the cursor is in a code span or a code block, or behind a `[[` that follows `!` or `\`, the list shall stay closed. (US-1)
- AC-3: While the cursor is in the text of a Markdown link on the Visual tab, the list shall stay closed. (US-1)
- AC-4: The list shall show the matching pages under the heading "Pages", then the matching tickets under the heading "Tickets", and leave out a heading with nothing under it. (US-1)
- AC-5: The list shall show a page's title above its path, and a ticket's title above its code, each with an icon for its kind. (US-1)
- AC-6: When the user types letters after `[[`, the list shall keep the pages whose title or path contains them and the tickets whose code or title contains them, ignoring case and with a space and a hyphen as the same character, and show the matching letters in bold. (US-2)
- AC-7: The list shall order each group by where the letters match: at the start of a title, a path, a file name or a code, then at the start of a word, then anywhere else. (US-2)
- AC-8: While letters are typed, where two pages match equally, the list shall put the one in the folder of the page being written first. (US-2)
- AC-9: The list shall otherwise order pages by path and tickets from the highest code to the lowest. (US-2)
- AC-10: The list shall show at most 50 pages and 50 tickets. (US-2)
- AC-11: The list shall leave out the wiki's sidebar and footer pages. (US-1)

### Picking

- AC-12: When the user presses Up or Down, the list shall highlight the previous or the next item, across both groups, and go round at the ends. (US-3)
- AC-13: When the user presses Enter or Tab, or presses an item, the board shall replace `[[` and the letters after it with a link to that item, with the cursor behind it. (US-3)
- AC-14: Where `]]` is right behind the cursor, a pick shall replace it too. (US-3)
- AC-15: When a ticket is picked, the board shall write `[[CODE]]`. (US-4)
- AC-16: When a page whose title finds that page is picked, the board shall write `[[Title]]`. (US-4)
- AC-17: When a page that only its file name finds is picked, the board shall write `[[file-name|Title]]`, or `[[file-name]]` when the title holds `[` or `]`. (US-4)
- AC-18: When a page that neither finds is picked, the board shall write a Markdown link with the page's title as its text and the relative path from the file being written as its address. (US-4)
- AC-19: When a page is picked in a table row on the Markdown tab, the board shall write the pipe of its label as `\|`. (US-4)
- AC-20: When text is typed after a picked Markdown link on the Visual tab, the text shall not be part of the link. (US-3)
- AC-21: When an item is picked, Undo shall bring back what was typed. (US-3)

### Leaving the list

- AC-22: When the user presses Escape, the list shall close with the text and the edit unchanged, and stay closed until another `[` is typed. (US-5)
- AC-23: When the user types `]`, `#` or `|`, or nothing matches, the list shall close and leave the text. (US-5)
- AC-24: When the cursor leaves the letters after `[[`, the text loses the focus, or the line scrolls out of view, the list shall close. (US-5)
- AC-25: When the user presses Ctrl+Enter with the list open, the board shall save the text as typed. (US-5)
- AC-36: While the `@` list is open, the list of pages and tickets shall stay closed. (US-5)

### Data

- AC-26: When the pages and the tickets finish loading while the cursor is still behind the `[[` just typed, the board shall open the list. (US-1)
- AC-27: If the pages or the tickets cannot be loaded, then the list shall show the ones that did load, and typing shall go on. (US-1)
- AC-28: When a page or a ticket is added, renamed or removed while the list is open, the list shall change with it. (US-8)
- AC-35: While the user has not moved the highlight since the last letter typed, when items are added to the open list, the list shall highlight its first item. (US-3)

### Reach

- AC-29: While the list is open, the text shall name it with `aria-controls` and the highlighted item with `aria-activedescendant`, and the list shall be a listbox named "Pages and tickets" whose groups are named by their headings. (US-6)
- AC-30: When the number of matches changes, the board shall announce it, such as "3 pages and 1 ticket". (US-6)
- AC-31: The list shall stay inside the visible window and never cover the line being typed, with no sideways page scroll at 1440 px and at 390 px. (US-7)
- AC-32: The Keyboard shortcuts window shall list `[[` as "Link to a page or a ticket" under While writing. (US-9)
- AC-33: The linking page of the guide shall say that typing `[[` opens the list and what each pick writes. (US-9)
- AC-34: The `@` list shall behave as it did before. (US-1)

## Design

### What is typed, the place and the keys

The part of `useMarkdownEditorMentions` that both lists need becomes one composable, which each list calls with its own rule for what opens it, its items and the text a pick writes. The editor offers a key to each list, and the open one takes it. The placement stays in `useMarkdownEditorMentionPlace`, renamed for both lists, with each list's height as an argument: 232 px for `@` and 264 px for `[[`.

### Pages and tickets

`useWikiPages` already shares the list of pages and reloads it on live updates. The titles of every ticket are loaded inside `useWikiLinkRender`; they become a composable of their own that the list and the drawn links share. Both load on the first `[[`.

### The text of a pick

For a page, the first of these that opens it wins: its title, its file name with the title as label, and a Markdown link. `useWikiLinkResolver` answers what a name opens from the page being written, so a name taken by a ticket's code or by another page is caught by the same check. The editor gets the path of the file it edits as a prop, which the relative address is made from. On the Markdown tab the text is written as source, so brackets and other Markdown characters in the title of a Markdown link are escaped there; the Visual tab's writer does it itself.

### Proven before the build

Run on 2026-12-31 with the pinned TipTap: a relative link with escaped characters in its address and its text saves as written in a paragraph, a heading, bold text and a table cell; the pipe of a label is saved as `\|` in a table cell; and a double-bracket link inside another link's text is saved as plain text, which is the reason for AC-3.

### Tests

The rules for matching, ordering and the text of a pick are pure and easy to get wrong, so they get one unit test file. The rest is checked in Chrome.

The server, the CLI, MCP and the API do not change.

## Verification Plan

### VP-1: Open and narrow (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11)
- **Preconditions:** a served scratch board with nested wiki pages, two of them sharing a file name in different folders, a sidebar and a footer, more than 50 tickets, and Chrome on a wiki page.
- **Expectations:** the list behaves the same on both tabs, in a wiki page, a description and a comment.
- **Verified when:** the rows, their order and their headings match the criteria for `[[`, `[[comp` and a ticket's code, and no list opened in code, after `!` or `\`, or in a link's text.

### VP-2: Pick (covers AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-20, AC-21)
- **Preconditions:** the same board, with a page whose title is its file name in words, one whose title differs, and the pair that shares a file name.
- **Expectations:** each pick writes the form its criterion names, and one Undo brings back what was typed.
- **Verified when:** the saved files hold the expected text from both tabs, a table row included, and each saved link opens the page or the ticket that was picked.

### VP-3: Leave the list (covers AC-22, AC-23, AC-24, AC-25, AC-36)
- **Preconditions:** an open edit with the list open.
- **Expectations:** the list closes and nothing typed is lost.
- **Verified when:** one Escape keeps the edit open and a second one cancels it, `[[Name#heading|label]]` can be typed to its end by hand, and Ctrl+Enter saves the text as typed.

### VP-4: Data (covers AC-26, AC-27, AC-28, AC-35)
- **Preconditions:** the same board, with the requests for pages and tickets slowed or refused in the browser, and a second terminal.
- **Expectations:** the list opens late or in part, and follows changes on disk.
- **Verified when:** a slowed load opens the list with no further key, pages that arrive after the tickets leave the highlight on the first page, a refused one leaves typing alone, and a page or a ticket made and removed in the terminal appears in the open list and goes away.

### VP-5: Reach (covers AC-29, AC-30, AC-31, AC-32, AC-33, AC-34)
- **Preconditions:** the same board at 1440 px and at 390 px in the four themes, with the visible window shortened as a phone's keyboard does, and a team of several members.
- **Expectations:** the list stays in view beside the line, assistive technology is told of it, and `@` works as before.
- **Verified when:** the list's box is inside the visible window at both widths, the attributes, the names and the announcement are present, the shortcuts window and the guide have their text, and the `@` list opens, narrows, picks, undoes and closes on both tabs.

## Amendments

- 2026-12-31, review: AC-35 added. When the tickets loaded before the pages, the highlight stayed on a ticket in the middle of the list, and Enter picked it.
- 2026-12-31, review: AC-36 added. Typing `[[@` could open both lists at one place, and closing one took the names for assistive technology off the other.
