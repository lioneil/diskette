---
title: Prove the confirm dialog and the sprint actions with stronger tests
type: task
priority: Low
reporter: lioneil
labels: [web, test]
points: 5
created: 2026-11-02T13:19:34+08:00
updated: 2026-11-04T16:13:43+08:00
links: {relates: [DEV-0052]}
sprint: SPRINT-0005
rank: 36864
---

Three tests pass for the wrong reasons or leave behaviour unproven, so a regression in the confirm dialog or the Start action would not fail the suite.

- `web/tests/useConfirm.test.js:33-34`: `toEqual(art)` passes when the component is stored as a deep reactive proxy, the case `markRaw` prevents. Assert `toBe(art)` and that `isReactive(...)` is false, for `art` and `icon`.
- `web/tests/useSprintActions.test.js:59-60`: the double-press test needs exactly two `await Promise.resolve()` calls, so one more await in `start()` breaks it for an unrelated reason. Wait with `vi.waitFor(() => expect(first.busy.value).toBe(true))`. No case reaches `if (!ok || busy.value || startReason.value) return;` at `useSprintActions.js:105` with `busy` true, so deleting that re-check leaves the suite green. Add a case where the sprint turns busy while the dialog is open and assert one request.
- `web/tests`: no test imports `ConfirmDialog`, and only the request object is tested. The accessible name in art mode, the `h2` in the head slot, the single copy of the message, the subject panel and list label, Cancel's focus and the typed prompt's markup are unproven, and a Vue prop warning went unnoticed for this reason. Add `ConfirmDialog.test.js` in happy-dom for a typed prompt, an art prompt and the subject panel, asserting names, focus and no Vue warnings.

**Done when:** the `markRaw` assertions fail if the illustration or icon becomes reactive, the double-press test has no microtask count, a test fails when the busy re-check is deleted, and `ConfirmDialog.test.js` passes with no Vue warnings.
