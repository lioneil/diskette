import { computed, nextTick, ref, watch } from 'vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';

/**
 * Tells whether a cell has no value to order by: null, undefined or the empty string.
 *
 * @param {unknown} v - The cell value to test.
 * @returns {boolean} True when the value is null, undefined or the empty string, so the row sorts last in either direction.
 */
const isEmpty = (v) => v === null || v === undefined || v === '';

/**
 * Orders two cell values. Two values that read as numbers compare as numbers; anything else compares as text, with
 * the digit runs inside the text compared by value, so `DEV-0009` comes before `DEV-0010`.
 *
 * @param {unknown} a - The first cell value.
 * @param {unknown} b - The second cell value.
 * @returns {number} A negative number when `a` comes first, a positive number when `b` comes first, and 0 when they tie.
 */
const compareValues = (a, b) => {
  const an = typeof a === 'number' ? a : Number(a);
  const bn = typeof b === 'number' ? b : Number(b);
  if (!Number.isNaN(an) && !Number.isNaN(bn)) return an - bn;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
};

/**
 * Returns the items in the order the first sort rule gives. Rows whose value is empty go last in both directions,
 * ties keep the order they arrived in, and the items passed in are left unchanged.
 *
 * @param {Record<string, unknown>[]} items - The rows to sort.
 * @param {{ key: string, order: 'asc' | 'desc' }[]} sortBy - The sort rules; only the first one is applied.
 * @param {Record<string, (a: unknown, b: unknown) => number>} customKeySort - Comparisons for a key that orders its
 *   values another way, keyed by the row property name. A key without one uses `compareValues`.
 * @returns {Record<string, unknown>[]} A new array holding the same rows in sorted order, or a copy in the same order
 *   when there is no rule.
 */
const sortItems = (items, sortBy, customKeySort) => {
  const by = sortBy[0];
  if (!by) return [...items];
  const compare = customKeySort[by.key] ?? compareValues;
  const sign = by.order === 'desc' ? -1 : 1;
  return items
    .map((item, i) => ({ item, i, v: item[by.key] }))
    .sort((a, b) => {
      if (isEmpty(a.v) && isEmpty(b.v)) return a.i - b.i;
      if (isEmpty(a.v)) return 1;
      if (isEmpty(b.v)) return -1;
      return sign * compare(a.v, b.v) || a.i - b.i;
    })
    .map((x) => x.item);
};

/**
 * Returns the sort rules a press on a column heading leaves behind: ascending first, then descending, then either
 * nothing or ascending again, depending on whether the sort may be cleared.
 *
 * @param {{ key: string, order: 'asc' | 'desc' }[]} sortBy - The sort rules before the press.
 * @param {string} key - The row property name of the heading pressed.
 * @param {boolean} mustSort - True when the table must keep a sort, so a third press returns to ascending instead of
 *   clearing it.
 * @returns {{ key: string, order: 'asc' | 'desc' }[]} The sort rules after the press: one rule for the heading, or an
 *   empty list when the sort is cleared.
 */
const nextSortBy = (sortBy, key, mustSort) => {
  const now = sortBy[0];
  if (now?.key !== key) return [{ key, order: 'asc' }];
  if (now.order === 'asc') return [{ key, order: 'desc' }];
  return mustSort ? [{ key, order: 'asc' }] : [];
};

/**
 * Returns the columns in the order a stacked row draws them: one with `stackBefore` moves to just before the column of
 * that key, and keeps its place when no column has it.
 *
 * @param {Header[]} headers - The columns in table order.
 * @returns {Header[]} The columns in stacked order.
 */
const stackOrder = (headers) => {
  const order = [...headers];
  for (const header of headers.filter((h) => headers.some((other) => other.key === h.stackBefore))) {
    order.splice(order.indexOf(header), 1);
    order.splice(
      order.findIndex((other) => other.key === header.stackBefore),
      0,
      header,
    );
  }
  return order;
};

/**
 * @typedef {{
 *   key: string,
 *   title: string,
 *   width?: number,
 *   sortable?: boolean,
 *   align?: 'start' | 'end',
 *   primary?: boolean,
 *   stackHidden?: boolean,
 *   stackEnd?: boolean,
 *   stackBefore?: string,
 * }} Header
 */

