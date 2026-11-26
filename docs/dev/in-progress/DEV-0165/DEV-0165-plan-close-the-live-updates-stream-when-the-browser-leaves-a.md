# Close the live-updates stream when the browser leaves a board page

**Expected.** DEV-0004's spec, AC 12 (added 2026-11-26 for this bug): when the browser hides a board page, the board closes its event stream; when the page is shown again from the back-forward cache, the board opens a fresh stream and reloads the board, the sprints and the open ticket. Every full page load of the board in one tab draws its tickets, however many board pages that tab has left behind.

**Where.** `web/src/composables/useLiveUpdates.js`, `start` (the window and document listeners it adds) and `connect` (the only place the stream is closed).

**Env.** The web board served by `diskette serve` over HTTP/1.1, Chrome 157 with the back-forward cache on (the default), on `main` at `06a9c9a`.

## Steps to reproduce

1. Build the pre-fix board and binary from `main`:

   ```
   cd /storage/development/lioneil/diskette/web
   npm run build
   cd ..
   go build -o /tmp/diskette-bfcache-before ./cmd/diskette
   ```

2. Make a scratch project with one ticket:

   ```
   rm -rf /tmp/diskette-bfcache
   mkdir /tmp/diskette-bfcache
   cd /tmp/diskette-bfcache
   git init -q
   /tmp/diskette-bfcache-before init --key ABC --name Start
   /tmp/diskette-bfcache-before new "One"
   ```

3. Serve it in the foreground:

   ```
   cd /tmp/diskette-bfcache
   /tmp/diskette-bfcache-before serve --port 7765
   ```

4. In one Chrome tab, type http://127.0.0.1:7765/board?l=1 in the address bar and press Enter, then `?l=2`, and so on to `?l=9`, so each load is a full page load and the page before it enters the back-forward cache.
5. **Observed (broken):** from the sixth load on, the board shows its loading skeleton and no card until Chrome drops a cached page.
6. **Expected (fixed):** every load draws the "One" card at once.

Reproduced 2026-11-26 on a build of `06a9c9a`, by a script that drives headless Chrome 157 over the DevTools protocol through the same nine loads and counts the server's established connections after each (`ss -Htn state established '( sport = :7781 )'`): loads 1 to 5 drew the card in 108 to 300 ms with 6 connections held; loads 6 and 7 drew nothing in 5000 ms with 6 connections held; Chrome then dropped cached pages and loads 8 and 9 drew. The same run with a script injected into every page that closes each `EventSource` on `pagehide` drew all nine loads in 56 to 326 ms, with the server's connections falling to 2. After Back, that run's restored page had no stream, which is why the fix also reopens one on `pageshow`.

Chrome 157 fires the page lifecycle events in this order on a back-forward cache round trip, read from a log the restored page kept:

```
pagehide (persisted) > visibilitychange (hidden) > freeze > resume > visibilitychange (visible) > pageshow (persisted)
```

## Code grounding

