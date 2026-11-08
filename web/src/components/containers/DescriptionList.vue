<script setup>
import { computed } from 'vue';

const props = defineProps({
  /** The `grid-template-columns` value that sets the term and details columns. */
  columns: { type: String, default: 'auto 1fr' },
  /** The space between rows, on the size scale. */
  gap: {
    type: /** @type {import('vue').PropType<'none' | 'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (
      String
    ),
    default: 'small',
  },
  /** The space between the term and details columns, on the size scale. */
  columnGap: {
    type: /** @type {import('vue').PropType<'none' | 'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (
      String
    ),
    default: 'large',
  },
});

const gaps = {
  none: '0',
  'x-small': 'var(--space-1)',
  small: 'var(--space-2)',
  default: 'var(--space-3)',
  large: 'var(--space-4)',
  'x-large': 'var(--space-5)',
};

const style = computed(() => ({
  '--description-list-columns': props.columns,
  '--description-list-gap': gaps[props.gap],
  '--description-list-column-gap': gaps[props.columnGap],
}));
</script>

<template>
  <dl class="description-list" :style="style"><slot /></dl>
</template>

<style scoped>
.description-list {
  display: grid;
  grid-template-columns: var(--description-list-columns);
  gap: var(--description-list-gap) var(--description-list-column-gap);
  margin: 0;
  font-size: var(--fs-md);
  color: var(--text);
}
</style>
