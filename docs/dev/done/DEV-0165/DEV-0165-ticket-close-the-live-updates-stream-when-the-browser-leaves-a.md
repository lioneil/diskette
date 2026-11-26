---
title: Close the live-updates stream when the browser leaves a board page
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-17T10:53:33+08:00
updated: 2026-11-26T10:36:30+08:00
sprint: SPRINT-0006
rank: 158720
resolved: 2026-11-26T10:36:30+08:00
---

### Description

A board page left by a full page load keeps its live-updates stream (`GET /api/v1/events`) open while Chrome keeps the page in its back-forward cache. `diskette serve` answers over HTTP/1.1, where Chrome allows six connections per host, so after a few board pages are left behind in one tab, the next page's API requests wait for a free connection and the page shows its loading skeleton with no tickets. Found during DEV-0114's guide rehearsal and confirmed by the user on 2026-11-17.

### Steps to reproduce

1. In a scratch project with a ticket (`git init`, `diskette init --key ABC`, `diskette new "One"`), run `diskette serve` and open http://127.0.0.1:7777/ in Chrome, with the back-forward cache on (the default).
2. In the same tab, type http://127.0.0.1:7777/planning in the address bar and press Enter, then http://127.0.0.1:7777/, and keep alternating for seven loads, so each load is a full page load and the page before it enters the back-forward cache.
3. Watch the board on each load.

### Current result

After a few loads the page shows its loading skeleton and no tickets, and its ticket requests wait until Chrome drops a page from the cache. In the rehearsal (headless Chrome over CDP) six loads in a row drew the skeleton and 0 tickets, then a ticket request took 856 ms. With the back-forward cache disabled, eight of eight loads drew in under 25 ms.

### Expected result

Every board page load draws its tickets, however many board pages the tab has left behind. DEV-0004's spec states only that "The SPA keeps one `EventSource` open." and says nothing about leaving the page, so the fix amends it with a criterion such as: When the browser hides a board page, the board shall close its event stream, and when the page is shown again from the back-forward cache, the board shall open a fresh stream and reload the board, the sprints and the open ticket.

### Additional information

- Feature: DEV-0004 (web board: serve, the JSON API, live updates and the read-only board), whose spec covers the event stream.
- Environment: main at `71210e3`, Chrome with the back-forward cache on, web board served by `diskette serve` over HTTP/1.1.
- Severity: Medium. Anyone who loads board pages by address in one tab, as the User Testing Guides ask, can use up the six connections; the board then shows its skeleton until Chrome evicts a cached page. Closing the tab frees its connections.
- Logs / screenshots: N/A; the timings above come from the rehearsal.
- Cause: `connect()` in `web/src/composables/useLiveUpdates.js` closes the previous `EventSource` only before opening a new one, and `start()` adds `visibilitychange`, `blur` and `focus` listeners with no `pagehide` or `pageshow` listener, so a page entering the back-forward cache keeps its stream open. The server's `events` handler in `internal/httpserver/server.go` returns once the request's context ends, so closing the stream in the browser frees the connection on both ends. `retry()` in `useLiveUpdates.js` already opens a fresh stream and reloads what was missed, which a `pageshow` event with `persisted` set can call.
- Not reproduced: several board tabs open at once keep one stream each and could use up the same six connections. Closing the stream on `pagehide` leaves that case as it is; it needs one stream shared across tabs.
