# Show an error on the End field when the active sprint's end date is cleared

**Env.** The web board, `diskette serve`, Chrome, on `main` at `986ed7a`.
**Where.** `web/src/composables/useSprintDialog.js`, `submit`; `web/src/components/planning/SprintDialog.vue`, the End `TextField`.
**Trigger.** In the Edit dialog of the active sprint, End is cleared and Save is pressed, or Enter in one of the dialog's one-line fields.
**Expected.** DEV-0052 AC18: the dialog stays open, the End field shows "End date is required", and no request is sent. DEV-0052's spec made End `required` on the active sprint and said nothing about Save with it empty, so this bug amended the spec first (AC18, the Design's edit rules and VP-5), and the fix gets a regression test.
**First seen.** 2026-11-02, the review of the Planning page.

## Steps to reproduce

1. Make a scratch project with an active sprint: `rm -rf /tmp/diskette-end && mkdir /tmp/diskette-end && cd /tmp/diskette-end && git init -q && diskette init --key DEV --name "End required" && diskette sprint new One --start 2026-11-09 --end 2026-11-22 && diskette sprint start SPRINT-0001`.
2. Serve it in the foreground: `cd /tmp/diskette-end && diskette serve --port 7759`, and open http://localhost:7759/planning in Chrome with the DevTools Network tab open.
3. Open the ⋯ menu on One's head and pick Edit.
4. Clear End and press Save.
5. **Observed (broken):** a `PATCH /api/v1/sprints/SPRINT-0001` with `"end": ""` answers 422, a warning toast reads "end date is required for an active sprint", and the End field shows nothing.
6. **Expected (fixed):** the dialog stays open, the End field shows "End date is required", and the Network tab shows no `PATCH`.

Reproduced 2026-11-13 at the API with the installed `diskette`, in a scratch project with SPRINT-0001 active: `PATCH /api/v1/sprints/SPRINT-0001` with `{"end": "", "expected_hash": "<hash>"}` answered `422 {"error":{"code":"validation","message":"end date is required for an active sprint"}}`.

## Code grounding

- Modify: `web/src/composables/useSprintDialog.js`: a module-level `endError` ref beside `error`; `submit` checks the name and End together, sets each field's message, and returns before any request when either is missing; `open` clears `endError`; the returned object and its JSDoc gain `endError`.
- Modify: `web/src/components/planning/SprintDialog.vue`: the End `TextField` binds `:error-messages="endError"`.
- Test: `web/tests/useSprintDialog.test.js`: two new cases.

Approach and confidence: high. The name check in `submit` (`useSprintDialog.js`, `submit`) is the working example: a message in a ref bound to the field's `error-messages`, and a return before the request. `TextField` already draws an error message and sets `aria-invalid` and `aria-describedby` from `error-messages` (`web/src/components/controls/TextField.vue`), so the control needs no change. Rejected: letting the browser's native validation run, by making Save a submit button and routing `@commit` through `requestSubmit()`, because the name check already reports in the field with the board's own message, and native validation would show the browser's bubble for End beside the board's message for Name.

## Root cause

`submit` checks only the name. The form never validates natively: Save calls `submit` from its `@click`, and Enter in a one-line field calls it from the field's `@commit`, so the End field's `required` attribute only draws the asterisk. `changes()` then finds End changed from the sprint's date to `""` and sends it:

```js
const submit = async () => {
  if (isBusy.value) return;
  if (!form.value.name.trim()) { // ← the only check
    error.value = 'Sprint name is required';
    return;
  }
  ...
  const saved = sprint.value ? await writes.edit(sprint.value.code, edits, hash) : ... // ← sends end: ""
```

## Fix

Shape, for approval before any code:

```
useSprintDialog.js  (composable)
  const endError = ref('')                          module level, beside error
  open(target):      ...; error = ''; endError = ''
  submit():
    if busy: return
    nameMissing = !form.name.trim()
    endMissing  = endRequired && !form.end
    error    = nameMissing ? 'Sprint name is required' : ''
    endError = endMissing  ? 'End date is required'    : ''
    if nameMissing or endMissing: return            no request
    ...unchanged
  return { ..., error, endError, ... }               JSDoc @returns gains endError: Ref<string>

SprintDialog.vue  (organism, unchanged structure)
  script:   destructure endError from useSprintDialog()
  template: End <TextField ... :error-messages="endError" />   the only template change
```

### From the final review

- `takeTheirs` clears `error` and `endError` after it refills the form, so a message refused before a conflict does not stay under a field that now holds the sprint's own date. DEV-0052's Design amended on 2026-11-14 to say so. A unit test fails before the change.
- A unit test for a corrected End: name blanked and End cleared, `submit()`, End set back to a date, `submit()` again: `endError` is empty, `error` still reads "Sprint name is required", nothing sent.
- `nameMissing` and `endMissing` become `isNameMissing` and `isEndMissing`, per `docs/wiki/coding/javascript/naming.md`, "Booleans start with `is`, `has` or `can`".

## Testing

- [x] **Unit** · `web/tests/useSprintDialog.test.js`: "refuses a cleared End on the active sprint without sending anything" (an active sprint, `form.end = ''`, `submit()`: `endError` is "End date is required", `editSprint` is not called, the dialog is open), which fails before the fix; and "marks a blank name and a cleared End together" (both messages set, nothing sent).
- [x] **Feature** · `cd web && npm run lint && npm run lint:rules && npm test && npm run build`.
- [x] **Verification** · Spec DEV-0052 VP-5, the AC18 part, ticked through the `verification` skill once Verified when holds.
  - AC18: pass (VP-5). 2026-11-14 on `ff61cb2`: `useSprintDialog.test.js` 16 passed in 1135/1135; in Chrome, Save and Enter with End cleared showed "End date is required" with no `PATCH`, and Save with 2026-11-23 sent `PATCH` 200 and `diskette sprint list` showed the new end.

##### Manual *(covers DEV-0052 VP-5, AC18)*

*Rehearsed 2026-11-14: driven once, 1 step corrected (step 3 now spells out the keys the drive used to clear End).*
*Needs you: nothing.*

1. Build the branch: `cd /storage/development/lioneil/diskette && make build`. It writes the gitignored `./diskette` with the branch's web board inside.
2. Step 1 of Steps to reproduce, then serve with the branch's binary in the foreground: `cd /tmp/diskette-end && /storage/development/lioneil/diskette/diskette serve --port 7759`. Open http://localhost:7759/planning in Chrome with the DevTools Network tab open.
3. Step 3 of Steps to reproduce. Clear End: click its month part, then press Backspace, Tab, Backspace, Tab, Backspace (one Backspace clears only the month). Press Save. Expect step 6: the dialog open, "End date is required" under End, and no `PATCH` in the Network tab.
4. With End still empty, click into Name and press Enter: the same message stays, the dialog stays open, and no `PATCH` appears.
5. Pick a date in End (for example 2026-11-23) and press Save: the message goes, the dialog closes, and `diskette sprint list` in a second terminal in `/tmp/diskette-end` shows the new end.
6. Cleanup: stop the server with Ctrl+C and `rm -rf /tmp/diskette-end`.
