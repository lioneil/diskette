<script setup>
import Button from '@/components/controls/Button.vue';
import IconX from '@/components/icons/IconX.vue';

/**
 * An icon button that closes something. It renders one `Button`, so a parent's template ref reaches the button
 * element through `$el`, and other attributes pass to the `Button`.
 */
const props = defineProps({
  /** The accessible name of the button. */
  label: { type: String, default: 'Close' },
  /** `x-small`, `small`, `default`, `large` or `x-large`. */
  size: {
    type: /** @type {import('vue').PropType<'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (String),
    default: 'default',
  },
});
</script>

<template>
  <Button icon :size="props.size" :aria-label="props.label"><IconX /></Button>
</template>
