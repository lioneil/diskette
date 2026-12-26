# Search the keyboard shortcuts

The Keyboard shortcuts dialog gets a search field above its list, a wider dialog, and its groups in columns. The ticket's Feature checklist holds the details; this spec states the bar and what the build settled.

## Decisions

- **Three columns in a 1080 px dialog.** The ticket guessed about 760 px. The drawer group alone is 17 rows, so two columns need more height than a 900 px window has. A narrower window takes two columns, then one.
- **`Columns` is a new layout primitive in `components/containers/`.** `Grid` lines blocks up in rows and leaves a gap under each short one. The ticket wants the primitive in `codrasil/coding` as well; that is another repository, and the user decides on it.
- **The dialog keeps its height while a search is typed.** The dialog is centered, so a shorter list would move the field under the reader's eyes.
- **Keys match by name.** "ctrl+p" and "shift p" find a chord, and "escape", "arrow", "control" and "command" find keys whose cap shows a symbol or a short form. A key matches from its start, and every word of the search has to name a part of the row's shortcut. The words between caps (then, to, or) count only when typed in full, and a search of those words alone matches no keys. The caps that match are marked, as the text is.
- **Escape clears the field first.** The dialog's own Escape runs before the field sees the key, so it now passes over a clearable search field that holds text, its clear button included, as it does over an open menu.
- **No static mockup came before the build.** The user asked for the ticket to be built and reviews the result in the pull request.

## User Stories

**US-1. As someone who uses the board with the keyboard**, _I want to search the shortcuts and see every group at once_, **so that** _I find the key I need without scrolling_. Where: this ticket.

## Acceptance Criteria

- AC-1: When the dialog opens at 1440 by 900 px, the search field shall have the focus, the groups shall be in columns with none split, and the full list shall not scroll. (US-1)
- AC-2: While the field holds text, the dialog shall list only the rows whose label holds it or whose keys it names, hide each group with no such row, and mark the matching text and keys. (US-1)
- AC-3: If nothing matches, then the dialog shall show `No shortcut matches “TEXT”.` with the text typed. (US-1)
- AC-4: When typing pauses, a screen reader shall hear the number of matches, or that there is none. (US-1)
- AC-5: When Escape is pressed while the field holds text, the field shall clear and keep the focus; when the field is empty, Escape shall close the dialog and leave an open ticket drawer open. (US-1)
- AC-6: At 390 px the dialog shall be the bottom sheet, with the field fixed above one column and no sideways scroll. (US-1)
- AC-7: The list and the search shall hold only the shortcuts the viewer can use, as `visibleGroups` gives them. (US-1)
- AC-8: While text is typed, the dialog shall keep its size and place. (US-1)

## Verification Plan

### VP-1: The dialog and its search (covers AC-1 to AC-8)

- **Preconditions:** a board, and a ticket open in the drawer for AC-5.
- **Expectations:** each criterion holds in the browser, in the four themes and at 390 px.
- **Verified when:** the rows, the marks, the focused element, the dialog's box and the announcement match.

## Amendments
