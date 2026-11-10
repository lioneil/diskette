# Rename the components' type prop to color and give type back to the native input and button types

**Code:** DEV-0151 · **Date:** 2026-11-10 · **Ticket:** [DEV-0151-ticket-rename-the-components-type-prop-to-color-and-give-type-back.md](DEV-0151-ticket-rename-the-components-type-prop-to-color-and-give-type-back.md)

## Summary

The components' contextual color prop is renamed from `type` to `color`, as Vuetify names it, and `type` goes back to the native HTML attribute: `TextField` takes `type="number"` in place of `input-type`, and `Button` takes `type="submit"`. The props factory, the composable, the `data-type` attribute, the `--type*` custom properties, every caller, the guard test and the `codrasil/coding` guide follow. Nothing on the board looks different.

## Decisions

Agreed with the user on 2026-11-10, with the rule "when in doubt, check with Vuetify":

- **Names.** `makeTypeProps` becomes `makeColorProps` (`web/src/props/makeColorProps.js`), declaring `color` with the six values `default`, `primary`, `info`, `success`, `warning`, `error` and the default `default`. `useVariant` returns `colorAttrs`, the computed `{ 'data-color': props.color }`. The global stylesheet maps `[data-color]` to `--color`, `--color-label`, `--color-tint`, `--color-tint-hover` and `--on-color`. Nothing in `web/src` defines a `--color*` custom property today, so the names are free.
- **Native `type`.** `TextField`'s `inputType` becomes `type` (String, default `text`). `Button` takes `type` (`button`, `submit` or `reset`, default `button`) and binds it on its `<button>` root; a Button that renders a link (`to` or `href`) binds no `type`, as today. Vuetify's `VTextField` and `VBtn` name the native attribute `type` the same way.
- **Neutral fills.** `Sheet` and `Toolbar` name their neutral fill (`surface`, `surface-2`, `bg`, `sidebar`, `primary-soft`) `bgColor`, Vuetify's name for a background fill. Their contextual color becomes `color`.
- **Divider.** `Divider`'s `color` (`default | strong`, one caller in `BoardToolbar.vue`) becomes a boolean `strong`. The class `divider-color-strong` follows the prop and becomes `divider-strong`.
- **StatusDot.** `StatusDot`'s `color` (any CSS color, which sets `--status-dot-color`) becomes `bgColor`: the dot is its fill, and Vuetify's `bg-color` also takes any CSS color. `--status-dot-color` keeps its name, since it is the dot's own property and outside the shared set.
- **Selection control.** `ControlSelection`'s `kind` (`checkbox` or `radio`, passed to the native input) becomes `type`, as Vuetify's `VSelectionControl` names it; `useSelection`'s option follows. Decided by the user on 2026-11-10 after the guide review.
- **What stays.** `TypeGlyph`'s `ticketType`, the toaster's `kind` field (bound as `:data-color="t.kind"`), and `BodyEditor.vue`'s `ul[data-type='taskList']`, which is the TipTap editor's own attribute.
- **Guard.** `web/tests/typeAndVariantSet.test.js` becomes `web/tests/colorAndVariantSet.test.js` and checks `color` and `variant`. With `StatusDot` and `Divider` off the `color` name, no component's `color` means anything but the shared set.
- **Guide.** The `codrasil/coding` Vue guides (`vue/components.md`, `vue/composables.md`, `vue/styling.md`) change from `type` to `color` through a pull request to that repository; after it merges, `install.sh` replaces `docs/wiki/coding` here. The example of a prop that takes another name becomes `TypeGlyph`'s `ticketType`, and `type` is named as the HTML attribute.
- **No visible change.** The user checks the board in both themes; no scripted screenshots run.
- **Estimate.** 3 points, as the ticket has it.

## User Stories

| | Story | What the product does | Where it belongs |
|---|---|---|---|
| US-1 | As a developer writing a field, I want `<TextField type="email">`, so that the field reads like HTML and Vuetify. | `TextField` takes `input-type`, because `type` is the color. | this ticket |
| US-2 | As a developer writing a form, I want `<Button type="submit">`, so that a Button can submit its form. | `Button` hard-codes `type="button"`, so no Button submits a form. | this ticket |
| US-3 | As a developer coloring a component, I want `color="error" variant="soft"` on every component, so that the color reads as in Vuetify. | Every component takes `type="error"`. | this ticket |
| US-4 | As a developer giving a sheet or toolbar a neutral fill, I want `bg-color="surface"`, so that the fill does not clash with the contextual `color`. | `Sheet` and `Toolbar` take `color="surface"`. | this ticket |
| US-5 | As someone using the board, I want every screen to look as it did, so that the rename costs me nothing. | The board looks as it does today. | this ticket |
| US-6 | As a developer on another project that installs the coding guides, I want the guide to name `color` and `variant`, so that the standard matches this code. | The guide names `type` and `variant`. | this ticket |

