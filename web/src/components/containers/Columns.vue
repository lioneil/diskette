<script setup>
import { makeLayoutProps } from '@/props/makeLayoutProps.js';

/**
 * A run of blocks in newspaper columns: each column fills from the top before the next starts, and no block is split
 * across two. `Grid` lines blocks up in rows, which leaves a gap under each short one.
 */
const props = defineProps({
  ...makeLayoutProps({ gap: 'x-large' }),
  /** The most columns the blocks take. */
  count: { type: Number, default: 2 },
  /** The narrowest a column gets, as a CSS length; a narrower container takes fewer columns. */
  minWidth: { type: String, default: '240px' },
});
</script>

<template>
  <component
    :is="props.tag"
    :class="['columns', `columns-gap-${props.gap}`]"
    :style="{ '--columns-count': props.count, '--columns-min-width': props.minWidth }"
  >
    <slot />
  </component>
</template>

<style scoped>
.columns {
  columns: var(--columns-count) var(--columns-min-width);
  column-gap: var(--columns-gap);
}

/* Columns have no row gap, so each block carries the space under it, and the last one's is taken back */
.columns > :slotted(*) {
  break-inside: avoid;
  margin-block-end: var(--columns-gap);
}

.columns > :slotted(:last-child) {
  margin-block-end: 0;
}

.columns-gap-none {
  --columns-gap: 0px;
}

.columns-gap-xx-small {
  --columns-gap: var(--space-0-5);
}

.columns-gap-x-small {
  --columns-gap: var(--space-1);
}

.columns-gap-small {
  --columns-gap: var(--space-2);
}

.columns-gap-default {
  --columns-gap: var(--space-3);
}

.columns-gap-large {
  --columns-gap: var(--space-4);
}

.columns-gap-x-large {
  --columns-gap: var(--space-5);
}
</style>
