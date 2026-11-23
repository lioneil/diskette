<script setup>
import { useTemplateRef } from 'vue';
import Sheet from '@/components/containers/Sheet.vue';
import Button from '@/components/controls/Button.vue';
import PlainTable from '@/components/display/PlainTable.vue';
import TableBody from '@/components/display/TableBody.vue';
import TableCell from '@/components/display/TableCell.vue';
import TableHead from '@/components/display/TableHead.vue';
import TableRow from '@/components/display/TableRow.vue';
import SkeletonLines from '@/components/feedback/SkeletonLines.vue';
import IconArrowDown from '@/components/icons/IconArrowDown.vue';
import IconArrowUp from '@/components/icons/IconArrowUp.vue';
import IconArrowUpDown from '@/components/icons/IconArrowUpDown.vue';
import { useComponentElement } from '@/composables/useComponentElement.js';
import { useDataTableRows } from '@/composables/useDataTableRows.js';
import { makeItemsProps } from '@/props/makeItemsProps.js';

/**
 * A table of items with sortable headings and rows that move focus with the arrow keys. At 760 px and narrower a table
 * with `stack` set draws each row as two lines and hides the heading row from the screen, not from assistive technology.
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
});

/**
 * Events the table sends to the parent.
 *
 * - `update:sortBy` is sent with the sort a pressed heading asks for.
 * - `click:row` is sent with the event and the row's item and index when a row is pressed or Enter is pressed on it.
 *
 * @type {{
 *   (e: 'update:sortBy', value: { key: string, order: 'asc' | 'desc' }[]): void,
 *   (e: 'click:row', event: Event, row: { item: Record<string, unknown>, index: number }): void,
 * }}
 */
const emit = defineEmits(['update:sortBy', 'click:row']);

const sheet = useTemplateRef('sheet');
const root = useComponentElement(sheet);
const {
  stacked,
  shown,
  cells,
  tabbable,
  fixed,
  skeletonRows,
  barWidth,
  ariaSort,
  orderOf,
  sort,
  onPress,
  onKeydown,
  focusRow,
} = useDataTableRows(props, emit, root);

defineExpose({ focusRow });
</script>

<template>
  <Sheet ref="sheet" border rounded="default" :class="['data-table', { 'data-table-stacked': stacked }]">
    <PlainTable
      :class="['data-table-table', { 'data-table-table-fixed': fixed }]"
      :caption="props.caption"
      :role="stacked ? 'table' : undefined"
      :aria-busy="props.loading || undefined"
    >
      <TableHead class="data-table-heading" :role="stacked ? 'rowgroup' : undefined">
        <TableRow :role="stacked ? 'row' : undefined">
          <TableCell
            v-for="header in props.headers"
            :key="header.key"
            header
            scope="col"
            :role="stacked ? 'columnheader' : undefined"
            :class="['data-table-heading-cell', { 'data-table-cell-end': header.align === 'end' }]"
            :style="header.width && !stacked ? { width: `${header.width}px` } : undefined"
            :aria-sort="ariaSort(header.key, header.sortable)"
          >
            <slot v-if="header.sortable === false" :name="`header.${header.key}`" :header="header">{{
              header.title
            }}</slot>
            <Button v-else unstyled class="data-table-sort" @click="sort(header.key)">
              <slot :name="`header.${header.key}`" :header="header">{{ header.title }}</slot>
              <IconArrowUp v-if="orderOf(header.key) === 'asc'" class="data-table-arrow" />
              <IconArrowDown v-else-if="orderOf(header.key) === 'desc'" class="data-table-arrow" />
              <IconArrowUpDown v-else class="data-table-arrow" />
            </Button>
          </TableCell>
        </TableRow>
      </TableHead>
      <TableBody class="data-table-body" :role="stacked ? 'rowgroup' : undefined">
        <TableRow v-if="props.loading && $slots.loading" :role="stacked ? 'row' : undefined">
          <TableCell
            class="data-table-cell data-table-message"
            :colspan="cells.length"
            :role="stacked ? 'cell' : undefined"
          >
            <slot name="loading" />
          </TableCell>
        </TableRow>
        <template v-else-if="props.loading">
          <TableRow v-for="n in skeletonRows" :key="n" class="data-table-skeleton" :role="stacked ? 'row' : undefined">
            <TableCell
              v-for="header in cells"
              :key="header.key"
              :role="stacked ? 'cell' : undefined"
              :class="['data-table-cell', { 'data-table-cell-primary': header.primary }]"
            >
              <SkeletonLines :widths="[barWidth(header)]" />
            </TableCell>
          </TableRow>
        </template>
        <TableRow v-else-if="!shown.length" :role="stacked ? 'row' : undefined">
          <TableCell
            class="data-table-cell data-table-message"
            :colspan="cells.length"
            :role="stacked ? 'cell' : undefined"
          >
            <slot name="no-data">{{ props.noDataText }}</slot>
          </TableCell>
        </TableRow>
        <template v-else>
          <TableRow
            v-for="(item, index) in shown"
            :key="String(item[props.itemValue])"
            class="data-table-row"
            :role="stacked ? 'row' : undefined"
            :tabindex="item[props.itemValue] === tabbable ? 0 : -1"
            @click="onPress($event, item, index)"
            @keydown="onKeydown($event, item, index)"
          >
            <TableCell
              v-for="header in cells"
              :key="header.key"
              :role="stacked ? 'cell' : undefined"
              :class="[
                'data-table-cell',
                {
                  'data-table-cell-end': header.align === 'end',
                  'data-table-cell-primary': header.primary,
                  'data-table-cell-stack-end': header.stackEnd,
                },
              ]"
            >
              <slot :name="`item.${header.key}`" :item="item" :index="index" :stacked="stacked">{{
                item[header.key]
              }}</slot>
            </TableCell>
          </TableRow>
        </template>
      </TableBody>
    </PlainTable>
  </Sheet>
</template>

<style scoped>
.data-table-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--fs-md);
}

.data-table-table :deep(caption) {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.data-table-cell,
.data-table-heading-cell {
  height: 40px;
  padding: 0 8px;
  border-bottom: 1px solid var(--border);
  overflow: hidden;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.data-table-cell:first-child,
.data-table-heading-cell:first-child {
  padding-left: 16px;
}

.data-table-cell:last-child,
.data-table-heading-cell:last-child {
  padding-right: 16px;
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

.data-table-sort {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  margin: 0 -6px;
  padding: 4px 6px;
  border: 0;
  border-radius: var(--radius-xs);
  background: none;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  cursor: pointer;
}

/* A right-aligned heading keeps its left margin, so the narrow column has room for the arrow after the text */
.data-table-cell-end .data-table-sort {
  margin-left: 0;
}

.data-table-sort:hover {
  background: var(--hover);
  color: var(--text);
}

.data-table-sort:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}

.data-table-arrow {
  font-size: 12px;
  opacity: 0.6;
}

.data-table-heading-cell[aria-sort] .data-table-arrow {
  color: var(--accent);
  opacity: 1;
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
  padding: 28px 16px;
  text-align: center;
  white-space: normal;
}

.data-table-stacked .data-table-heading {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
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
  gap: 6px var(--space-2);
  padding: 10px 12px;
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
  padding: 0;
  border: 0;
  background: none;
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
