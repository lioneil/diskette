<script setup>
const props = defineProps({
  /** Whether the line runs top to bottom and stretches to the height of a flex row. */
  vertical: { type: Boolean, default: false },
  /** The color of the line. */
  color: {
    type: /** @type {import('vue').PropType<'default' | 'strong'>} */ (String),
    default: 'default',
  },
});
</script>

<template>
  <hr
    :class="[
      'divider',
      { 'divider-vertical': props.vertical, [`divider-color-${props.color}`]: props.color !== 'default' },
    ]"
    :aria-orientation="props.vertical ? 'vertical' : undefined"
  />
</template>

<style scoped>
.divider {
  height: 1px;
  margin: 0;
  border: 0;
  background: var(--border);
}

.divider-vertical {
  flex-shrink: 0;
  align-self: stretch;
  width: 1px;
  height: auto;
}

.divider-color-strong {
  background: var(--border-strong);
}
</style>
