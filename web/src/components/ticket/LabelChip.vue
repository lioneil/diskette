<script setup>
import { computed } from 'vue';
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

const { labelColor, labelStripe } = useLabels();

const stripe = computed(() => labelStripe(props.text));
</script>

<template>
  <Chip
    :class="{ 'label-chip-striped': stripe }"
    :style="
      stripe
        ? { '--label-stripe': `var(--label-${stripe})`, '--label-stripe-soft': `var(--label-${stripe}-soft)` }
        : undefined
    "
    :color="labelColor(props.text)"
    :size="props.size"
    :closable="props.closable"
    :close-label="`Remove label ${props.text}`"
    @click:close="emit('close')"
  >
    {{ props.text }}
  </Chip>
</template>

<style scoped>
/* A retro theme gives each label one of seven stripes: the chip's color, label color and tint come from the stripe, and its text is the stripe color itself, which the token tests hold to 4.5:1 on its fill. This rule ties with Chip's soft color rule at equal specificity and wins because this component's styles load after Chip's, which it imports. */
.label-chip-striped {
  --color: var(--label-stripe);
  --color-label: var(--label-stripe);
  --color-tint: var(--label-stripe-soft);
  --color-tint-hover: var(--label-stripe-soft);
  color: var(--color-label);
}
</style>
