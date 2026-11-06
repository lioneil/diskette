<script setup>
const props = defineProps({
  /** Whether each button takes an equal share of the width. */
  grow: { type: Boolean, default: false },
  /** The space between buttons, on the size scale. */
  gap: {
    type: /** @type {import('vue').PropType<'none' | 'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (
      String
    ),
    default: 'x-small',
  },
});
</script>

<template>
  <div role="group" :class="['button-group', `button-group-gap-${props.gap}`, { 'button-group-grow': props.grow }]">
    <slot />
  </div>
</template>

<style scoped>
.button-group {
  display: inline-flex;
  align-items: center;
}

.button-group-grow {
  display: flex;
}

.button-group-gap-none {
  gap: 0;
}

.button-group-gap-x-small {
  gap: var(--space-1);
}

.button-group-gap-small {
  gap: var(--space-2);
}

.button-group-gap-default {
  gap: var(--space-3);
}

.button-group-gap-large {
  gap: var(--space-4);
}

.button-group-gap-x-large {
  gap: var(--space-5);
}

.button-group-grow :slotted(*) {
  flex: 1;
}
</style>
