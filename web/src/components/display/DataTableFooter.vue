<script setup>
import Block from '@/components/containers/Block.vue';
import Flex from '@/components/containers/Flex.vue';
import Pagination from '@/components/controls/Pagination.vue';
import SelectField from '@/components/controls/SelectField.vue';
import { useDataTableFooter } from '@/composables/useDataTableFooter.js';

/**
 * The strip under a table's rows: the rows per page menu, the range of rows shown and the page buttons. A change made
 * here is announced once the parent has applied it.
 */
const props = defineProps({
  /** The current page, counted from 1. */
  page: { type: Number, default: 1 },
  /** How many rows a page holds. */
  itemsPerPage: { type: Number, default: 50 },
  /** The page sizes the menu offers. */
  itemsPerPageOptions: { type: /** @type {import('vue').PropType<number[]>} */ (Array), default: () => [25, 50, 100] },
  /** How many rows the table holds across all pages. */
  itemsLength: { type: Number, default: 0 },
});

/**
 * `update:page` is sent with the page pressed. `update:itemsPerPage` is sent with the page size chosen.
 *
 * @type {{(e: 'update:page', page: number): void, (e: 'update:itemsPerPage', itemsPerPage: number): void}}
 */
const emit = defineEmits(['update:page', 'update:itemsPerPage']);

const { range, length, sizeItems, setPage, setItemsPerPage } = useDataTableFooter(
  props,
  (page) => emit('update:page', page),
  (size) => emit('update:itemsPerPage', size),
);
</script>

<template>
  <Flex align="center" wrap gap="small" class="data-table-footer">
    <SelectField
      label="Rows per page"
      name="Rows per page"
      inline
      size="small"
      hide-details
      :items="sizeItems"
      :value="String(props.itemsPerPage)"
      @pick="setItemsPerPage"
      @step="setItemsPerPage"
    />
    <Block tag="span" class="data-table-footer-range">{{ range }}</Block>
    <Pagination
      v-if="length > 1"
      class="data-table-footer-pagination"
      :model-value="props.page"
      :length="length"
      @update:model-value="setPage"
    />
  </Flex>
</template>

<style scoped>
.data-table-footer {
  min-height: 52px;
  padding: var(--space-2) var(--space-4);
  border-top: 1px solid var(--border);
  column-gap: var(--space-5);
  color: var(--text-dim);
  font-size: var(--fs-md);
  font-variant-numeric: tabular-nums;
}
.data-table-footer-range {
  white-space: nowrap;
}
.data-table-footer-pagination {
  margin-left: auto;
}
@media (max-width: 760px) {
  .data-table-footer {
    padding: var(--space-2) var(--space-3) 10px;
    column-gap: var(--space-3);
  }
  .data-table-footer-range {
    margin-left: auto;
  }
  .data-table-footer-pagination {
    margin-left: 0;
  }
}
</style>