- Modify: `web/src/composables/useLiveUpdates.js`: a `pagehide` handler closes the stream, and a `pageshow` handler calls `retry` when `event.persisted` is true; `start` adds both to `window`, beside its `visibilitychange`, `blur` and `focus` listeners. The composable's JSDoc gains one sentence about the stream closing while the page is hidden.
  - Reuse: `retry` in the same file already opens a fresh stream and reloads what the page missed (it sets `wasDown`, so the stream's `onOpen` calls `reloadAll`, which loads the board fresh, reloads the sprints, raises `reloaded` and raises `refreshed` when a ticket is open). `web/src/composables/useFieldSave.js` already adds a `pagehide` listener to `window` (`sendStep`), the pattern for the event.
  - Events and docs: the `@returns` of `useLiveUpdates` is unchanged; its description gains the sentence. Each new handler has a one-line comment saying why.
  - Composable state: the stream, `wasDown` and `awaySince` stay module-level. The two listeners are added once in `start`, which its `started` guard runs once for the life of the page, and are never removed, the same as the `visibilitychange`, `blur` and `focus` listeners there.
  - Tests: `web/tests/useLiveUpdates.test.js`, extended with three cases.
  - Layers: only the web board changes. The server already frees the connection when the browser closes the stream: `events` in `internal/httpserver/events.go` returns on `r.Context().Done()` and unsubscribes. The API, the CLI and the MCP tools have no stream.
- Test: `web/tests/useLiveUpdates.test.js`: the stream closes on `pagehide`, reopens and reloads on a `pageshow` from the cache, and stays as it is on a `pageshow` that is not from the cache.

Approach and confidence: high. In Chrome 157, `pagehide` fires before the page is frozen and `pageshow` with `persisted` fires last on the way back, and the injected-script run shows closing on `pagehide` frees the connections. Rejected: closing only when `event.persisted` is true, since closing a stream on a page being unloaded for good costs nothing and keeps the handler to one line. Rejected: one stream shared across tabs (a `SharedWorker` or a `BroadcastChannel` leader), which the ticket's "Not reproduced" note leaves out of this bug.

Accepted: a page back from the cache after 30 seconds or more reloads twice. `visibilitychange` (visible) runs `back`, which reloads after 30 seconds away, and then `pageshow` calls `retry`, which reloads again when the stream opens. Both are the same idempotent GETs; guarding `back` against a missing stream would tie it to the stream's state for no visible gain.

## Root cause

The stream is closed in one place only, `connect`, just before a new one opens:

```js
const connect = () => {
  source?.close(); // ← the only close
  source = openEvents(/* … */);
};
```

and `start` listens for the tab going to the background, with nothing for the page being hidden or shown:

```js
document.addEventListener('visibilitychange', onVisibility);
window.addEventListener('blur', () => {
  awaySince = Date.now();
});
window.addEventListener('focus', back);
// ← no pagehide, no pageshow
```

So a board page that Chrome puts in its back-forward cache keeps `GET /api/v1/events` open. Over HTTP/1.1 Chrome allows six connections to a host; once cached pages hold them, the next page's `GET /api/v1/tickets` waits for a free one and the board shows its skeleton.

## Fix

In `web/src/composables/useLiveUpdates.js`, after `retry`, two handlers:

```js
// A page the browser hides may be kept in its back-forward cache, where an open stream would keep one of the six
// connections Chrome allows a host over HTTP/1.1.
const onPageHide = () => source?.close();

// A page shown again from that cache missed the events sent while it was hidden.
const onPageShow = (event) => {
  if (event.persisted) retry();
};
```

`start` adds them beside its other listeners:

```js
window.addEventListener('pagehide', onPageHide);
window.addEventListener('pageshow', onPageShow);
```

Closing the stream on purpose fires no `error`, so `isConnected` stays true while the page is hidden, and `retry` sets `wasDown` so the new stream's `onOpen` reloads. Add this sentence to the `useLiveUpdates` JSDoc description, after its first sentence: "The stream closes while the browser hides the page, and a page shown again from the back-forward cache opens a fresh one and reloads what it missed."

Commit subject: `fix(web): close the event stream while the browser hides the page`.

## Verification

- [ ] Failing tests first: `cd web && npx vitest run tests/useLiveUpdates.test.js` fails at an assertion before the fix. The test file changes first:
  - The `openEvents` mock keeps each stream it returns in a module-level `sources` array (`const source = { close: vi.fn() }; sources.push(source); return source;`), emptied in `beforeEach`.
  - The `start` helper takes an optional `openCodeFn` and passes it to `live.start`, and its `window` stub records each listener by type (`addEventListener: (type, fn) => { listeners[type] = fn; }`). A `fire(type, event)` helper calls `listeners[type]?.(event)`, so a missing listener reaches the assertion and never throws.
  - Case "closes the stream when the browser hides the page": after `start()`, `sources[0].close` has not been called; after `fire('pagehide', { persisted: true })`, it has been called once.
  - Case "opens a fresh stream and reloads when the page comes back from the back-forward cache": `start(() => 'ABC-0001')`, `fire('pagehide', { persisted: true })`, `fire('pageshow', { persisted: true })`: `sources` has length 2 and `sources[1].close` has not been called; then `handlers.onOpen()`: `load` was called with `{ fresh: true }`, `listSprints` once, `reloaded.value` is 1 and `refreshed.value` is 1.
  - Case "keeps the stream on a page show that is not from the back-forward cache": `fire('pageshow', { persisted: false })`: `sources` has length 1 and `sources[0].close` has not been called.
  - Record each `Failure seen` line. The third case passes before the fix; show it can fail by deleting the `if (event.persisted)` guard after the fix, running it, and restoring the guard. Show the first two can fail the same way once the fix is in, by deleting each `addEventListener` line in turn.
- [ ] Regression tests pass: `cd web && npx vitest run tests/useLiveUpdates.test.js` passes after the fix.
- [ ] Happy path still works: `cd web && npm test`, `npm run lint` and `npm run build` pass, and `go build ./cmd/diskette` passes.
- [ ] Repro (VP-9 of DEV-0004's spec, AC 12): the scripted nine loads in headless Chrome on a build of this branch draw every load, and the server's connections stay under six.
- [ ] User Testing Guide rehearsed by a subagent, driven once with the broken steps re-driven.

## User Testing Guide

*Needs you: nothing; every step runs in a shell and in Chrome.*

### Setup

1. Build the board and the binary from this branch:

   ```
   cd /storage/development/lioneil/diskette/web
   npm run build
   cd ..
   go build -o /tmp/diskette-bfcache-bin ./cmd/diskette
   ```

2. Make a scratch project with one ticket:

   ```
   rm -rf /tmp/diskette-bfcache
   mkdir /tmp/diskette-bfcache
   cd /tmp/diskette-bfcache
   git init -q
   /tmp/diskette-bfcache-bin init --key ABC --name Start
   /tmp/diskette-bfcache-bin new "One"
   ```

### Walkthrough *(covers VP-9)*

1. In a second terminal, serve the scratch project in the foreground; leave it running and stop it with Ctrl+C at the end:

   ```
   cd /tmp/diskette-bfcache
   /tmp/diskette-bfcache-bin serve --port 7765
   ```

2. In one Chrome tab, type http://127.0.0.1:7765/board?l=1 in the address bar and press Enter. The "One" card shows.
3. In the same tab, load http://127.0.0.1:7765/board?l=2, then `?l=3`, and so on to `?l=9`, each typed in the address bar and sent with Enter. Every load shows the "One" card at once, with no loading skeleton left on screen.
4. With the ninth page on screen, add a ticket from the first terminal:

   ```
   cd /tmp/diskette-bfcache
   /tmp/diskette-bfcache-bin new "Two"
   ```

   The "Two" card appears within two seconds.
5. Press Back. The address reads `/board?l=8`, and the page shows both "One" and "Two": it reloaded on the way back from the cache.
6. Add one more ticket from the first terminal:

   ```
   /tmp/diskette-bfcache-bin new "Three"
   ```

   The "Three" card appears on the `?l=8` page within two seconds, so its new stream is live.

### Cleanup

1. Stop the server with Ctrl+C, then remove the scratch files:

   ```
   rm -rf /tmp/diskette-bfcache /tmp/diskette-bfcache-bin /tmp/diskette-bfcache-before
   ```
