# Show a ticket's history in a History tab

**Goal:** the ticket drawer shows the history on a tab beside Comments, and the CLI, the API and MCP return it on request.

**Architecture:** `domain.History` reads a code's entries with `store.ReadHistory` and turns them into `api.HistoryEntry`. The board loads them from their own route through `useTicketHistory`, again on each live update of the open ticket. The Comments section of `ItemDetail` becomes `TicketActivity`, which holds the tabs and both panels.

**Tech stack:** Go, Vue 3. No new dependency.

## Global constraints

- The approved look is `progress/mockup/index.html` with (a) in each choice. Its data is made up, and an agent's avatar is the board's bot icon.
- The answer has exactly the shape in the spec's "The answer".
- The initial JavaScript budget is 150 KB and only 286 bytes of it are free, so the drawer's code stays in the chunks it is in today.
- No ticket codes or process words in source, tests or source commits. Commit subjects are imperative Conventional Commits with no body, no trailer and no attribution.
- No em or en dashes. `tdd: off`.
- Never run a build of this branch inside this repository.

## Code grounding

- Create: `internal/domain/history_read.go`: `History`, from entries to `api.HistoryEntry`.
  - Reuse: `store.ReadHistory`, `store.HistoryFields`, `s.Get`, `s.warnOnce`. The recorder in `internal/domain/history.go` is another concern, so reading has its own file.
- Modify: `internal/api/api.go`: `HistoryEntry` and `HistoryChange`, and `History []HistoryEntry` with `omitempty` on `Detail`.
- Modify: `internal/cli/show.go`: the `--history` flag and `writeHistory`, which mirrors `writeComments`.
- Modify: `internal/httpserver/server.go`, `api.go`: the route, through `s.read` as `ticket` does. `events.go` `folder` and `refresh`: the modification time of the code's history folder is part of what a refresh compares, because an entry can be written after the ticket's folder was last seen.
- Modify: `internal/mcpserver/tools.go` `ticketGet`, `server.go`: its own input with `history`, and the tool's description.
- Create: `web/src/components/ticket/TicketActivity.vue`: the section with its tabs, the sorter and the two panels, taken out of `ItemDetail.vue`.
  - Reuse: `Block`, `Flex`, `Button` `unstyled`, `CommentSorter`, `TicketComments`, `useDrawerCollapse` with the existing `comments` key, so a saved choice holds. `SectionHeader` is one button with one title, so it cannot hold tabs.
  - Tier and composition: container.
- Create: `web/src/components/ticket/TicketActivityTabs.vue`: the tablist. `MarkdownEditorTabs` has icons, a box and the editor's own state, so only its keyboard handling is mirrored.
- Create: `web/src/components/ticket/TicketHistory.vue`: the list, the skeleton, the error with Retry and the note.
  - Reuse: `List` with `tag="ol"`, `SkeletonLines`, `Banner` with `inset` and its `actions` slot, `Button`, `useRetryButton`, `CliHint` or `EmptyMessage` for the note, whichever matches the mockup.
- Create: `web/src/components/ticket/TicketHistoryEntry.vue`: one entry. `Grid` as `CommentItem.vue` uses it, `RelativeTime`.
- Create: `web/src/components/ticket/TicketHistoryAvatar.vue`: `Avatar`, or the pencil mark for an unknown author. `Avatar`'s placeholder is titled Unassigned, which would be wrong here.
- Create: `web/src/components/ticket/TicketHistoryChange.vue` and `TicketHistoryValue.vue`: one changed field, and one value with `PriorityMark`, `StatusDot` with `columnDot` and `columnTitle` from `useBoard`, `formatDay`, or plain text. The "to" for a screen reader is `VisuallyHidden`.
  - Icons: `IconPencil` exists. The arrow is Lucide's `arrow-right`, as a new `IconArrowRight.vue`.
