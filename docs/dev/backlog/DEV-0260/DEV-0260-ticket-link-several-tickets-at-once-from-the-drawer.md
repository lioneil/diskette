---
title: Link several tickets at once from the drawer
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web, cli]
points: 5
created: 2026-12-21T23:57:31+08:00
updated: 2026-12-21T23:57:31+08:00
rank: 240640
---

### Goal

**As a writer linking a ticket to its related work**, _I want to pick several tickets in the Links section's Add link form and link them all in one step_, **so that** _a ticket that blocks or relates to many others is linked in one pass_.

### Need / Pain / Gain

The Add link form in the drawer's Links section writes one link per pick. `choose` in `useLinkPicker` (`web/src/composables/useLinkPicker.js`) calls `writes.link` for the one ticket picked and closes the form, and `begin` resets the kind to Blocks when the form opens again. Linking a ticket that blocks five others takes five rounds of Add, kind, search and pick. With several picks per round, the same five links take one.

### Business Value

A ticket gets all of its links in one pass, so fewer links are left out, and the Blocked by and Relates to rows in other tickets' drawers are complete sooner. Agents already link one ticket at a time from the CLI and MCP; the same batch there saves them a call per link.

### Feature checklist

#### Settings entry

None. Multi-pick is how the form works, with nothing to configure, and the Settings modal is unchanged.

#### Keyboard shortcut

None for opening the form: the Links section's Add button has no drawer key today, and this ticket adds none. Inside the form, Ctrl+Enter (Cmd+Enter on a Mac) in the search field links the picks, as Ctrl+Enter saves in the body editor (`useBodyEditor` in `web/src/composables/useBodyEditor.js`). The browser reserves no Ctrl+Enter in a text field. The Keyboard shortcuts modal lists no key inside a form, so it is unchanged.

#### Context menu entry

N/A: no context menu has a link item today (`TicketContextMenu.vue` has none), and the drawer's Links section is where links are made.

#### Keyboard navigation

- Add opens the form with focus in the search field, as today (`addLink` in `useDrawerAdd`).
- Up and Down move the highlight in the results, as `useListNavigation` does today.
- Enter toggles the highlighted ticket's pick. Focus and the search text stay, so a neighbouring result can be picked next, or a new search typed.
- Ctrl+Enter links every pick and closes the form. With no pick, Ctrl+Enter does nothing.
- Tab from the search field reaches each pick's remove button in order, then Cancel, then the Link button. Enter or Space on a pick's remove button drops it and moves focus to the next pick's remove button, or to the search field when none follows.
- Escape in the search field closes the form, drops every pick and returns focus to Add, as Cancel does today.
- After the links are written, focus returns to the Add button, as `focusAdd` does today.

#### Accessibility

- The results list keeps `role="listbox"` and gains `aria-multiselectable="true"`. Each option's `aria-selected` says whether it is picked; the highlight stays on the search field's `aria-activedescendant`, as today.
- Each picked row shows a ticked `Checkbox`, drawn as `DropMenuRow.vue` draws its check box: `aria-hidden`, inert and out of the Tab order, since the option's `aria-selected` gives the state.
- The picks are a group named "Tickets to link". Each pick's remove button is named "Remove DEV-0042 from the tickets to link".
- The Link button's accessible name counts the picks, "Link 3 tickets", and the button is disabled with no pick.
- A polite live region announces each toggle: "DEV-0042 picked, 3 tickets to link" or "DEV-0042 dropped, 2 tickets to link".
- The check box and the picks meet contrast in the light, dark, Retro Light and Retro Dark themes. Under reduced motion a pick appears and goes with no animation.

#### Components and styling

The form keeps its kind menu, search field, results list and Cancel button. What changes:

