# Show a ticket's history in a History tab

The ticket drawer shows Comments and History as two tabs, and the CLI, the API and MCP return the same history on request. The entries are the files DEV-0034 writes. The ticket's Feature checklist holds the details, and this spec states the bar.

## Decisions

- **Underlined text tabs** take the place of the Comments heading. The user chose it on 2026-12-28 over boxed tabs.
- **The old and the new value are on their own line**, one line for each changed field. The user chose it on 2026-12-28 over one sentence.
- **Board, CLI or MCP is written beside the time.** The user chose it on 2026-12-28 over showing it in the tooltip.
- **The history is returned on request.** An agent reads a ticket often and its history seldom, so `ticket_get` and `diskette show` do not grow with each change. The board asks for it in its own request, so a failed history never hides the ticket.
- **The drawer opens on Comments.** The chosen tab stays while the page is open and is not stored.
- **Newest first on the board**, with no sorting. The CLI, the API and MCP return the oldest first, as they do with comments.

## The answer

`GET /api/v1/tickets/{code}/history` returns an array. `diskette show CODE --history --json` and `ticket_get` with `history: true` return the ticket with the same array under `history`.

```json
[
  {"at": "2026-12-28T09:14:02.511+08:00", "by": "ada", "action": "create", "changes": []},
  {"at": "2026-12-28T09:20:45.032+08:00", "by": "claude", "via": "mcp", "action": "edit", "changes": [
    {"field": "priority", "from": "Medium", "to": "High"},
    {"field": "labels", "from": ["web"], "to": ["web", "api"]},
    {"field": "points", "from": "", "to": 5},
    {"field": "body", "sections": ["Acceptance Criteria", ""]}
  ]},
  {"at": "2026-12-28T09:31:10.700+08:00", "by": "ada", "via": "cli", "action": "document", "document": "spec", "changes": []}
]
```

`by` and `via` are left out when they are not known. The changes are in the order of `store.HistoryFields`. `sections` names the changed sections, sorted, with an empty name for the text before the first heading. The fingerprints and the values of a `create` entry are not returned.

## User Stories

**US-1. As someone reading a ticket**, _I want to see every edit and move with who made it and when_, **so that** _I can see how the ticket reached its current state_. Where: this ticket.

**US-2. As someone who edits files by hand**, _I want those changes shown as such_, **so that** _nobody takes them for someone else's_. Where: this ticket.

**US-3. As someone watching a ticket**, _I want new entries to appear by themselves_, **so that** _I need not reload_. Where: this ticket.

**US-4. As someone who uses the keyboard or a screen reader**, _I want to reach both tabs and hear each entry_, **so that** _I can read the history without a mouse_. Where: this ticket.

**US-5. As an agent or a terminal user**, _I want to ask for a ticket's history_, **so that** _I can pick up the work with its past_. Where: this ticket.

## Acceptance Criteria

### The tabs

- AC-1: The drawer shall show the tabs Comments and History in place of the Comments heading, each with its count, and open on Comments. (US-1)
- AC-2: The arrow beside the tabs shall collapse and expand the section, and the choice shall be kept as the Comments choice is today. Picking a tab shall expand it. (US-1)
- AC-3: While Comments is chosen, the section shall work as it does today, the sorter and the outline's links to a comment's headings included. An outline link to a comment shall choose Comments first. (US-1)
- AC-4: The tabs shall be a `tablist` with one Tab stop. Left, Right, Home and End shall choose a tab and keep the focus on it, and each `tabpanel` shall be labelled by its tab. (US-4)

### The entries

