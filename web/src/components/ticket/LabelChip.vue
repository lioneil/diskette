<script setup>
import { computed } from 'vue';
import Chip from '@/components/containers/Chip.vue';
import { useLabels } from '@/composables/useLabels.js';

/** A label as a tinted chip. With `closable` it draws a button that asks to remove the label. */
const props = defineProps({
  /** The label's name, which also picks its tint. */
  label: { type: String, required: true },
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

const { labelClass } = useLabels();
const tint = computed(
  () => /** @type {'secondary' | 'editor' | 'bug' | 'models' | 'ux' | 'infra'} */ (labelClass(props.label)),
);
</script>

<template>
  <Chip
    :color="tint"
    :size="props.size"
    :closable="props.closable"
    :close-label="`Remove label ${props.label}`"
    @click:close="emit('close')"
  >
    {{ props.label }}
  </Chip>
</template>
