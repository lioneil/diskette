<script setup>
import { computed } from 'vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import FieldChipContent from '@/components/ticket/FieldChipContent.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { makeItemsProps } from '@/props/makeItemsProps.js';
import { makeTypeProps } from '@/props/makeTypeProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

// One of a ticket's fields as a compact chip: the slot holds its glyph and value, and label, such as
// "Priority: High", is its accessible name and tooltip. With items it opens that menu; without, it emits open for
// the popover it opens, and expanded says the popover is shown. readOnly makes it plain text, and to makes it
// a link instead.
const props = defineProps(
  makeTypeProps(
    makeVariantProps(
      makeItemsProps({
        /** The field the chip shows; the chip carries it as `data-f`. */
        field: { type: String, required: true },
        /** The chip's accessible name and tooltip, such as "Priority: High". */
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
        /** The role of the menu's items. */
        role: { type: String, default: 'menuitemradio' },
        /** Whether the popover the chip opens is shown. */
        expanded: { type: Boolean, default: false },
        /** Draws the chip as plain text. */
        readOnly: { type: Boolean, default: false },
        /** A route the chip links to. */
        to: { type: String, default: null },
        /** `error` draws the chip in the error color. */
        type: { type: /** @type {import('vue').PropType<'error' | null>} */ (String), default: null },
        /** `outline` has a solid border, `plain` has none, and `dashed` has a dashed border for an add action. */
        variant: {
          type: /** @type {import('vue').PropType<'outline' | 'plain' | 'dashed'>} */ (String),
          default: 'outline',
        },
      }),
    ),
  ),
);

/**
 * `pick` and `step` pass the menu's events, and `open` is sent when the chip that opens a popover is pressed.
 *
 * @type {{ (event: 'pick', value: string): void, (event: 'step', value: string): void, (event: 'open'): void }}
 */
const emit = defineEmits(['pick', 'step', 'open']);
defineOptions({ inheritAttrs: false });

const name = computed(() => props.label.split(': ')[0]);
const opens = computed(() => `Open ${name.value.toLowerCase()} `);

/** The class of each variant's look; the outline look is the chip's own. */
const VARIANT_CLASS = { outline: null, plain: 'field-chip-plain', dashed: 'field-chip-dashed' };
const chipClass = computed(() => [
  'field-chip',
  VARIANT_CLASS[props.variant],
  { 'field-chip-error': props.type === 'error' },
]);
</script>

<template>
  <Flex
    v-if="readOnly && !to"
    v-bind="$attrs"
    tag="span"
    inline
    align="center"
    :class="[chipClass, 'field-chip-static', { 'field-chip-prepended': $slots.prepend }]"
    :title="label"
    :data-f="field"
  >
    <VisuallyHidden>{{ label }}</VisuallyHidden>
    <Block tag="span" class="field-chip-shown" aria-hidden="true">
      <FieldChipContent>
        <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
        <slot />
      </FieldChipContent>
    </Block>
  </Flex>
  <DropMenu
    v-else-if="items && !to"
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
        variant="plain"
        :class="[chipClass, { 'field-chip-prepended': $slots.prepend }]"
        :data-f="field"
        aria-haspopup="menu"
        :aria-expanded="open"
        :aria-label="label"
        :title="label"
        @click="toggle"
        @keydown="keys"
      >
        <FieldChipContent>
          <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
          <slot />
        </FieldChipContent>
      </Button>
    </template>
    <template #type="{ item }"><TypeGlyph :type="item.type" /></template>
    <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
  </DropMenu>
  <Button
    v-else-if="to"
    v-bind="$attrs"
    variant="plain"
    :to="to"
    :class="[chipClass, { 'field-chip-prepended': $slots.prepend }]"
    :data-f="field"
    :title="label"
  >
    <VisuallyHidden>{{ opens }}</VisuallyHidden>
    <FieldChipContent>
      <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
      <slot />
    </FieldChipContent>
  </Button>
  <Button
    v-else
    v-bind="$attrs"
    variant="plain"
    :class="[chipClass, { 'field-chip-prepended': $slots.prepend }]"
    :data-f="field"
    aria-haspopup="dialog"
    :aria-expanded="expanded"
    :aria-label="label"
    :title="label"
    @click="emit('open')"
  >
    <FieldChipContent>
      <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
      <slot />
    </FieldChipContent>
  </Button>
</template>

<style scoped>
.field-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  max-width: 100%;
  padding: 2px 8px;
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
button.field-chip:hover,
a.field-chip:hover,
.field-chip[aria-expanded='true'] {
  background: var(--hover);
  border-color: var(--border-strong);
}
.field-chip[aria-expanded='true'] {
  border-color: var(--accent);
}
.field-chip-static {
  cursor: default;
}
.field-chip-shown {
  display: contents;
}
.field-chip-prepended {
  padding-left: 5px;
}
.field-chip-error {
  --field-chip-prepend-color: var(--error);
  color: var(--error);
  border-color: color-mix(in srgb, var(--error) 40%, var(--border));
}
.field-chip-plain {
  padding: 2px 3px;
  border-color: transparent;
}
.field-chip-dashed {
  padding-left: 6px;
  color: var(--text-dim);
  border-style: dashed;
}
.field-chip-dashed:hover {
  --field-chip-prepend-color: var(--text);
  color: var(--text);
}

@media (max-width: 760px) {
  .field-chip {
    min-height: 34px;
  }
}
</style>