- Create: `web/src/composables/useTicketActivity.js`: the chosen tab, at module level because it stays from one ticket to the next, and the keys, as `useMarkdownEditorTabs` handles them.
- Create: `web/src/composables/useTicketHistory.js`: the load, mirroring `useTicket`: a late answer is dropped, a failed refetch keeps what is shown, and it loads again on `useLiveUpdates().refreshed`.
- Create: `web/src/composables/useTicketHistoryEntry.js`: an entry's words, from its action, its fields and its author.
- Modify: `web/src/api/tickets.js`: `getTicketHistory` and its typedefs.
- Modify: `web/src/components/ticket/ItemDetail.vue`: the comments section becomes `TicketActivity`.
- Modify: `web/src/composables/useOutline.js`: a jump to a heading in the comments chooses Comments first, and the headings of a hidden panel are treated as those of a collapsed section are.
- Classes: named after their component in whole words, each searched in `web/src` first.
- Storage: none new.
- Tests: `internal/domain/history_test.go` gets one case for `History`, since all three answers come from it. `internal/mcpserver/server_test.go` compares tools with the CLI, and gets the new argument. The board gets no test, since a table of words is none of the cases under Testing effort.
- Documentation: `diskette show --help`, `docs/wiki/guide/commands.md`, the ticket files page's History section, the AI agents page, and the guide's page on the drawer if there is one.
- Layers: the CLI, the API, MCP and the board all change, and `domain.History` is their one source.

## Words

| Entry | What was done | Lines |
|---|---|---|
| `create` | created the ticket | none |
| `move` | moved the ticket | Status |
| `document` | added a document | Document, its kind with a capital |
| `renumber` | gave the ticket a new code | Code, then any other field |
| `edit` of one field | changed the title, the type, the priority, the assignee, the reporter, the labels, the points, the due date, the epic, the sprint, the links; edited the description | that field |
| `edit` of several fields | changed 3 fields | each field |
| no `by` and no `via`, no `create` | edited the file by hand | each field |

The names on the lines are Code, Status, Title, Type, Priority, Assignee, Reporter, Labels, Points, Due date, Epic, Sprint, Blocks, Relates to, Duplicates and Description. A section with an empty name reads "Text before the first heading". `via` reads Board, CLI or MCP.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-3, AC-5, AC-6, AC-8, AC-10 to AC-12 | VP-1, VP-3 | Task 2, guide steps 1 to 5 |
| US-2 | AC-7 | VP-1 | Task 2, guide step 4 |
| US-3 | AC-9 | VP-2 | Task 1 and 2, guide steps 3 and 4 |
| US-4 | AC-4, AC-12, AC-13 | VP-3 | Task 2, guide step 6 |
| US-5 | AC-14 to AC-17 | VP-4 | Task 1, `internal/domain/history_test.go`, `internal/mcpserver/server_test.go` |

## Phase 1: read and show the history

### Task 1: return the history

**Kind:** core (three answers come from one function)
**Breaking cases:** a ticket with no history files (targets an empty tab); an entry written by another process after the ticket's folder was seen (targets a tab that stays one entry behind)

**Interfaces:**

```go
type HistoryChange struct {
	Field    string   `json:"field"`
	From     any      `json:"from,omitempty"`
	To       any      `json:"to,omitempty"`
	Sections []string `json:"sections,omitempty"`
}
type HistoryEntry struct {
	At       string          `json:"at"`
	By       string          `json:"by,omitempty"`
	Via      string          `json:"via,omitempty"`
	Action   string          `json:"action"`
	Document string          `json:"document,omitempty"`
	Changes  []HistoryChange `json:"changes"`
}
func (s *Service) History(code string) ([]api.HistoryEntry, error)
```

`omitempty` on an `any` leaves out only nil, so an empty string and an empty list are returned, as the spec's example shows.

- [x] **Step 1:** Add the types, `History` and its test.
- [x] **Step 2:** Add the CLI flag, the route, the MCP argument and the live update.
- [x] **Step 3:** Update the help text and the wiki pages, and commit.

### Task 2: show it in the drawer

**Kind:** peripheral
**Breaking cases:** a very long title as the old and the new value at 390 px (targets a sideways scroll); an outline link to a comment's heading while History is chosen (targets a jump to a hidden panel); following a link to another ticket while the first history still loads (targets the wrong ticket's entries)

- [x] **Step 1:** Take the comments section out of `ItemDetail` into `TicketActivity`, with the tabs.
- [x] **Step 2:** Add the history's request, list, entry, change and value, and the states.
- [x] **Step 3:** Commit.

### Testing

