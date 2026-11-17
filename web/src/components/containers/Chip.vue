<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import IconX from '@/components/icons/IconX.vue';
import { useVariant } from '@/composables/useVariant.js';
import { makeColorProps } from '@/props/makeColorProps.js';
import { makeVariantProps } from '@/props/makeVariantProps.js';

/**
 * A small tinted pill, such as a label. With `closable` it draws a button that removes it. The text ends in an ellipsis
 * when the chip is squeezed.
 */
const props = defineProps({
  ...makeColorProps(),
  ...makeVariantProps(),
  /** `small` or `default`. */
  size: { type: /** @type {import('vue').PropType<'small' | 'default'>} */ (String), default: 'default' },
  /** Draws a close button inside the chip. */
  closable: { type: Boolean, default: false },
  /** The accessible name of the close button. */
  closeLabel: { type: String, default: 'Remove' },
});

/**
 * `click:close` is sent with the click when the close button is pressed.
 *
 * @type {{ (event: 'click:close', value: MouseEvent): void }}
 */
const emit = defineEmits(['click:close']);

const { variantClass } = useVariant(props, 'chip');
</script>

<template>
  <Sheet
    tag="span"
    :color="color"
    :variant="variant"
    rounded="x-small"
    :class="['chip', variantClass, `chip-${props.size}`, { 'chip-closable': props.closable }]"
  >
    <Flex tag="span" inline align="center" gap="none" class="chip-content">
      <Block tag="span" class="chip-text"><slot /></Block>
      <Button
        v-if="props.closable"
        unstyled
        class="chip-close"
        :aria-label="props.closeLabel"
        @click="emit('click:close', $event)"
      >
        <Flex tag="span" align="center" justify="center" class="chip-close-icon"><IconX size="x-small" /></Flex>
      </Button>
    </Flex>
  </Sheet>
</template>

<style scoped>
.chip {
  display: inline-flex;
  padding: 0 7px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.chip-content {
  min-width: 0;
}

.chip-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chip-default {
  height: 22px;
}

.chip-small {
  height: 20px;
}

.chip-closable {
  padding-right: 2px;
}

/* Soft: the color pulled 70% toward the text color; the default color keeps the dim label */
.chip-variant-soft {
  color: color-mix(in srgb, var(--color-label) 70%, var(--text));
}

.chip-variant-soft[data-color='default'] {
  color: var(--color-label);
}

.chip-variant-outline {
  color: var(--color-label);
}

.chip-variant-ghost {
  color: var(--color-label);
}

/* No box: the label lines up with the text around it */
.chip-variant-plain {
  padding: 0;
  color: var(--color);
}

.chip-close {
  width: 18px;
  height: 18px;
  margin-left: 2px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  opacity: 0.7;
  cursor: pointer;
}

.chip-close-icon {
  width: 100%;
  height: 100%;
}

.chip-close:hover,
.chip-close:focus-visible {
  opacity: 1;
  background: color-mix(in srgb, currentColor 16%, transparent);
}
</style>
