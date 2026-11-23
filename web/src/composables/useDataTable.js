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
 * @param {object[]} items - The rows to sort.
 * @param {{ key: string, order: 'asc' | 'desc' }[]} sortBy - The sort rules; only the first one is applied.
 * @param {Record<string, (a: unknown, b: unknown) => number>} [customKeySort] - Comparisons for a key that orders its
 *   values another way, keyed by the row property name. A key without one uses `compareValues`.
 * @returns {object[]} A new array holding the same rows in sorted order, or a copy in the same order when there is no
 *   rule.
 */
const sortItems = (items, sortBy, customKeySort = {}) => {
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
 * Returns the sort rules a click on a column heading leaves behind: ascending first, then descending, then either
 * nothing or ascending again, depending on whether the sort may be cleared.
 *
 * @param {{ key: string, order: 'asc' | 'desc' }[]} sortBy - The sort rules before the click.
 * @param {string} key - The row property name of the heading clicked.
 * @param {boolean} mustSort - True when the table must keep a sort, so a third click returns to ascending instead of
 *   clearing it.
 * @returns {{ key: string, order: 'asc' | 'desc' }[]} The sort rules after the click: one rule for the heading, or an
 *   empty list when the sort is cleared.
 */
const nextSortBy = (sortBy, key, mustSort) => {
  const now = sortBy[0];
  if (now?.key !== key) return [{ key, order: 'asc' }];
  if (now.order === 'asc') return [{ key, order: 'desc' }];
  return mustSort ? [{ key, order: 'asc' }] : [];
};

/**
 * Provides the helpers a sortable data table uses to order its rows and to step a heading through its sort states.
 *
 * @returns {{
 *   compareValues: (a: unknown, b: unknown) => number,
 *   sortItems: (items: object[], sortBy: { key: string, order: 'asc' | 'desc' }[], customKeySort?: Record<string, (a: unknown, b: unknown) => number>) => object[],
 *   nextSortBy: (sortBy: { key: string, order: 'asc' | 'desc' }[], key: string, mustSort: boolean) => { key: string, order: 'asc' | 'desc' }[],
 *   isEmpty: (v: unknown) => boolean,
 * }} The comparison of two cell values, the sort of the rows, the step of a heading through its sort states, and the
 *   test for an empty value.
 */
export const useDataTable = () => {
  return { compareValues, sortItems, nextSortBy, isEmpty };
};
