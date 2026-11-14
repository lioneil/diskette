---
title: Create a ticket from the Planning page without leaving the page
type: bug
priority: Medium
reporter: lioneil
labels: [web]
points: 2
created: 2026-11-02T13:19:34+08:00
updated: 2026-11-14T15:24:48+08:00
links: {relates: [DEV-0052, DEV-0036]}
sprint: SPRINT-0004
rank: 18348
resolved: 2026-11-14T15:24:48+08:00
---

Pressing C on the Planning page opens New ticket, and after Create the app goes to `/board/<code>`, so the user leaves the page they were planning on. Found by the review of the Planning page on 2026-11-02.

### Steps to Reproduce

1. In a scratch copy of a project that has SPRINT-0003 planned, run `diskette serve --port 7759` and open http://localhost:7759/planning.
2. Press C, type a title and press Create.

### Expected Result

The ticket is created and the Planning page stays open, with the ticket's drawer over it.

### Actual Result

The app navigates to `/board/<code>` and the Planning page is gone.

### Environment

Diskette web board on main at `96d4e83`, Chrome.

### Severity / Impact

Anyone who creates tickets while planning loses their place each time. Workaround: press Back after each create.

### Additional Information

- Where: `web/src/composables/useShortcutTable.js:19` (the `c` row), `web/src/composables/useShortcuts.js:51-55`, `web/src/composables/useNewTicket.js:99`.
- Suspected cause: `useNewTicket` opens the created ticket on the board route regardless of the current view.
- Expected fix: open the new ticket through `useTicketRoute().open(code)` so the drawer opens over the current page, or return `false` from `newTicket` on the Planning view.
- Related: DEV-0052, DEV-0036 (the C shortcut came from it).
