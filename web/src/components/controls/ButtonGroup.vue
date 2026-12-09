<script setup>
import { makeGapProps } from '@/props/makeGapProps.js';
import { makeWrapProps } from '@/props/makeWrapProps.js';

/** A row of buttons. */
const props = defineProps({
  ...makeGapProps({ gap: 'x-small' }),
  ...makeWrapProps(),
  /** Whether each button takes an equal share of the width. */
  grow: { type: Boolean, default: false },
});
</script>

<template>
  <div
    role="group"
    :class="[
      'button-group',
      `button-group-gap-${props.gap}`,
      { 'button-group-grow': props.grow, 'button-group-wrap': props.wrap },
    ]"
  >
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

.button-group-wrap {
  flex-wrap: wrap;
}

/* A wrapping row sizes each button by its content, then shares the leftover width. */
.button-group-grow.button-group-wrap :slotted(*) {
  flex: 1 1 auto;
}
</style>
