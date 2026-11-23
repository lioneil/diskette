<script setup>
import Button from '@/components/controls/Button.vue';
import IconArrowDown from '@/components/icons/IconArrowDown.vue';
import IconArrowUp from '@/components/icons/IconArrowUp.vue';
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue';

/**
 * The button in a sortable column heading: the heading's text and an arrow after it. The arrow points up or down in
 * the accent color while the column is sorted, and is the dim up and down arrow while it is not.
 */
const props = defineProps({
  /** The direction the column is sorted in, or null while it is not sorted. */
  order: { type: /** @type {import('vue').PropType<'asc' | 'desc' | null>} */ (String), default: null },
  /** `end` keeps the left margin of a right-aligned heading, so the narrow column has room for the arrow after the text. */
  align: { type: /** @type {import('vue').PropType<'start' | 'end'>} */ (String), default: 'start' },
});
</script>

<template>
  <Button
    unstyled
    :class="[
      'table-sort-button',
      { 'table-sort-button-sorted': props.order, 'table-sort-button-end': props.align === 'end' },
    ]"
  >
    <slot />
    <IconArrowUp v-if="props.order === 'asc'" size="x-small" class="table-sort-button-arrow" />
    <IconArrowDown v-else-if="props.order === 'desc'" size="x-small" class="table-sort-button-arrow" />
    <IconArrowUpDown v-else size="x-small" class="table-sort-button-arrow" />
  </Button>
</template>

<style scoped>
.table-sort-button {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  max-width: 100%;
  margin: 0 calc(-1 * var(--space-1-5));
  padding: var(--space-1) var(--space-1-5);
  border: 0;
  border-radius: var(--radius-xs);
  background: none;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  cursor: pointer;
}

.table-sort-button-end {
  margin-left: 0;
}

.table-sort-button:hover {
  background: var(--hover);
  color: var(--text);
}

.table-sort-button:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}

.table-sort-button-arrow {
  opacity: 0.6;
}

.table-sort-button-sorted .table-sort-button-arrow {
  color: var(--accent);
  opacity: 1;
}
</style>
