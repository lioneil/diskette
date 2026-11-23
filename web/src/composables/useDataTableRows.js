import { computed, nextTick, ref, watch } from 'vue';
import { useDataTable } from '@/composables/useDataTable.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';

/**
 * The rows of a data table: the items in sort order, the columns a row draws, the one row Tab reaches, the keys that
 * move focus between rows, the eight skeleton rows and bar widths a loading table draws, and the presses that sort a heading or open a row. When the focused row leaves the items, the
 * row now at its old index takes its place, else the last row, and keeps the focus the old row held.
 *
 * @param {{
 *   items?: Record<string, unknown>[],
 *   itemValue: string,
 *   headers: { key: string, width?: number, sortable?: boolean, align?: 'start' | 'end', primary?: boolean, stackHidden?: boolean, stackEnd?: boolean }[],
 *   sortBy: { key: string, order: 'asc' | 'desc' }[],
 *   mustSort: boolean,
 *   customKeySort: Record<string, (a: unknown, b: unknown) => number>,
 *   stack: boolean,
 * }} props - The table's props, read when they change.
 * @param {{
 *   (e: 'update:sortBy', value: { key: string, order: 'asc' | 'desc' }[]): void,
 *   (e: 'click:row', event: Event, row: { item: Record<string, unknown>, index: number }): void,
 * }} emit - The table's emit.
 * @param {import('vue').Ref<HTMLElement | undefined>} root - The table's root element, which holds the rows.
 * @returns {{
 *   stacked: import('vue').ComputedRef<boolean>,
 *   shown: import('vue').ComputedRef<Record<string, unknown>[]>,
 *   cells: import('vue').ComputedRef<{ key: string, align?: 'start' | 'end', primary?: boolean, stackEnd?: boolean }[]>,
 *   tabbable: import('vue').ComputedRef<unknown>,
 *   fixed: import('vue').ComputedRef<boolean>,
 *   skeletonRows: number[],
 *   barWidth: (header: { primary?: boolean, align?: 'start' | 'end' }) => string,
 *   ariaSort: (key: string, sortable?: boolean) => 'ascending' | 'descending' | undefined,
 *   orderOf: (key: string) => 'asc' | 'desc' | null,
 *   sort: (key: string) => void,
 *   onPress: (event: Event, item: Record<string, unknown>, index: number) => void,
 *   onKeydown: (event: KeyboardEvent, item: Record<string, unknown>, index: number) => void,
 *   focusRow: (value: unknown) => void,
 * }} The reactive rows and the handlers the table's template binds.
 */
export const useDataTableRows = (props, emit, root) => {
  const { sortItems, nextSortBy } = useDataTable();
  const phone = useMediaQuery('(max-width: 760px)');
  const stacked = computed(() => props.stack && phone.value);
  const shown = computed(() => sortItems(props.items, props.sortBy, props.customKeySort));
  const cells = computed(() => props.headers.filter((header) => !(stacked.value && header.stackHidden)));
  const fixed = computed(() => !stacked.value && props.headers.some((header) => header.width));
  const skeletonRows = Array.from({ length: 8 }, (_, index) => index);
  // A stacked cell is as wide as its content, so its bar has a length of its own.
  const barWidth = (header) => {
    if (header.primary) return '70%';
    if (header.align === 'end') return '20px';
    return stacked.value ? '32px' : '60%';
  };
  const focused = ref(/** @type {unknown} */ (null));
  const indexOf = (value) => shown.value.findIndex((item) => item[props.itemValue] === value);
  const tabbable = computed(() => (indexOf(focused.value) === -1 ? shown.value[0]?.[props.itemValue] : focused.value));
  const rowAt = (index) => /** @type {HTMLElement | undefined} */ (root.value?.querySelectorAll('tbody > tr')[index]);

  const orderOf = (key) => (props.sortBy[0]?.key === key ? props.sortBy[0].order : null);
  const ariaSort = (key, sortable) => {
    const order = sortable === false ? null : orderOf(key);
    if (!order) return undefined;
    return order === 'asc' ? 'ascending' : 'descending';
  };
  const sort = (key) => emit('update:sortBy', nextSortBy(props.sortBy, key, props.mustSort));

  const moveTo = (index) => {
    const value = shown.value[index]?.[props.itemValue];
    if (value === undefined) return;
    focused.value = value;
    rowAt(index)?.focus();
  };
  const onPress = (event, item, index) => {
    focused.value = item[props.itemValue];
    emit('click:row', event, { item, index });
  };
  const onKeydown = (event, item, index) => {
    if (event.target !== event.currentTarget) return;
    const last = shown.value.length - 1;
    const targets = { ArrowDown: Math.min(index + 1, last), ArrowUp: Math.max(index - 1, 0), Home: 0, End: last };
    if (event.key in targets) {
      event.preventDefault();
      moveTo(targets[event.key]);
    } else if (event.key === 'Enter') {
      // The press can move focus to a button, which the same keystroke's keypress would then click.
      event.preventDefault();
      onPress(event, item, index);
    }
  };
  const focusRow = (value) => {
    focused.value = value;
    nextTick(() => rowAt(indexOf(value))?.focus());
  };

  watch(
    shown,
    (now, before) => {
      if (focused.value === null || indexOf(focused.value) !== -1) return;
      const old = before.findIndex((item) => item[props.itemValue] === focused.value);
      if (old === -1 || !now.length) return;
      const held = rowAt(old)?.contains(document.activeElement);
      const index = Math.min(old, now.length - 1);
      focused.value = now[index][props.itemValue];
      if (held) nextTick(() => rowAt(index)?.focus());
    },
    { flush: 'pre' },
  );

  return {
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
  };
};
