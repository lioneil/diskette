import { computed, toValue } from 'vue';

/**
 * The items of a Planning group's list: one entry per row, with the Done line as an entry of its own before the first
 * done row. Each entry is one list item, so the list holds no wrapper between its rows that a drop could put a row
 * behind. The line shows only when open rows come before it.
 *
 * @template {{ value: string }} R
 * @param {import('vue').MaybeRefOrGetter<R[]>} rows - The rows, as `useItems` reads them.
 * @param {import('vue').MaybeRefOrGetter<number>} doneFrom - The index of the first done row, or -1 for no line.
 * @returns {import('vue').ComputedRef<{ key: string, row: R | null }[]>} The entries in list order, a
 *   null `row` marking the Done line.
 */
export const usePlanningRowEntries = (rows, doneFrom) =>
  computed(() => {
    const entries = toValue(rows).map((row) => ({ key: row.value, row }));
    const at = toValue(doneFrom);
    if (at > 0 && at < entries.length) entries.splice(at, 0, { key: 'done-line', row: null });
    return entries;
  });
