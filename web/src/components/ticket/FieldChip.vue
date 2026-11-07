<script setup>
import { computed } from 'vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { makeItemsProps } from '@/props/makeItemsProps.js';

// One of a ticket's fields as a compact chip: the slot holds its glyph and value, and label, such as
// "Priority: High", is its accessible name and tooltip. With items it opens that menu; without, it emits open for
// the popover it opens, and expanded says the popover is shown. readOnly makes it plain text, and to makes it
// a link instead.
const props = defineProps(
  makeItemsProps({
    field: { type: String, required: true },
    label: { type: String, required: true },
    /** The menu's items; the chip opens a popover instead when there are none. */
    items: {
      type: /** @type {import('vue').PropType<import('@/composables/useDropMenu.js').MenuItem[] | null>} */ (Array),
      default: null,
    },
    /** The key of an item that holds its label. */
    itemTitle: { type: String, default: 'label' },
    /** The key of an item that identifies it. */
    itemValue: { type: String, default: 'key' },
    role: { type: String, default: 'menuitemradio' },
    expanded: { type: Boolean, default: false },
    readOnly: { type: Boolean, default: false },
    to: { type: String, default: null },
  }),
);
const emit = defineEmits(['pick', 'step', 'open']);
defineOptions({ inheritAttrs: false });

const name = computed(() => props.label.split(': ')[0]);
const opens = computed(() => `Open ${name.value.toLowerCase()} `);
</script>

<template>
  <router-link v-if="to" v-bind="$attrs" class="dk-prop" :to="to" :title="label" :data-f="field"
    ><span class="sr-only">{{ opens }}</span
    ><slot
  /></router-link>
  <span v-else-if="readOnly" v-bind="$attrs" class="dk-prop dk-static" :title="label" :data-f="field"
    ><span class="sr-only">{{ label }}</span
    ><span class="dk-shown" aria-hidden="true"><slot /></span
  ></span>
  <DropMenu
    v-else-if="items"
    :items="items"
    :item-title="itemTitle"
    :item-value="itemValue"
    :role="role"
    :keep-open="false"
    :name="name"
    @pick="emit('pick', $event)"
    @step="emit('step', $event)"
  >
    <template #trigger="{ open, toggle, keys }">
      <Button
        v-bind="$attrs"
        variant="bare"
        class="dk-prop"
        :data-f="field"
        aria-haspopup="menu"
        :aria-expanded="open"
        :aria-label="label"
        :title="label"
        @click="toggle"
        @keydown="keys"
      >
        <slot />
      </Button>
    </template>
    <template #type="{ item }"><TypeGlyph :type="item.type" /></template>
    <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
  </DropMenu>
  <Button
    v-else
    v-bind="$attrs"
    variant="bare"
    class="dk-prop"
    :data-f="field"
    aria-haspopup="dialog"
    :aria-expanded="expanded"
    :aria-label="label"
    :title="label"
    @click="emit('open')"
  >
    <slot />
  </Button>
</template>

<style scoped>
.dk-prop {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 28px;
  max-width: 100%;
  padding: 2px 8px 2px 5px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: none;
  color: var(--text);
  font: inherit;
  font-size: var(--fs-sm);
  line-height: 1.2;
  text-decoration: none;
  cursor: pointer;
  transition:
    border-color var(--dur-instant) var(--ease),
    background var(--dur-instant) var(--ease);
}
button.dk-prop:hover,
a.dk-prop:hover,
.dk-prop[aria-expanded='true'] {
  background: var(--hover);
  border-color: var(--border-strong);
}
.dk-prop[aria-expanded='true'] {
  border-color: var(--accent);
}
.dk-prop.dk-static {
  cursor: default;
}
.dk-shown {
  display: contents;
}
.dk-prop:not(:has(.dk-slot)) {
  padding-left: 8px;
}
.dk-prop.dk-overdue {
  color: var(--error);
  border-color: color-mix(in srgb, var(--error) 40%, var(--border));
}
.dk-prop.dk-labs {
  gap: 4px;
  padding: 2px 3px;
  border-color: transparent;
}
.dk-prop.dk-add {
  padding-left: 6px;
  color: var(--text-dim);
  border-style: dashed;
}
.dk-prop.dk-add:hover {
  color: var(--text);
}

@media (max-width: 760px) {
  .dk-prop {
    min-height: 34px;
  }
}
</style>