/**
 * The rows of a data table: the items in sort order, the columns a row draws, the one row Tab reaches, the keys that
 * move focus between rows, the eight skeleton rows and bar widths a loading table draws, and the presses that sort a
 * heading or open a row. When the focused row leaves the items, the row now at its old index takes its place, else the
 * last row, and keeps the focus the old row held.
 *
 * @param {{
 *   items?: Record<string, unknown>[],
 *   itemValue: string,
 *   headers: Header[],
 *   sortBy: { key: string, order: 'asc' | 'desc' }[],
 *   mustSort: boolean,
 *   customKeySort: Record<string, (a: unknown, b: unknown) => number>,
 *   stack: boolean,
 *   page: number,
 *   itemsPerPage: number,
 *   loading: boolean,
 * }} props - The table's props, read when they change.
 * @param {import('vue').Ref<HTMLElement | undefined>} root - The table's root element, which holds the rows.
 * @param {(sortBy: { key: string, order: 'asc' | 'desc' }[]) => void} onSort - Called with the sort a pressed heading
 *   asks for.
 * @param {(event: Event, row: { item: Record<string, unknown>, index: number }) => void} onRow - Called with the event
 *   and the row's item and index when a row is pressed or Enter is pressed on it.
 * @param {(page: number) => void} onPage - Called with the page the table asks for: the last page when the rows shrink
 *   below the current one, page 1 after a new sort or page size, or the page a footer press asks for.
 * @param {(size: number) => void} onItemsPerPage - Called with the page size a footer press asks for.
 * @returns {{
 *   isStacked: import('vue').ComputedRef<boolean>,
 *   sorted: import('vue').ComputedRef<Record<string, unknown>[]>,
 *   pageCount: import('vue').ComputedRef<number>,
 *   shown: import('vue').ComputedRef<Record<string, unknown>[]>,
 *   cells: import('vue').ComputedRef<Header[]>,
 *   tabbable: import('vue').ComputedRef<unknown>,
 *   isFixed: import('vue').ComputedRef<boolean>,
 *   skeletonRows: number[],
 *   barWidth: (header: { primary?: boolean, align?: 'start' | 'end' }) => string,
 *   ariaSort: (key: string, sortable?: boolean) => 'ascending' | 'descending' | undefined,
 *   orderOf: (key: string) => 'asc' | 'desc' | null,
 *   sort: (key: string) => void,
 *   onPress: (event: Event, item: Record<string, unknown>, index: number) => void,
 *   onKeydown: (event: KeyboardEvent, item: Record<string, unknown>, index: number) => void,
 *   focusRow: (value: unknown) => void,
 *   setPage: (page: number) => void,
 *   setItemsPerPage: (size: number) => void,
 * }} Whether the table is stacked, every item in sort order, the number of pages, the items of the current page, the columns a row draws, the value of the row Tab
 *   reaches, whether the layout is fixed, the skeleton rows, the bar width of a column, the `aria-sort` of a heading,
 *   the direction a heading sorts, and the handlers the table's template binds. `setPage` moves focus to the first row
 *   once the new page reaches the props.
 */
export const useDataTable = (props, root, onSort, onRow, onPage, onItemsPerPage) => {
  const isPhone = useMediaQuery('(max-width: 760px)');
  const isStacked = computed(() => props.stack && isPhone.value);
  const sorted = computed(() => sortItems(props.items, props.sortBy, props.customKeySort));
  const pageCount = computed(() => Math.max(1, Math.ceil(sorted.value.length / props.itemsPerPage)));
  const shown = computed(() => {
    const start = (props.page - 1) * props.itemsPerPage;
    return sorted.value.slice(start, start + props.itemsPerPage);
  });
  const cells = computed(() => {
    if (!isStacked.value) return props.headers;
    return stackOrder(props.headers.filter((header) => !header.stackHidden));
  });
  const isFixed = computed(() => !isStacked.value && props.headers.some((header) => header.width));
  const skeletonRows = Array.from({ length: 8 }, (_, index) => index);
  // A stacked cell is as wide as its content, so its bar has a length of its own.
  const barWidth = (header) => {
    if (header.primary) return '70%';
    if (header.align === 'end') return '20px';
    return isStacked.value ? '32px' : '60%';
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
  const sort = (key) => onSort(nextSortBy(props.sortBy, key, props.mustSort));

  const moveTo = (index) => {
    const value = shown.value[index]?.[props.itemValue];
    if (value === undefined) return;
    focused.value = value;
    rowAt(index)?.focus();
  };
  const onPress = (event, item, index) => {
    focused.value = item[props.itemValue];
    onRow(event, { item, index });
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
  // A value no row has leaves the first shown row to take the focus, as when a ticket left while its drawer was open.
  const focusRow = (value) => {
    const index = Math.max(indexOf(value), 0);
    focused.value = shown.value[index]?.[props.itemValue] ?? null;
    nextTick(() => rowAt(index)?.focus());
  };

  watch(
    shown,
    (now, before) => {
      if (focused.value === null || indexOf(focused.value) !== -1) return;
      const old = before.findIndex((item) => item[props.itemValue] === focused.value);
      if (old === -1 || !now.length) return;
      const hasFocus = rowAt(old)?.contains(document.activeElement);
      const index = Math.min(old, now.length - 1);
      focused.value = now[index][props.itemValue];
      if (hasFocus) nextTick(() => rowAt(index)?.focus());
    },
    { flush: 'pre' },
  );

  // The page moves to the last page when the rows shrink below it. It waits for loading to end, because a reload of
  // ?page=8 hands over the page before its rows arrive.
  watch(
    [pageCount, () => props.page, () => props.loading],
    () => {
      if (!props.loading && props.page > pageCount.value) onPage(pageCount.value);
    },
    { immediate: true },
  );
  // A new sort or page size starts from page 1, because the old page number no longer points at the same rows.
  watch(
    [() => props.sortBy, () => props.itemsPerPage],
    () => {
      if (props.page !== 1) onPage(1);
    },
    { deep: true },
  );

  // A page change from the footer waits for the parent to apply it, then focuses the first row of the new page.
  let isFocusPending = false;
  const setPage = (page) => {
    if (page === props.page) return;
    isFocusPending = true;
    onPage(page);
  };
  const setItemsPerPage = (size) => onItemsPerPage(size);
  watch(
    () => props.page,
    () => {
      if (!isFocusPending) return;
      isFocusPending = false;
      focused.value = shown.value[0]?.[props.itemValue] ?? null;
      rowAt(0)?.focus();
    },
    { flush: 'post' },
  );

  return {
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
  };
};