## Design

### Props and composable

- `web/src/props/makeColorProps.js` replaces `makeTypeProps.js`: the same factory with the key `color`, merging overrides through `useMerge` as today.
- `web/src/composables/useVariant.js` returns `{ variantClass, colorAttrs }`.
- Every component that spread `makeTypeProps` spreads `makeColorProps` and binds `colorAttrs`, or `:data-color="color"` for a component with one look (`ProgressBar`). A component cut from another passes `:color` through to it.

### Stylesheet

- `web/src/styles/app.css`: each `[data-type='X']` block becomes `[data-color='X']`, setting the five `--color*` properties.
- Every scoped rule that reads `--type`, `--type-label`, `--type-tint`, `--type-tint-hover` or `--on-type` reads the matching `--color*` name, in the twelve components that use them plus `Avatar`, `LiveStatus` and `ReadOnlyBadge`.

### Callers

Every caller that passes `type="…"` or `:type="…"` as a color passes `color` (about 50 places), and every `Sheet` or `Toolbar` caller that passes `color` for a fill passes `bg-color`. A component that no longer declares `type` lets it fall through to its root as an HTML attribute, so a missed caller loses its color with no error: the plan's sweep ends with a search for `type=` on every component in `web/src`.

### Components

    TextField.vue    props: type (String, default 'text') in place of inputType; <input :type="props.type">
    Button.vue       props: ...makeColorProps(), ...makeVariantProps(), type (String, validator button|submit|reset, default 'button')
                     root: :type="props.to || props.href ? undefined : props.type"
    Sheet.vue        props: ...makeColorProps(), bgColor (the neutral fill names), borderColor as today
    Toolbar.vue      props: bgColor passed to Sheet as :bg-color
    Divider.vue      props: strong (Boolean, default false); class divider-strong when set
    StatusDot.vue    props: bgColor (String, a CSS color); sets --status-dot-color

## Acceptance Criteria

1. No component in `web/src` declares a `type` prop for its color, and none of `makeTypeProps`, `typeAttrs`, `data-type` (other than TipTap's `taskList`) or a `--type*` custom property is left in `web/src` or `web/tests`.
2. `TextField` renders `<input type="number">` for `type="number"` and `type="text"` with no `type`; `input-type` is gone from `web/src`.
3. `Button` renders `type="button"` by default, `type="submit"` for `type="submit"`, and no `type` attribute when it renders a link.
4. `Sheet` and `Toolbar` take their neutral fill as `bgColor`, `Divider` takes `strong`, and `StatusDot` takes `bgColor`.
5. The guard `colorAndVariantSet.test.js` checks `color` and `variant` on every component and passes.
6. The board looks as it did before, in the light and the dark theme.
7. The `codrasil/coding` guide names `color` and `variant`, and `docs/wiki/coding` is reinstalled from it.
8. `npm run lint`, `npm test` and `npm run build` pass in `web/`.

## Verification Plan

### VP-1: The rename is complete (covers AC 1, 4, 5)
- **Preconditions:** the branch is built.
- **Expectations:** no `type` naming of the color is left, and the clashing `color` props have their new names.
- **Verified when:** a search of `web/src` and `web/tests` finds no `makeTypeProps`, `typeAttrs`, `--type`, `--on-type` or `data-type` outside `BodyEditor.vue`'s `taskList` rule; a search for `type=` and `:type=` on component tags finds only native types (`TextField`, `Button`, plain elements); and the guard test passes.

### VP-2: The native types work (covers AC 2, 3)
- **Preconditions:** the board runs on the branch.
- **Expectations:** the number and date fields keep their native input types, and every Button that is not a link carries `type="button"`.
- **Verified when:** unit tests for `TextField` and `Button` pass for the default, `number`, `submit` and link cases, and the drawer's points field and the sprint dialog's date fields render `input[type=number]` and `input[type=date]` on the running board.

### VP-3: Nothing looks different (covers AC 6)
- **Preconditions:** the board runs on the branch with a seeded project.
- **Expectations:** buttons, chips, badges, banners, fields, toasts, the status dots, the toolbar divider and the sheets look as on `main` in both themes.
- **Verified when:** the user compares the board against `main` and signs off.

### VP-4: The guide and the checks (covers AC 7, 8)
- **Preconditions:** the `codrasil/coding` pull request is merged.
- **Expectations:** the installed guide names `color`, and the checks pass.
- **Verified when:** `docs/wiki/coding/vue/components.md` has no `makeTypeProps` and names `makeColorProps`, and `npm run lint`, `npm test` and `npm run build` exit 0.

## Out of Scope

- Any visible change.
- New color values or variants.
