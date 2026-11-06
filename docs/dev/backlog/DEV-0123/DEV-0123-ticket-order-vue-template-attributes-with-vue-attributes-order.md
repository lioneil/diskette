---
title: Order Vue template attributes with vue/attributes-order
type: task
priority: Medium
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-05T14:45:46+08:00
updated: 2026-11-05T14:45:46+08:00
rank: 74752
---

Set one order for attributes on a Vue template tag, enforced and auto-fixed by ESLint, so a tag reads the same in every file. The order goes in `codrasil/coding` as a global standard first, and then `web/` adopts it. The user chose the order on 2026-11-05.

### Scope

**In `codrasil/coding`, merged first:**

- `vue/linting.md`: add the config below to the `eslint.config.js` block beside `vue/block-order` (`:138` in the installed copy), and add a row to the table of what the config turns on (`:318`, the `vue/block-order` row).
- `typescript/linting.md`: add the same config, since that page also lists the Vue rules.
- `vue/components.md`: add a rule entry with the order and the full sample, in the form of the block order entry (`:117`, `**Enforced by:** \`vue/block-order\``).
- `vue/overrides.md`: record the two differences from the Vue style guide's order: bindings come before static attributes, and events come after content.
- Reorder any example in the guide pages that breaks the new order.

**In this repository, after that merge:**

- Reinstall the guide with the repository's `install.sh`. `docs/wiki/coding/` is never edited by hand.
- Add the config to the `src/**/*.{js,vue}` block in `web/eslint.config.js`, beside `vue/block-order` (`:41`). It replaces the default order from `flat/recommended`.
- Run the auto-fix over `web/src`, then format with Prettier.
- Fix the 2 reports the auto-fix leaves, in `web/src/components/controls/TextArea.vue:38` and `web/src/components/controls/TextField.vue:57`. Each is the `:class` on the root `Flex`, after `v-bind="rootAttrs"`. The rule withholds the fix because the move crosses `v-bind`. Vue merges `class`, so moving `:class` above `direction` changes nothing, and `v-bind="rootAttrs"` stays after `gap` so a caller's `gap` still wins.
- Add no entries to `web/eslint-suppressions.json` for this rule.

### The rule

`vue/attributes-order` from `eslint-plugin-vue`. Attributes in one group sort alphabetically, and a binding sorts by its name without the `:`.

```js
'vue/attributes-order': ['error', {
  order: [
    'DEFINITION', 'LIST_RENDERING', 'CONDITIONALS', 'RENDER_MODIFIERS', 'GLOBAL',
    ['UNIQUE', 'SLOT'], 'TWO_WAY_BINDING', 'OTHER_DIRECTIVES',
    'ATTR_DYNAMIC', ['ATTR_STATIC', 'ATTR_SHORTHAND_BOOL'], 'CONTENT', 'EVENTS',
  ],
  alphabetical: true,
}],
```

| # | Group | Attributes |
|---|---|---|
| 1 | Definition | `is`, `:is` |
| 2 | List | `v-for` |
| 3 | Conditionals | `v-if`, `v-else-if`, `v-else`, `v-show`, `v-cloak` |
| 4 | Render modifiers | `v-once`, `v-pre` |
| 5 | Global | `id`, `:id` |
| 6 | Unique and slot | `key`, `:key`, `ref`, `:ref`, `v-slot` or `#name`, `slot`, `slot-scope` |
| 7 | Two-way binding | `v-model` |
| 8 | Other directives | `v-tooltip` and other custom directives |
| 9 | Bindings | `:label`, `:class` and so on |
| 10 | Static and boolean | `class`, `name`, `required` and so on |
| 11 | Content | `v-text`, `v-html` |
| 12 | Events | `@click` and so on |

### Sample

The first tag carries every group, as a reference. The rest are realistic. This sample reports nothing under the config above.

```vue
<template>
  <component
    :is="panel"
    v-for="ticket in tickets"
    v-show="visible"
    v-once
    id="ticket-panel"
    :key="ticket.code"
    ref="panelRef"
    v-model="title"
    v-tooltip="hint"
    :aria-label="label"
    :class="{ open }"
    :name="fieldName"
    aria-live="polite"
    class="ticket-panel"
    disabled
    name="title"
    v-text="summary"
    @blur="commit"
    @click.stop="toggle"
    @update:model-value="save"
  />

  <Flex v-if="ticket" :gap="8" align="center" class="ticket-title" @click="open">
    <TextField
      id="title"
      ref="field"
      v-model="title"
      :error-messages="error"
      :label="label"
      class="ticket-title-field"
      name="title"
      required
      @blur="commit"
      @keydown.esc="cancel"
    />
  </Flex>

  <Button v-else-if="canAdd" :disabled="busy" size="small" @click="add">Add</Button>

  <Modal v-else v-bind="$attrs" :max-width="440" class="ticket-modal" @close="close">
    <template #actions="{ busy }">
      <Button :disabled="busy" type="submit">Save</Button>
    </template>
  </Modal>

  <input :id="inputId" :value="value" autofocus class="text-field-input" type="text" @input="update" />
</template>
```

### Decisions

Settled with the user on 2026-11-05:

- Events go last, after the static attributes and content.
- `name` has no position of its own. The rule's groups cannot single it out, and a local rule or `prettier-plugin-organize-attributes` were the alternatives considered. So `:name` sorts with the bindings and `name="x"` with the static attributes.
- Directives, `ref` and `key` keep the rule's default positions, so `v-if` and `v-for` come before `id`, and `v-model` comes before the bindings.
- `class` and `:class` are in different groups, so they do not stay side by side. The same applies to any other static and bound pair.

### Notes

- Size: a read-only trial at `ec501b3` gave 920 reports in 144 files of `web/src`. All but the 2 above can be auto-fixed.
- Timing: the auto-fix changes most Vue files, so merge it while no other `web/` branch is open.
- The rule usually leaves `v-bind="object"` where it is, because in Vue 3 the later attribute wins and a move can change which value applies.
- Sorting is case-sensitive, so a camelCase attribute name sorts by its character codes.

**Done when:** `codrasil/coding` documents the order in the pages above, the reinstalled `docs/wiki/coding/` matches it, `web/eslint.config.js` sets the config, `npm run lint`, `npm run lint:rules`, the web tests and the build pass with no new suppressions, and the `web/src` diff changes only attribute order.
