---
title: Keep a field's side button level with its input when a hint or error shows
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 2
sprint: SPRINT-0003
created: 2026-11-06T01:16:34+08:00
updated: 2026-11-06T01:57:46+08:00
resolved: 2026-11-06T01:57:46+08:00
rank: 15360
---

In the Add a document dialog, the Add button beside the New document type field drops to the bottom of the error message when the name is refused, so it sits below the input. The hint under the same field is built by the dialog outside the field, so it shows with no gap under the input, while the field's own error shows 4px under it.

### Steps to Reproduce

1. Run `diskette serve` in a project and open a ticket's drawer.
2. Open Add a document, so the hint "Name a document type that is not listed, such as runbook." shows under New document type.
3. Type `Two Words` and press Add.

### Expected Result

The Add button stays level with the input in all three states: no message, the hint, and an error. The hint and the error sit the same distance under the input.

### Actual Result

With the error showing, the Add button aligns with the bottom of the error line, below the input. The hint shows flush under the input (0px), while the error shows 4px under it.

### Environment

Diskette web board on main at `f968144`, Chrome.

### Severity / Impact

Cosmetic. The button looks detached from the field it submits, and the message spacing jumps between the hint and the error.

### Additional Information

- Where: `web/src/components/ticket/AddDocumentModal.vue` (`.dk-new-kind-row` uses `align-items: flex-end`, and the `.field-hint` paragraph after the row).
- Suspected cause: the row aligns the button with the bottom of the whole `TextField`, which includes the error list; the hint is a consumer-built `.field-hint` outside `TextField`, so it misses the field's `gap="x-small"`.
- Expected fix: pass the hint through `TextField`'s `hint` prop so the field draws both messages at one gap, and give `TextField` a way to place a button beside its input (Vuetify's `append` slot is outside the box, level with the input) so the messages run under both.
- Approved design (mockup in `progress/mockup/`, approved 2026-11-06):
  - `TextField` gains an `append` slot beside the box, level with the input; the hint and error run under the row.
  - Every `TextField` and `TextArea` reserves one message line under the control by default, so content below never moves when a hint or error appears. A `hideDetails` prop opts out: `true` never reserves it, `'auto'` reserves it only while a message shows.
  - A message enters by fading in while sliding 4px down into its line, over `--dur-fast`; with reduced motion it only fades. The transition is a component in `web/src/components/animations/`.
