# Mention a teammate from a dropdown

Someone who writes a comment or a description on the board types `@` and picks a member of the team from a list. A handle on the team then reads in the link color. The ticket's Feature checklist holds the details, and this spec states the bar.

## Decisions

- **One list of our own serves both tabs.** The option rejected is TipTap's mention add-on, which covers the Visual tab only and would leave the Markdown tab to a second version.
- **Each member is on one line,** with the name before the handle. The user approved it on 2026-12-27.
- **On a phone the list opens at the cursor,** above the keyboard. A full-width list above the keyboard would cover a line typed low on the screen. The user approved it on 2026-12-27.
- **A handle on the team reads in the link color,** in the Visual tab and in saved text. The user asked for it on 2026-12-27. It is color only: it has no underline, and pressing it does nothing. The Markdown tab stays plain, because a text field cannot color single words.
- **The color follows the server's rule for a mention.** `mentionPattern` and `stripCode` in `internal/domain/comments.go` decide what the server reads as a mention, and the board colors the same handles.
- **The list opens in fewer places than the server reads a mention.** It needs the start of a line, a space or an opening bracket before `@`, so it does not open while a path or an address is typed.
- **On the Markdown tab, a backtick with no partner yet counts as code** until the paragraph ends. The person is most likely typing code, and the closing backtick comes last.

## User Stories

**US-1. As someone writing on the board**, _I want a list of the team to open when I type `@`_, **so that** _I can name a member without knowing the handle_. Where: this ticket.

**US-2. As someone in a large team**, _I want to type a few letters of a name or a handle_, **so that** _I find the member quickly_. Where: this ticket.

**US-3. As someone who found the member**, _I want to pick with the keyboard, the mouse or a finger_, **so that** _I go on typing_. Where: this ticket.

**US-4. As someone who wants a plain `@`**, _I want to close the list and keep my text_, **so that** _it is not in my way_. Where: this ticket.

**US-5. As a writer or a reader**, _I want a handle on the team to stand out_, **so that** _I see who is named, and a mistyped handle shows_. Where: this ticket.

**US-6. As someone who uses a screen reader**, _I want to hear the list and the chosen member_, **so that** _I can use it too_. Where: this ticket.

**US-7. As someone on a phone**, _I want the list above the keyboard_, **so that** _I can see and press a member_. Where: this ticket.

**US-8. As an agent or a script**, _I want to write `@handle`_, **so that** _I can name a member_. Where: exists: `mentions` in `internal/domain/comments.go`.

## Acceptance Criteria

### The list

- AC-1: When the user types `@` at the start of a line, after a space or after an opening bracket, the board shall open the list of the team's members at the cursor, on the Visual tab and on the Markdown tab. (US-1)
- AC-2: The list shall show each member's avatar, name and handle on one line, and "Agent" on an agent. (US-1)
- AC-3: While the cursor is in a code span, a code block or an email address, the list shall stay closed. (US-1)
- AC-4: When the user types letters after `@`, the list shall keep the members whose name or handle contains them, in any case, with the matching letters in bold. (US-2)
- AC-5: When no member matches, the list shall close, and it shall open again when a member matches. (US-2)
- AC-6: When the user presses Up or Down, the list shall highlight the previous or the next member, and go round at the ends. (US-3)
- AC-7: When the user presses Enter or Tab, or presses a member, the board shall replace `@` and the letters after it with that member's `@handle` and a space, with the cursor behind it. Letters behind the cursor shall stay. (US-3)
- AC-8: When a member is picked, Undo shall bring back what was typed. (US-3)
- AC-9: When the user presses Escape, the list shall close with the text and the edit unchanged, and stay closed until another `@` is typed. (US-4)
- AC-10: When the cursor leaves the letters after `@`, the text loses the focus, or the line scrolls out of view, the list shall close. (US-4)
- AC-11: When the user presses Ctrl+Enter with the list open, the board shall save the text as typed. (US-4)

### The color

- AC-12: The board shall show `@handle` in the link color when the handle is on the team, in the Visual tab as it is typed and in saved descriptions and comments. (US-5)
- AC-13: The board shall leave plain a handle that is not on the team, one in code and one in an email address. (US-5)
- AC-14: The saved text shall hold plain `@handle`. (US-5, US-8)

### Reach

- AC-15: While the list is open, the text shall name it with `aria-controls` and the highlighted member with `aria-activedescendant`, and the list shall be a listbox named "Team members". (US-6)
- AC-16: When the number of matches changes, the board shall announce it, such as "3 team members". (US-6)
- AC-17: The list shall stay inside the visible window and never cover the line being typed, with no sideways page scroll at 1440 px and at 390 px. (US-7)
- AC-18: The Keyboard shortcuts modal shall list `@` as "Mention a team member" under While writing. (US-1)

## Design

The composables and parts are in the plan. The server, the CLI, MCP and the API do not change.

## Verification Plan

### VP-1: Open, narrow and pick (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-14)
- **Preconditions:** a served scratch board with a team of seven, two of them agents, and Chrome on a ticket.
- **Expectations:** the list behaves the same on both tabs, in a comment and in the description.
- **Verified when:** the saved files hold the picked `@handle` as plain text, and no list opened in code or in an address.

### VP-2: Leave the list (covers AC-9, AC-10, AC-11)
- **Preconditions:** an open edit with the list open.
- **Expectations:** the list closes and nothing typed is lost.
- **Verified when:** one Escape keeps the edit open, a second one cancels it, and Ctrl+Enter saves the text as typed.

### VP-3: Color (covers AC-12, AC-13)
- **Preconditions:** a description and a comment with a handle on the team, one that is not, one in code and an email address.
- **Expectations:** only the handle on the team has the link's color.
- **Verified when:** the computed colors match the link color in the four themes, in the editor and after saving.

### VP-4: Reach (covers AC-15, AC-16, AC-17, AC-18)
- **Preconditions:** the same board at 1440 px and at 390 px, with the visible window shortened as a phone's keyboard does.
- **Expectations:** the list stays in view beside the line, and assistive technology is told of it.
- **Verified when:** the list's box is inside the visible window at both widths, the attributes and the announcement are present, and the modal has the row.

## Amendments

- 2026-12-27, review: AC-7 changed: letters behind the cursor stay. Taking them too would remove the next word when `@` is typed right in front of it.
- 2026-12-27, review: AC-10 changed: the list also closes when its line scrolls out of view. It stayed on screen with nothing to point at.
- 2026-12-27, review: known limit of AC-12 recorded. A handle on the team written as `_@ada_` is colored in saved text, but the server reads no mention there.
