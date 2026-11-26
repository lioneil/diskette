<script setup>
import Chip from '@/components/containers/Chip.vue';
import { useLabels } from '@/composables/useLabels.js';

/** A label as a tinted chip. With `closable` it draws a button that asks to remove the label. */
const props = defineProps({
  /** The label's name, drawn on the chip, which also picks its tint. */
  text: { type: String, required: true },
  /** `small` or `default`. */
  size: { type: /** @type {import('vue').PropType<'small' | 'default'>} */ (String), default: 'default' },
  /** Draws a close button inside the chip. */
  closable: { type: Boolean, default: false },
});

/**
 * `close` is sent when the close button is pressed.
 *
 * @type {{ (event: 'close'): void }}
 */
const emit = defineEmits(['close']);

const { labelColor } = useLabels();
</script>

<template>
  <Chip
    :color="labelColor(props.text)"
    :size="props.size"
    :closable="props.closable"
    :close-label="`Remove label ${props.text}`"
    @click:close="emit('close')"
  >
    {{ props.text }}
  </Chip>
</template>