- [x] **Unit** · `History`.
- [x] **Feature** · `internal/mcpserver/server_test.go`: the tool's answer equals the CLI's.
- [x] **Verification** · Spec VP-1 to VP-4. Checked in Chrome and with the real binary on 2026-12-28, by the build, the review and a second drive of the guide after the fixes.

##### Manual *(covers VP-1 to VP-4)*

The User Testing Guide's steps, and the checks of VP-3 and VP-4 with a script.

## User Testing Guide

*Rehearsed 2026-12-28: driven once, 3 steps corrected and re-driven. Driven again in full after the review's fixes, with no step to correct.*

*Needs you: nothing.*

**Setup, already run.** The project is in `/tmp/claude-1000/s/804230398688/scratchpad/history-tab/project`, with the built binary beside it. To start over, stop the board and run:

```
/tmp/claude-1000/s/804230398688/scratchpad/history-tab/setup.sh
```

Every command below runs in a terminal that was prepared like this:

```
cd /tmp/claude-1000/s/804230398688/scratchpad/history-tab/project
export XDG_CONFIG_HOME=/tmp/claude-1000/s/804230398688/scratchpad/history-tab/config
```

1. Start the board and leave it running. Stop it with Ctrl+C when you are done.

   ```
   ../diskette serve --port 7795
   ```

   Expected: it prints `serving Inkwell at http://localhost:7795` and keeps running.

2. Open `http://127.0.0.1:7795/board/INK-0001`, scroll to the bottom of the ticket and click **History**.

   Expected: the drawer showed **Comments 2** chosen before the click. Now **History 8** is chosen and lists eight entries, newest first:

   ```
   Unknown author edited the file by hand (pencil mark), Description: Notes
   ada changed the title, CLI: Save orders to Let customers save an unfinished order
   ada added a document, CLI: Spec
   ada moved the ticket, CLI: Todo to In progress
   ada moved the ticket, CLI: Backlog to Todo
   claude changed 3 fields, MCP: Labels None to orders, web; Points None to 5; Due date None to Jan 15, 2027
   ada changed the priority, Board: Medium to High
   ada created the ticket, CLI
   ```

   Pointing at a time, such as "just now", shows the full date.

3. Press Escape to close the ticket, then click the **INK-0002** card in the Backlog column and scroll to the bottom.

   Expected: **History** is still chosen, with a count of 1: "ada created the ticket 3 months ago", and under it "Earlier changes were not recorded."

4. Press Escape, click the **INK-0001** card and scroll to the History list. Then in a second prepared terminal run:

   ```
   ../diskette move INK-0001 review
   ```

   Expected: within two seconds, with no reload, **History 9** and a new first entry: "ada moved the ticket", CLI, Status In progress to Review.

5. Edit the ticket's file by hand while the drawer stays open:

   ```
   printf '\nThe shop emails a reminder after a week.\n' >> docs/dev/review/INK-0001/INK-0001-ticket-save-orders.md
   ```

   Expected: within two seconds **History 10**, and the first entry is "Unknown author edited the file by hand", Description Notes.

6. Make the history unreadable, then reload the page in the browser and click **History**.

   ```
   chmod 000 .diskette/history/INK-0001
   ```

   Expected: a red box with "The history could not be loaded.", a reason that ends in "permission denied", and a **Retry** button. The rest of the ticket shows as usual. Now run the command below and click **Retry**: the entries come back.

   ```
   chmod 755 .diskette/history/INK-0001
   ```

7. Click the **Comments** tab once, then use only the keyboard: press Right, Left, End and Home, then End, Tab and Shift+Tab, then Shift+Tab and Enter twice.

   Expected: the arrows, Home and End choose a tab and the focus stays on the tabs. After End, Tab puts a focus ring around the history list and Shift+Tab goes back to **History**. The next Shift+Tab reaches the arrow before the tabs, and Enter collapses and expands the section.

8. Ask for the same history in the terminal and from the API:

   ```
   ../diskette show INK-0001 --history
   curl -s http://127.0.0.1:7795/api/v1/tickets/INK-0001/history
   ../diskette show INK-0001
   ```

   Expected: the first prints the ten entries after the comments, oldest first. The second returns the same ten as a JSON array. The third prints no History.
