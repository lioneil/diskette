---
title: Build the control atoms and rebuild the form controls
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 8
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T13:58:17+08:00
links: {blocks: [DEV-0105, DEV-0106, DEV-0117]}
sprint: SPRINT-0003
resolved: 2026-11-05T14:24:09+08:00
rank: 11264
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document, section "Molecule audit: primitives, atoms and repeated markup", subsection "Per ticket".

### Scope

- Add `ControlLabel`, `ControlField`, `ControlErrorMessages` and `ControlGroup`, with their composables.
- Rebuild `TextField`, `TextArea`, `SearchInput`, `RadioOption` and `RadioGroup` on the atoms, with slots, `useRadioGroup` and a shared selection base. `TextField` and `TextArea` already declare `label`, `hint`, `errorMessages` and `disabled` through `web/src/props/makeControlProps.js` (DEV-0103; the old `error` prop is `errorMessages`), and the rebuild keeps that factory.
- Give `TextField` and `TextArea` a `size` prop. 9 molecule rules override `.input` or `.textarea` size and move to it: `board/NewTicketModal.vue:137`, `planning/SprintDialog.vue:93`, `ticket/AddDocumentModal.vue:107`, `ticket/BodyEditor.vue:426,568`, `ticket/TicketLinks.vue:261`, `ticket/TicketMeta.vue:372`, `ticket/TicketTitle.vue:92,103` (`:92` also sets `height: auto` and `padding-block: 9px`, so the title field takes the heading's font). 8 rules override `.field`, `.field-label` or `.field-hint` and go with the rebuilt field atoms: `ticket/TicketTitle.vue:87,97`, `ticket/AddDocumentModal.vue:102`, `ticket/BodyEditor.vue:423`, `command/CommandPaletteDialog.vue:151,210`, `planning/PlanningMainWindow.vue:134,171`.
- `SearchInput` uses `Kbd` for the raw `kbd` class at `controls/SearchInput.vue:52`.
- Raw elements and lint counts: `vue/no-restricted-html-elements` 0 and `local/no-unstyled-class` 0 (atomic folder); the rebuilt controls render no native element except the one a control exists for (`input`, `textarea`, `button`, `label`). `local/class-name-prefix` and `local/no-shared-class` in `TextField`, `TextArea`, `SearchInput` and `RadioOption` clear with the rebuild (`class-name-prefix` 5, 5, 20 and 3; `no-shared-class` 3 in `SearchInput`).
- Classes that duplicate a primitive or an atom: none stay in these controls. The call sites in the molecules (`board/NewTicketModal.vue:59` with `div.field` and `span.field-label`, `ticket/TicketMeta.vue:238` with `span.field-label`) convert to the atoms in their folder's ticket.
- References to update: `web/src/styles/app.css:153` and `:157` (the required marker, `.field:has(:required) > .field-label { justify-content: flex-start; gap: 2px }`, restyles the field atom and goes into `ControlLabel`), `:148` (the global `.input { box-sizing: border-box; height: 34px; padding-block: 0; }`, which makes a text field as tall as a default button, so it goes into the `TextField` atom and its `size` prop).
- The shared atoms the molecules need (`SelectButton`, `CloseButton` and the others) are built in DEV-0117, which this ticket blocks.
- Any visual change gets a before and after the user approves before it is built, gaps included, which round to the nearest step of the gap scale (`x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px).
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** in the files this ticket rebuilds, `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` report nothing with suppressions ignored, no class rule duplicates a primitive or an atom, native elements are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a` plus the one element each control exists for, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks as before apart from the before-and-after changes the user approved.

### Outcome

Merged in #30 on 2026-11-05. Two additions from the user's design amendments: `useControlId` gives a control without an `id` a generated one, and hints and errors start 12px from the field's outer edge. One visual change was outside the approved page: a field's error in a dialog had 12px below it from `.dialog-body p` and now has 0px, and the user confirmed the board with it. Left as is: `useBodyEditor` finds the Markdown source with `querySelector('textarea')`, where a ref would be sturdier.