- AC-5: History shall list the entries newest first, each with the avatar, the handle, what was done, the relative time with the full date as its tooltip, and Board, CLI or MCP. (US-1)
- AC-6: Each changed field shall have a line with its name, the old value and the new one, with the priority's mark, the status's dot and title, and the date format the drawer uses. A missing value shall read "None", and a changed description shall name its sections. (US-1)
- AC-7: An entry with no `by` shall show a pencil mark and "Unknown author", and one with neither `by` nor `via` that is no `create` entry shall say that the file was edited by hand. (US-2)
- AC-8: A ticket whose first entry has no `via` shall show "Earlier changes were not recorded." under the list. A ticket with no history files shall have one `create` entry, from its `created` time and its reporter. (US-1)
- AC-9: When the ticket changes on disk, or an entry is added to or removed from its history, the entries and the count shall update with no reload, and the drawer shall keep its scroll position. (US-3)
- AC-10: When the history cannot be loaded, the tab shall show "The history could not be loaded.", the reason, and a Retry button that loads it again. A failed refresh shall keep the entries on screen. (US-1)
- AC-11: While the history loads for the first time, the tab shall show a loading skeleton. (US-1)
- AC-12: A long value shall wrap in its row, with no sideways page scroll at 1440 px or 390 px, and every text shall meet a contrast of 4.5:1 in the four themes. (US-1, US-4)
- AC-13: A screen reader shall read the old and the new value with "to" between them. (US-4)

### CLI, API and MCP

- AC-14: `diskette show CODE --history` shall print the entries after the comments, `--json` shall add them under `history`, and without the flag the output shall be what it is today. (US-5)
- AC-15: `GET /api/v1/tickets/{code}/history` shall return the array, and 404 for a code that does not exist. (US-5)
- AC-16: `ticket_get` with `history: true` shall return what `show --history --json` prints. (US-5)
- AC-17: A history file that cannot be read shall be left out, as DEV-0034 does. A value of an unexpected type shall be returned as text, so that one entry never hides the others. (US-5)

## Verification Plan

### VP-1: The tab (covers AC-1 to AC-3, AC-5 to AC-8, AC-10, AC-11)
- **Preconditions:** a served scratch board with a ticket changed through the board, the CLI, MCP and by hand, and one with no history files.
- **Expectations:** the drawer matches the approved mockup with (a) in each choice.
- **Verified when:** every kind of entry, the note, the skeleton, the failed load and its Retry were seen in a browser.

### VP-2: Live updates (covers AC-9)
- **Preconditions:** the drawer open on History, scrolled down.
- **Expectations:** a change from the CLI and a hand edit appear by themselves.
- **Verified when:** both entries appear within two seconds, the count rises and the scroll position holds.

### VP-3: Keyboard, screen reader and themes (covers AC-4, AC-12, AC-13)
- **Preconditions:** the same board at 1440 px and at 390 px, with no mouse.
- **Expectations:** both tabs and every entry are reached and read.
- **Verified when:** the roles, ids and accessible text match, the contrast is measured in the four themes, and nothing scrolls sideways.

### VP-4: CLI, API and MCP (covers AC-14 to AC-17)
- **Preconditions:** the same project.
- **Expectations:** the three return the same entries.
- **Verified when:** their answers are equal, and `show` without the flag is byte for byte what the released version prints.

## Amendments

- 2026-12-28, implementation: the comment sorter stays beside the tabs while the section is collapsed, as it does today (AC-3). The mockup hides it.
- 2026-12-28, implementation: a screen reader hears each entry's full date and time in place of the relative time, so that an entry reads as one sentence with its date, as the ticket's Feature checklist asks.
- 2026-12-28, implementation: the History panel is a Tab stop, so the keyboard reaches and scrolls a list that holds no control. The collapse arrow is named "Comments and history".
- 2026-12-28, implementation: Retry stays focusable while it works, and a load that succeeds while Retry has the focus moves the focus to the History panel.
- 2026-12-28, implementation: a ticket whose history files all fail to read answers with the `create` entry of a ticket with none (AC-8, AC-17).
- 2026-12-28, review: AC-9 changed from "the ticket or its history changes on disk" to a changed ticket or an added or removed entry. Diskette never rewrites an entry, and comparing one folder's time for each ticket is cheap.
- 2026-12-28, review: AC-17 also covers a value of an unexpected type, such as `.nan`, which left the whole answer empty.
- 2026-12-28, review: an entry whose time cannot be read shows no time. Before, it read "just now".
- 2026-12-28, review: the section keeps a heading for a screen reader, "Comments and history", as Links and Documents have theirs.
