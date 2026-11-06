---
title: Split Modal into a family with ARIA pass-through
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 5
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T13:58:17+08:00
links: {blocks: [DEV-0106, DEV-0117]}
sprint: SPRINT-0003
resolved: 2026-11-05T19:45:23+08:00
rank: 12288
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document, section "Molecule audit: primitives, atoms and repeated markup", subsection "Per ticket".

### Scope

- Add `ModalHeader`, `ModalBody`, `ModalFooter` and `useSplitAttrs`, and move `Modal` to `containers/`.
- Convert the markup of the 7 dialog components to the parts. 5 raw `class="dialog-body"` call sites become `ModalBody`: `settings/SettingsModal.vue:38`, `shortcuts/ShortcutsModal.vue:21`, `ticket/AddDocumentModal.vue:16`, `planning/SprintDialog.vue:46`, `board/NewTicketModal.vue:34`. The last two are `form` elements, so `ModalBody` takes `tag="form"`.
- Raw elements and lint counts: `vue/no-restricted-html-elements` 0 and `local/no-unstyled-class` 0 in the atomic `Modal`; `local/class-name-prefix` 18 in `controls/Modal.vue`.
- Drop the 16 molecule rules that restyle `.dialog`, `.backdrop`, `.dialog-head`, `.dialog-foot` and `.dialog-body`: `command/CommandPaletteDialog.vue:137,142,148,151,207,210,219`, `settings/SettingsModal.vue:106,110,170,173,176,179`, `shortcuts/ShortcutsModal.vue:78,81,84`. Width goes through `maxWidth` from DEV-0119; `flush` and animation become `Modal` props (`flush` and a motion variant); and the plain `class` attribute (was `backdrop-class`) and `content-class` (was `dialog-class`) stop naming `dk-settings`, `dk-shortcuts` and `dk-palette`.
- DEV-0119 lands first and renames the `Modal` props: `backdropClass` becomes the plain `class` attribute, `dialogClass` becomes `contentClass`, `describedby` becomes a plain `aria-describedby` attribute and `narrow` becomes `maxWidth`. This ticket uses those names.
- References to update: `web/src/styles/app.css:90` to `:95` (three modal classes in the reduced-motion block), `:141` (`.dialog-body`). The old `.dialog:has(form)` rule is gone: `:148` is now the global text-field `.input` rule, which DEV-0104 owns. `CloseButton` inside `Modal` (`controls/Modal.vue:51`) comes from DEV-0117.
- Any visual change gets a before and after the user approves before it is built, gaps included, which round to the nearest step of the gap scale (`x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px).
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** in the `Modal` family files, `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` report nothing with suppressions ignored, no class rule duplicates a primitive or an atom, native elements are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks as before apart from the before-and-after changes the user approved.
