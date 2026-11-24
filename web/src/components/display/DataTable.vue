<script setup>
import { useTemplateRef } from 'vue';
import Sheet from '@/components/containers/Sheet.vue';
import DataTableFooter from '@/components/display/DataTableFooter.vue';
import PlainTable from '@/components/display/PlainTable.vue';
import TableBody from '@/components/display/TableBody.vue';
import TableCell from '@/components/display/TableCell.vue';
import TableHead from '@/components/display/TableHead.vue';
import TableRow from '@/components/display/TableRow.vue';
import TableSortButton from '@/components/display/TableSortButton.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useDataTable } from '@/composables/useDataTable.js';
import { useSplitAttrs } from '@/composables/useSplitAttrs.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

/**
 * A table of items with sortable headings and rows that move focus with the arrow keys. At 760 px and narrower a table
 * with `stack` set draws each row as two lines, with one heading for each cell a row draws, and hides the heading row
 * from the screen and from the Tab order, not from assistive technology.
 */
const props = defineProps({
  ...makeItemsProps({ itemValue: { default: 'id' } }),
  /** The columns: the key each cell reads, its heading, its width in pixels, whether it sorts, its alignment, whether it leads a stacked row, whether a stacked row leaves it out, and whether a stacked row puts it and the cells after it at the right end. */
  headers: {
    type: /** @type {import('vue').PropType<{ key: string, title: string, width?: number, sortable?: boolean, align?: 'start' | 'end', primary?: boolean, stackHidden?: boolean, stackEnd?: boolean }[]>} */ (
      Array
    ),
    required: true,
  },
  /** The sort, one entry: the key and the direction. */
  sortBy: {
    type: /** @type {import('vue').PropType<{ key: string, order: 'asc' | 'desc' }[]>} */ (Array),
    default: () => [],
  },
  /** Whether a third press on the sorted heading keeps a sort, so the table always has one. */
  mustSort: { type: Boolean, default: false },
  /** A comparison for the values of a key, used in place of the default one. */
  customKeySort: {
    type: /** @type {import('vue').PropType<Record<string, (a: unknown, b: unknown) => number>>} */ (Object),
    default: () => ({}),
  },
  /** The caption, read by assistive technology and visually hidden. */
  caption: { type: String, default: '' },
  /** Whether each row stacks into two lines at 760 px and narrower. */
  stack: { type: Boolean, default: false },
  /** Whether the rows are loading; the body is eight skeleton rows, or the loading slot when one is given. */
  loading: { type: Boolean, default: false },
  /** The text the body shows when there are no items. */
  noDataText: { type: String, default: 'No data' },
  /** The current page, counted from 1. */
  page: { type: Number, default: 1 },
  /** How many rows a page holds. */
  itemsPerPage: { type: Number, default: 10 },
  /** The page sizes the footer's menu offers. */
  itemsPerPageOptions: {
    type: /** @type {import('vue').PropType<number[]>} */ (Array),
    default: () => [10, 25, 50, 100],
  },
});

/**
 * Events the table sends to the parent.
 *
 * - `update:sortBy` is sent with the sort a pressed heading asks for.
 * - `update:page` is sent with the page a press or the rows asks for.
 * - `update:itemsPerPage` is sent with the page size the footer's menu asks for.
 * - `click:row` is sent with the event and the row's item and index when a row is pressed or Enter is pressed on it.
 *
 * @type {{
 *   (e: 'update:sortBy', value: { key: string, order: 'asc' | 'desc' }[]): void,
 *   (e: 'update:page', page: number): void,
 *   (e: 'update:itemsPerPage', size: number): void,
 *   (e: 'click:row', event: Event, row: { item: Record<string, unknown>, index: number }): void,
 * }}
 */
const emit = defineEmits(['update:sortBy', 'update:page', 'update:itemsPerPage', 'click:row']);

