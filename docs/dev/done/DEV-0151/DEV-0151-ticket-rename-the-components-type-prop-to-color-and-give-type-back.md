---
title: Rename the components' type prop to color and give type back to the native input and button types
type: task
priority: High
reporter: lioneil
points: 3
sprint: SPRINT-0004
created: 2026-11-10T09:25:09+08:00
updated: 2026-11-10T13:15:15+08:00
resolved: 2026-11-10T13:15:15+08:00
rank: 145408
---

Rename the components' contextual color prop from `type` to `color`, as Vuetify names it, so `type` is free for the native HTML attribute: `TextField` takes `type="number"`, `"email"` or `"password"` in place of `input-type`, and `Button` takes `type="submit"`. Everything follows the rename: the props factory, the composable, the `data-type` attribute, the `--type*` custom properties, the callers, the guard test and the coding guide.

### Need / Pain / Gain

DEV-0142 gave every component one `type` prop for its color (`makeTypeProps` in `web/src/props/makeTypeProps.js`). That name clashes with the HTML attribute every developer expects on a field and a button: `TextField.vue` had to rename its input type to `inputType` (`input-type="number"`), and `Button.vue` hard-codes `type="button"` on its root, so no Button can submit a form. Vuetify, whose prop vocabulary the components follow, calls the contextual color `color` (`VBtn`, `VChip`, `VTextField`, `VProgressLinear`) and keeps `type` for the native attribute (`VTextField type="password"`, `VBtn type="submit"`).

### Business Value

A field reads `<TextField type="email">` as in plain HTML and Vuetify, a form can have a submit Button, and the prop names match the vocabulary the components were modeled on.

### User Story

As a developer writing a form on the web board, I want `type` to mean the native input or button type and `color` the contextual color, so that the components read like HTML and Vuetify and I do not reach for `input-type`.

### Scope

- `makeTypeProps` becomes `makeColorProps` (file `web/src/props/makeColorProps.js`), declaring `color` with the same six values (`default`, `primary`, `info`, `success`, `warning`, `error`) and default. Its test `makeTypeProps.test.js` follows.
- `useVariant`'s `typeAttrs` and every other `type` name tied to the color follow, so no `type` naming of the color is left in `web/src`.
- The 14 components that spread the factory (`Badge`, `ProgressBar`, `TextArea`, `ControlField`, `InfoNote`, `Chip`, `Banner`, `Button`, `SearchInput`, `FieldChip`, `Sheet`, `Toolbar` and the rest a sweep finds) declare `color`, and every caller that passes `type="…"` or `:type` for the color passes `color` (about 50 call sites).
- The `data-type` attribute becomes `data-color`, and the custom properties `--type`, `--type-label`, `--type-tint`, `--type-tint-hover` and `--on-type` become `--color`, `--color-label`, `--color-tint`, `--color-tint-hover` and `--on-color`, in every rule that reads or sets them (about 48 places, `Toaster`'s per-row `data-type` included).
- `TextField.vue`'s `inputType` becomes `type` (default `text`); its callers `TicketMeta.vue`, `SprintDialog.vue`, `NewTicketModal.vue` and `useSingleLine.js` follow.
- `Button.vue` takes a native `type` prop (`button`, `submit` or `reset`, default `button`), bound on its `<button>` root and left off when it renders a link.
- Existing `color` props that clash with the new name: `Sheet.vue` and `Toolbar.vue` use `color` for their neutral fill (`surface`, `surface-2`, `bg`, `sidebar`, `primary-soft`); it becomes `bgColor`, Vuetify's name for a background fill. `Divider.vue`'s `color` (`default | strong`) and `StatusDot.vue`'s `color` (any CSS color) get the name decided in the shapes, recorded with its reason.
- Props that keep a `type`-like name for another meaning stay as DEV-0142 left them: `TypeGlyph`'s `ticketType`, `ControlSelection`'s `kind`.
- The guard `web/tests/typeAndVariantSet.test.js` checks `color` and `variant`, and is renamed to match.
- The `codrasil/coding` guide's section on `type` and `variant` (`vue/components.md`) changes to `color` and `variant`, through a PR to that repository, then `install.sh` here.

**Done when:** no component names its contextual color `type`, `TextField` and `Button` take the native `type`, `input-type` is gone, `data-type` and `--type*` are gone from `web/src`, the board looks the same as before in both themes, the guard and the guide name `color`, and lint, tests and the build pass.

### Out of Scope

- Any visible change: the rename keeps every look.
- New color values or variants.

### Additional Information

- Requested on 2026-11-10, while shaping the drawer header mockup for DEV-0060 to DEV-0064.
- Follows DEV-0142, which settled the shared `type` and `variant` sets.