- Each result row shows a `Checkbox` before its `TicketLine`, ticked while the ticket is picked. A click on a row toggles its pick, where today it writes the link at once.
- The picks show as closable `Chip`s (`web/src/components/containers/Chip.vue`), one per ticket with its code, in a row between the search field and the results. A pick stays when the search text changes. Toggling the row again or the chip's close button drops it.
- The form's buttons move to a row of their own at the end of the form, right-aligned: Cancel, then the main action, Link, right-most. Link reads "Link" with no pick and counts them with picks: "Link 1 ticket", "Link 3 tickets".
- The kind menu applies to every pick. Changing the kind keeps the picks; a pick already linked with the new kind changes nothing when written, as `Service.Link` in `internal/domain/links.go` skips a link that exists.
- `useLinkPicker` holds the picks, a toggle for one and the write of all of them; `TicketLinks.vue` renders them. No new component is needed if `Chip` and `Checkbox` cover the picks and rows; the plan's code grounding confirms it.
- A static mockup of the form with no pick, with three picks, and at 390 px, in both themes, is approved before the build.

#### Responsive layout

At 1440 px the kind menu and the search field share the first row of the form, the picks wrap onto as many rows as they need, and the buttons end the form, right-aligned. At 390 px the drawer is full width and the same order holds; the picks wrap, the results list keeps its width, and nothing scrolls sideways.

#### Read-only board

A viewer with `can_write` false sees no Add button and no form, as today (`canWrite && writes` in `TicketLinks.vue`). The server refuses the batched link route with the same 403 it gives a single link today.

#### Empty, loading and error states

- No pick: the picks row is hidden and Link is disabled.
- No match for the search: "No ticket matches.", as today; the picks stay.
- Saving: Link is disabled and the form ignores toggles until the write answers.
- Success with one pick: "Linked DEV-0001 to DEV-0002", as today. With several: "Linked DEV-0001 to 3 tickets".
- Failure: every target is checked before any link is written, as `diskette sprint add` checks every code before any ticket changes. A refusal writes nothing, the error toast gives the server's message, which names the refused code, and the form stays open with every pick so the refused one can be dropped and the rest linked.

#### Live updates

Other browsers and the open drawer show the new links after one change to the ticket's file, as for a single link today. A ticket picked in the form that another browser or the CLI links with the same kind before Link is pressed changes nothing when written. A ticket picked in the form that is deleted before Link is pressed fails the check, and nothing is written.

#### CLI, MCP and API parity

- CLI: `diskette link` takes one or more target codes, checks every one before writing, and prints one line per link:

  ```
  diskette link DEV-0001 blocks DEV-0002 DEV-0003 DEV-0004
  DEV-0001 blocks DEV-0002
  DEV-0001 blocks DEV-0003
  DEV-0001 blocks DEV-0004
  ```

  With `--json` it prints the ticket's links, as today.

- API: `POST /api/v1/tickets/{code}/links` takes `targets`, a list of codes, and still takes `target` for one. The web board sends `targets`.
- MCP: `ticket_link` takes `targets` for adding several links. Removing keeps one `target`.
- Domain: `Service.Link` in `internal/domain/links.go` takes several targets, checks each as it checks one today, and writes the ticket's file once.

#### Bulk operations

This ticket is the bulk operation for links: several targets picked in one form, written in one request, all or none. Selecting several tickets on the board to link each of them to one ticket is out of scope.

#### Documentation

- The `Use` and `Long` text of `diskette link --help` in `internal/cli/link.go` name `CODE...` for the targets.
- The `ticket_link` tool's description in `internal/mcpserver/server.go` mentions `targets`.
- The README's command table row for `link` says it takes one or more tickets.

### Out of Scope

- Removing several links at once, from the drawer, `diskette unlink` or MCP.
- Linking several tickets selected on the board, the Planning page or the Tickets page to one ticket.
- A different kind per pick: one kind applies to the whole batch.
- A drawer key that opens the Add link form.

### Additional information

- Source: the user's request in chat on 2026-12-21.
- Design: a static mockup, made and approved before the build.
- Related: DEV-0048 (the Links section's inline Add button).
- Open questions: none.
