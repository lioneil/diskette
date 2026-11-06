---
title: A document kind made outside the board is missing from Add document until reload
type: bug
priority: Low
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
created: 2026-10-31T10:09:44+08:00
updated: 2026-10-31T10:09:48+08:00
rank: 55296
---

The board's Add document dialog suggests the document kinds from `meta.doc_kinds`, which the board loads once and only fetches again after the event stream reconnects. A new custom kind made from the CLI or by an agent therefore never appears among the suggestions until the page reloads, though the document itself shows on the card and in the drawer right away. The live updates that make documents appear are also untested for documents: the server's event test covers a comment file and the board has no test of `useLiveUpdates` at all. This ticket fixes the stale suggestions and adds those tests.

### Steps to Reproduce

1. Run `diskette serve` and open a ticket, for example [http://127.0.0.1:7700/board/DEV-0021](http://127.0.0.1:7700/board/DEV-0021).
2. In a terminal, run `diskette doc DEV-0044 research`.
3. In the browser, open DEV-0044 and click `Add document`.

### Expected Result

`research` is among the suggested kinds, since a ticket in the project now has a document of that kind.

### Actual Result

Expected from the code: the suggestions list only the kinds known when the page loaded, plus any added from this browser. `research` appears after a reload. To confirm in a browser.

### Environment

Web board on `main` at `9de32b4`, any browser.

### Severity / Impact

Low. A user who wants the new kind can still type it in the dialog's field. The missing tests are the larger risk: a change to the folder check in `internal/httpserver/events.go` or to the dispatch in `useLiveUpdates` could stop new documents from appearing live without any test failing.

### Additional Information

- Error: none.
- Where: `web/src/composables/useAddDocument.js` (the `kinds` list), `web/src/composables/useMeta.js` (`loadMeta` reuses the loaded meta), `web/src/composables/useBoard.js` (`loadBoard` fetches meta fresh only when asked), `web/src/composables/useLiveUpdates.js` (`dispatch` and `onEvent`), and `internal/httpserver/events.go` (`refresh` and `fingerprint`).
- Suspected cause: a live event reloads the tickets but keeps the cached meta, so `doc_kinds` never refreshes. Fetching meta again when an event arrives, or loading the kinds when the dialog opens, should fix it.
- Tests to add, beside the fix:
  - `TestEventsAnnounceEditsCommentsAndOtherWriters` in `internal/httpserver/events_test.go`, or a sibling test: a document written into the ticket's folder, a document of a local kind in its own subfolder, and a document edited in place each announce the ticket as `updated`.
  - A Vitest test for `useLiveUpdates`: every event reloads the board, an event for the open ticket fetches it again and one for another ticket does not, and a reconnect fetches meta fresh.
  - A test that a kind which first appears outside the board reaches the Add document suggestions.
- Logs / screenshots: none.