defineOptions({ inheritAttrs: false });
const { rootAttrs, elementAttrs } = useSplitAttrs();
const sheet = useTemplateRef('sheet');
const root = useComponentElement(sheet);
const {
  isStacked,
  sorted,
  pageCount,
  shown,
  cells,
  tabbable,
  isFixed,
  skeletonRows,
  barWidth,
  ariaSort,
  orderOf,
  sort,
  onPress,
  onKeydown,
  focusRow,
  setPage,
  setItemsPerPage,
} = useDataTable(
  props,
  root,
  (sortBy) => emit('update:sortBy', sortBy),
  (event, row) => emit('click:row', event, row),
  (page) => emit('update:page', page),
  (size) => emit('update:itemsPerPage', size),
);

/** Moves focus to the row whose item has this value, or to the first shown row when no row has it. */
defineExpose({ focusRow });
</script>

<template>
  <Sheet
    ref="sheet"
    border
    rounded="default"
    :class="['data-table', { 'data-table-stacked': isStacked }]"
    v-bind="rootAttrs"
  >
    <PlainTable
      :class="['data-table-table', { 'data-table-table-fixed': isFixed }]"
      :caption="props.caption"
      hide-caption
      :role="isStacked ? 'table' : undefined"
      :aria-busy="props.loading || undefined"
      v-bind="elementAttrs"
    >
      <TableHead class="data-table-heading" :visually-hidden="isStacked" :role="isStacked ? 'rowgroup' : undefined">
        <TableRow :role="isStacked ? 'row' : undefined">
          <TableCell
            v-for="header in cells"
            :key="header.key"
            header
            scope="col"
            :role="isStacked ? 'columnheader' : undefined"
            :class="['data-table-heading-cell', { 'data-table-cell-end': header.align === 'end' }]"
            :style="header.width && !isStacked ? { width: `${header.width}px` } : undefined"
            :aria-sort="ariaSort(header.key, header.sortable)"
          >
            <slot v-if="header.sortable === false" :name="`header.${header.key}`" :header="header">{{
              header.title
            }}</slot>
            <TableSortButton
              v-else
              :order="orderOf(header.key)"
              :align="header.align"
              :tabindex="isStacked ? -1 : undefined"
              @click="sort(header.key)"
            >
              <slot :name="`header.${header.key}`" :header="header">{{ header.title }}</slot>
            </TableSortButton>
          </TableCell>
        </TableRow>
      </TableHead>
      <TableBody class="data-table-body" :role="isStacked ? 'rowgroup' : undefined">
        <TableRow v-if="props.loading && $slots.loading" :role="isStacked ? 'row' : undefined">
          <TableCell
            class="data-table-cell data-table-message"
            :colspan="cells.length"
            :role="isStacked ? 'cell' : undefined"
          >
            <slot name="loading" />
          </TableCell>
        </TableRow>
        <template v-else-if="props.loading">
          <TableRow
            v-for="n in skeletonRows"
            :key="n"
            class="data-table-skeleton"
            :role="isStacked ? 'row' : undefined"
          >
            <TableCell
              v-for="header in cells"
              :key="header.key"
              :role="isStacked ? 'cell' : undefined"
              :class="['data-table-cell', { 'data-table-cell-primary': header.primary }]"
            >
              <SkeletonLines :widths="[barWidth(header)]" />
            </TableCell>
          </TableRow>
        </template>
        <TableRow v-else-if="!shown.length" :role="isStacked ? 'row' : undefined">
          <TableCell
            class="data-table-cell data-table-message"
            :colspan="cells.length"
            :role="isStacked ? 'cell' : undefined"
          >
            <slot name="no-data">{{ props.noDataText }}</slot>
          </TableCell>
        </TableRow>
        <template v-else>
          <TableRow
            v-for="(item, index) in shown"
            :key="String(item[props.itemValue])"
            class="data-table-row"
            :role="isStacked ? 'row' : undefined"
            :tabindex="item[props.itemValue] === tabbable ? 0 : -1"
            @click="onPress($event, item, index)"
            @keydown="onKeydown($event, item, index)"
          >
            <TableCell
              v-for="header in cells"
              :key="header.key"
              :role="isStacked ? 'cell' : undefined"
              :class="[
                'data-table-cell',
                {
                  'data-table-cell-end': header.align === 'end',
                  'data-table-cell-primary': header.primary,
                  'data-table-cell-stack-end': header.stackEnd,
                },
              ]"
            >
              <slot :name="`item.${header.key}`" :item="item" :index="index" :is-stacked="isStacked">{{
                item[header.key]
              }}</slot>
            </TableCell>
          </TableRow>
        </template>
      </TableBody>
    </PlainTable>
    <DataTableFooter
      v-if="!props.loading && sorted.length"
      :page="props.page"
      :items-per-page="props.itemsPerPage"
      :items-per-page-options="props.itemsPerPageOptions"
      :items-length="sorted.length"
      :page-count="pageCount"
      @update:page="setPage"
      @update:items-per-page="setItemsPerPage"
    />
  </Sheet>
