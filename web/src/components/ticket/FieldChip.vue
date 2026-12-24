<script setup>
import { computed, useTemplateRef } from 'vue';
import Button from '@/components/controls/Button.vue';
import DropMenu from '@/components/containers/DropMenu.vue';
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import VisuallyHidden from '@/components/display/VisuallyHidden.vue';
import FieldChipContent from '@/components/ticket/FieldChipContent.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useFieldChip } from '@/composables/useFieldChip.js';
import { useVariant } from '@/composables/useVariant.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';
import { makeSearchableProps } from '@/props/makeSearchableProps.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

// One of a ticket's fields as a compact chip: the slot holds its glyph and value, and ariaLabel, such as
// "Priority: High", is its accessible name and tooltip. With items it opens that menu; without, it emits open for
// the popover it opens, and expanded says the popover is shown. A shortcut is added to the tooltip of a chip that
// opens something. readOnly makes it plain text, and to makes it a link instead.
const props = defineProps({
  ...makeColorProps(),
  ...makeVariantProps({ variant: 'outline' }),
  ...makeSearchableProps(),
  ...makeItemsProps({
    /** The menu's items; the chip opens a popover instead when there are none. */
    items: () => /** @type {import('@/composables/useDropMenu.js').MenuItem[] | null} */ (null),
    /** The key of an item that holds its label. */
    itemTitle: 'label',
    /** The key of an item that identifies it. */
    itemValue: 'key',
  }),
  /** The field the chip shows; the chip carries it as `data-field`. */
  field: { type: String, required: true },
  /**
   * The accessible name, which a caller writes as `aria-label`, written as hidden text and shown, with the shortcut, as
   * the tooltip, such as `Priority: High`.
   */
  ariaLabel: { type: String, required: true },
  /** The role of the menu's items. */
  role: { type: String, default: 'menuitemradio' },
  /** Whether the popover the chip opens is shown. */
  expanded: { type: Boolean, default: false },
  /** Draws the chip as plain text. */
  readOnly: { type: Boolean, default: false },
  /** A route the chip links to. */
  to: { type: String, default: null },
  /** The key that opens the chip's menu or popover, shown in its tooltip and as aria-keyshortcuts. */
  shortcut: { type: String, default: null },
  /** Pulls the chip left by its own padding, so its content starts at the edge of the text around it. */
  flush: { type: Boolean, default: false },
  /** Expands the chip to the full width it is in. */
  block: { type: Boolean, default: false },
  /** Whether Down on the closed chip opens its menu, and the arrows do not step the choice. */
  openOnArrow: { type: Boolean, default: false },
});

/**
 * `pick` and `step` pass the menu's events, and `open` is sent when the chip that opens a popover is pressed.
 *
 * @type {{ (event: 'pick', value: string): void, (event: 'step', value: string): void, (event: 'open'): void }}
 */
const emit = defineEmits(['pick', 'step', 'open']);
defineOptions({ inheritAttrs: false });

const name = computed(() => props.ariaLabel.split(': ')[0]);
const tip = computed(() => (props.shortcut ? `${props.ariaLabel} (${props.shortcut})` : props.ariaLabel));
const opens = computed(() => `Open ${name.value.toLowerCase()} `);

const trigger = useTemplateRef('trigger');
const { open, element } = useFieldChip(trigger);
defineExpose({ open, element });

const { variantClass, colorAttrs } = useVariant(props, 'field-chip');
const chipClass = computed(() => ['field-chip', variantClass.value]);
</script>

