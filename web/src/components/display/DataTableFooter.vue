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
  itemsPerPage: { type: Number, default: 10 },
  /** The page sizes the menu offers. */
  itemsPerPageOptions: {
    type: /** @type {import('vue').PropType<number[]>} */ (Array),
    default: () => [10, 25, 50, 100],
  },
  /** How many rows the table holds across all pages. */
  itemsLength: { type: Number, default: 0 },
  /** How many pages the rows fill, at least 1. */
  pageCount: { type: Number, default: 1 },
});

/**
 * `update:page` is sent with the page pressed. `update:itemsPerPage` is sent with the page size chosen.
 *
 * @type {{(e: 'update:page', page: number): void, (e: 'update:itemsPerPage', itemsPerPage: number): void}}
 */
const emit = defineEmits(['update:page', 'update:itemsPerPage']);

const { range, sizeItems, setPage, setItemsPerPage } = useDataTableFooter(
  props,
  (page) => emit('update:page', page),
  (size) => emit('update:itemsPerPage', size),
);
</script>

<template>
  <Flex align="center" justify="space-between" wrap gap="small" class="data-table-footer">
    <Flex align="center" gap="x-large" class="data-table-footer-summary">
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
    </Flex>
    <Pagination
      v-if="props.pageCount > 1"
      :model-value="props.page"
      :length="props.pageCount"
      @update:model-value="setPage"
    />
  </Flex>
</template>

<style scoped>
.data-table-footer {
  min-height: 52px;
  padding: var(--space-2) var(--space-4);
  border-top: 1px solid var(--border);
  color: var(--text-dim);
  font-size: var(--fs-md);
  font-variant-numeric: tabular-nums;
}
.data-table-footer-range {
  white-space: nowrap;
}
@media (max-width: 760px) {
  .data-table-footer {
    padding: var(--space-2) var(--space-3);
  }
  .data-table-footer-summary {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
