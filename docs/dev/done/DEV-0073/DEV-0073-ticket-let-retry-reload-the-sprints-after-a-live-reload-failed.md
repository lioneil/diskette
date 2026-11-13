---
title: Let Retry reload the sprints after a live reload failed behind a discarded first load
type: bug
priority: Medium
reporter: lioneil
labels: [web]
points: 2
created: 2026-11-02T13:19:33+08:00
updated: 2026-11-13T20:32:13+08:00
links: {relates: [DEV-0052]}
sprint: SPRINT-0004
rank: 18177
resolved: 2026-11-13T20:32:13+08:00
---

On the Planning page, Retry does nothing after a live reload failed behind a discarded first load: the page stays in the error state and no request is sent. Found by the review of the Planning page on 2026-11-02.

### Steps to Reproduce

1. In a scratch copy of a project that has SPRINT-0003 planned, run `diskette serve --port 7759` and open http://localhost:7759/planning.
2. Throttle the network so the first sprint load is slow.
3. While it is in flight, change a sprint from the CLI (`diskette sprint edit SPRINT-0003 --name "x"`) so a live event starts a reload.
4. Make the reload fail (stop the server before it answers), so the page shows the error state.
5. Restart the server and press Retry.

### Expected Result

Retry sends a new request and the page shows the sprints.

### Actual Result

The page stays in the error state and the network panel shows no request.

### Environment

Diskette web board on main at `96d4e83`, Chrome.

### Severity / Impact

Rare: it needs a live event during the first load and then a failed reload. The user must reload the browser tab to recover.

### Additional Information

- Where: `web/src/composables/useSprints.js:33-45` (the `loading` guard at `:34`, the discard at `:38`), `web/src/composables/usePlanning.js:23-26` (`reload` calls `loadSprints`).
- Suspected cause: the first response is discarded because it is no longer the latest, but `loading` keeps its resolved promise. The reload then fails, so `loaded` is false. Retry calls `loadSprints()`, which returns the stale promise.
- Expected fix: clear `loading` when the response is discarded, or make `usePlanning.reload` call `reloadSprints()` when `loaded` is false.
- Related: DEV-0052.