<template>
  <Flex
    v-if="readOnly && !to"
    v-bind="{ ...$attrs, ...colorAttrs }"
    :class="[
      chipClass,
      'field-chip-static',
      { 'field-chip-prepended': $slots.prepend, 'field-chip-flush': props.flush, 'field-chip-block': props.block },
    ]"
    :data-field="field"
    :inline="!props.block"
    :title="ariaLabel"
    align="center"
    tag="span"
  >
    <VisuallyHidden>{{ ariaLabel }}</VisuallyHidden>
    <Block aria-hidden="true" class="field-chip-shown" tag="span">
      <FieldChipContent>
        <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
        <slot />
      </FieldChipContent>
    </Block>
  </Flex>
  <DropMenu
    v-else-if="items && !to"
    :item-title="itemTitle"
    :item-value="itemValue"
    :items="items"
    :keep-open="false"
    :name="name"
    :open-on-arrow="openOnArrow"
    :role="role"
    :search-aria-label="searchAriaLabel"
    :searchable="searchable"
    @pick="emit('pick', $event)"
    @step="emit('step', $event)"
  >
    <template #trigger="{ open: shown, toggle, keys }">
      <Button
        ref="trigger"
        v-bind="$attrs"
        :aria-expanded="shown"
        :aria-keyshortcuts="shortcut || undefined"
        :aria-label="ariaLabel"
        :class="[
          chipClass,
          { 'field-chip-prepended': $slots.prepend, 'field-chip-flush': props.flush, 'field-chip-block': props.block },
        ]"
        :color="color"
        :data-field="field"
        :title="tip"
        aria-haspopup="menu"
        unstyled
        @click="toggle"
        @keydown="keys"
      >
        <FieldChipContent>
          <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
          <slot />
        </FieldChipContent>
      </Button>
    </template>
    <template #type="{ item }"><TypeGlyph :ticket-type="item.type" /></template>
    <template #priority="{ item }"><PriorityMark :level="item.prio" /></template>
  </DropMenu>
  <Button
    v-else-if="to"
    v-bind="$attrs"
    :class="[
      chipClass,
      { 'field-chip-prepended': $slots.prepend, 'field-chip-flush': props.flush, 'field-chip-block': props.block },
    ]"
    :color="color"
    :data-field="field"
    :title="ariaLabel"
    :to="to"
    unstyled
  >
    <VisuallyHidden>{{ opens }}</VisuallyHidden>
    <FieldChipContent>
      <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
      <slot />
    </FieldChipContent>
  </Button>
  <Button
    v-else
    ref="trigger"
    v-bind="$attrs"
    :aria-expanded="expanded"
    :aria-keyshortcuts="shortcut || undefined"
    :aria-label="ariaLabel"
    :class="[
      chipClass,
      { 'field-chip-prepended': $slots.prepend, 'field-chip-flush': props.flush, 'field-chip-block': props.block },
    ]"
    :color="color"
    :data-field="field"
    :title="tip"
    aria-haspopup="dialog"
    unstyled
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
  --field-chip-prepend-color: var(--color-label);
  --field-chip-padding-start: 8px;
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  max-width: 100%;
  padding: 2px 8px;
  padding-inline-start: var(--field-chip-padding-start);
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  background: none;
  color: var(--color);
  font: inherit;
  font-size: var(--fs-sm);
  line-height: 1.2;
  text-decoration: none;
  cursor: pointer;
  transition:
    border-color var(--dur-instant) var(--ease),
    background var(--dur-instant) var(--ease);
}
.field-chip-static {
  cursor: default;
}
.field-chip-shown {
  display: contents;
}
.field-chip-prepended {
  --field-chip-padding-start: 5px;
}
.field-chip-flush {
  margin-inline-start: calc(-1 * var(--field-chip-padding-start));
}
/* A block chip fills its row. A button keeps its content's width even as a block, so the width is set; with flush it
   also covers the padding it is pulled left by, to end at the row's right edge. */
.field-chip-block {
  display: flex;
  width: 100%;
  max-width: none;
}
.field-chip-block.field-chip-flush {
  width: calc(100% + var(--field-chip-padding-start));
}

/* Outline: a border at 40% of the color, the neutral hover, and the accent border when open */
.field-chip-variant-outline {
  border-color: color-mix(in srgb, var(--color) 40%, var(--border));
}
.field-chip-variant-outline[data-color='default'] {
  border-color: var(--border);
}
button.field-chip-variant-outline:hover,
a.field-chip-variant-outline:hover,
.field-chip-variant-outline[aria-expanded='true'] {
  background: var(--hover);
  border-color: var(--border-strong);
}
.field-chip-variant-outline[aria-expanded='true'] {
  border-color: var(--accent);
}

/* Solid: the color as the fill, one brightness step on hover and when open */
.field-chip-variant-solid {
  --field-chip-prepend-color: var(--on-color);
  background: var(--color);
  color: var(--on-color);
}
button.field-chip-variant-solid:hover,
a.field-chip-variant-solid:hover,
.field-chip-variant-solid[aria-expanded='true'] {
  filter: var(--hover-filter);
}
/* The default color is the white chip with a gray border, as on Button */
.field-chip-variant-solid[data-color='default'] {
  --field-chip-prepend-color: var(--text-dim);
  background: var(--surface);
  border-color: var(--border-strong);
  color: var(--text);
}
button.field-chip-variant-solid[data-color='default']:hover,
a.field-chip-variant-solid[data-color='default']:hover,
.field-chip-variant-solid[data-color='default'][aria-expanded='true'] {
  filter: none;
  background: var(--hover);
}
.field-chip-variant-solid[data-color='default'][aria-expanded='true'] {
  border-color: var(--accent);
}

/* Soft: the tint as the fill, the deeper tint on hover and when open, and the accent border when open */
.field-chip-variant-soft {
  background: var(--color-tint);
  color: color-mix(in srgb, var(--color-label) 70%, var(--text));
}
button.field-chip-variant-soft:hover,
a.field-chip-variant-soft:hover,
.field-chip-variant-soft[aria-expanded='true'] {
  background: var(--color-tint-hover);
}
.field-chip-variant-soft[aria-expanded='true'] {
  border-color: var(--accent);
}

/* Ghost: no border and no fill at rest; the neutral hover background on hover and while open */
button.field-chip-variant-ghost:hover,
a.field-chip-variant-ghost:hover,
.field-chip-variant-ghost[aria-expanded='true'] {
  background: var(--field-chip-hover, var(--hover));
}

/* Plain: no box at all, at rest, on hover and when open */
.field-chip-variant-plain {
  --field-chip-padding-start: 3px;
  padding: 2px 3px;
}

@media (max-width: 760px) {
  .field-chip {
    min-height: 34px;
  }
}
</style>