</template>

<style scoped>
.data-table-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--fs-md);
}

.data-table-cell,
.data-table-heading-cell {
  height: 40px;
  padding: 0 var(--space-2);
  border-bottom: 1px solid var(--border);
  overflow: hidden;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.data-table-cell:first-child,
.data-table-heading-cell:first-child {
  padding-left: var(--space-4);
}

.data-table-cell:last-child,
.data-table-heading-cell:last-child {
  padding-right: var(--space-4);
}

.data-table-cell-end {
  text-align: right;
}

/* The primary column takes the width the other columns leave, and its text ends in an ellipsis. A cell as wide as the
   table that cannot grow past its own box gives its content width to the other columns. */
.data-table:not(.data-table-stacked) .data-table-cell-primary {
  width: 100%;
  max-width: 0;
}

.data-table-table-fixed {
  table-layout: fixed;
}

.data-table-heading-cell {
  position: sticky;
  top: var(--data-table-sticky-top, 0);
  z-index: 2;
  height: 36px;
  border-bottom-color: var(--border-strong);
  background: var(--surface);
  color: var(--text-dim);
  font-family: var(--font-sans);
  font-size: var(--fs-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  /* The sort button's focus ring reaches past the cell's padding, so a heading does not clip its content. */
  overflow: visible;
}

/* A later heading's background would cover the ring of the one before it, so the focused heading rises over them. */
.data-table-heading-cell:focus-within {
  z-index: 3;
}

.data-table-heading-cell:first-child {
  border-top-left-radius: var(--radius);
}

.data-table-heading-cell:last-child {
  border-top-right-radius: var(--radius);
}

.data-table-heading-cell[aria-sort] {
  color: var(--text);
}

.data-table-row {
  cursor: pointer;
}

.data-table-row:hover .data-table-cell {
  background: var(--hover);
}

.data-table-row:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: -2px;
}

.data-table-row:last-child .data-table-cell,
.data-table-skeleton:last-child .data-table-cell,
.data-table-body > :last-child .data-table-message {
  border-bottom: 0;
}

.data-table-message {
  padding: 28px var(--space-4);
  text-align: center;
  white-space: normal;
}

.data-table-stacked .data-table-table,
.data-table-stacked .data-table-body {
  display: block;
}

.data-table-stacked .data-table-row,
.data-table-stacked .data-table-skeleton {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1-5) var(--space-2);
  padding: 10px var(--space-3);
  border-bottom: 1px solid var(--border);
}

.data-table-stacked .data-table-row:last-child,
.data-table-stacked .data-table-skeleton:last-child {
  border-bottom: 0;
}

.data-table-stacked .data-table-row:hover {
  background: var(--hover);
}

.data-table-stacked .data-table-cell {
  display: block;
  height: auto;
  border: 0;
  background: none;
}

/* The loading and no-data cells keep the padding of a message */
.data-table-stacked .data-table-cell:not(.data-table-message) {
  padding: 0;
}

.data-table-stacked .data-table-cell-primary {
  flex: 1 0 100%;
  min-width: 0;
}

/* The loading and no-data rows hold one cell, which fills the row */
.data-table-stacked .data-table-body > :not(.data-table-row, .data-table-skeleton) {
  display: block;
}

.data-table-stacked .data-table-cell-stack-end {
  margin-left: auto;
}
</style>
