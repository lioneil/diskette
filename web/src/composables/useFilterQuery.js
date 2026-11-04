const NONE_TEXT = 'none';
const INDEXED = /^([a-z]+)\[(\d+)\]$/;

/**
 * Turns the board's filters into address query parameters and back: one indexed key per chosen value, such as
 * `type[0]=feature&type[1]=bug`. The no-value choice reads as "none" in the address.
 *
 * @param {string[]} keys - The filters' keys.
 * @param {string} none - The filter value that stands for no value.
 * @returns {{
 *   buildQuery: (filters: Record<string, string[]>) => object,
 *   parseFilters: (query?: Record<string, unknown>) => object,
 *   pickFilterQuery: (query?: Record<string, unknown>) => object,
 * }} The function that builds the query of the filters, the function that reads the filters from a query (each key
 *   present, its values in index order without repeats), and the function that keeps the filter keys of a query.
 */
export const useFilterQuery = (keys, none) => {
  const wanted = new Set(keys);

  const buildQuery = (filters) => {
    const query = {};
    for (const key of keys) {
      (filters[key] ?? []).forEach((value, i) => {
        query[`${key}[${i}]`] = value === none ? NONE_TEXT : value;
      });
    }
    return query;
  };

  const parseFilters = (query) => {
    const found = Object.fromEntries(keys.map((k) => [k, []]));
    for (const [name, raw] of Object.entries(query ?? {})) {
      const m = INDEXED.exec(name);
      if (!m || !wanted.has(m[1])) continue;
      const value = Array.isArray(raw) ? raw[0] : raw;
      if (typeof value === 'string' && value !== '') found[m[1]].push([Number(m[2]), value]);
    }
    const filters = {};
    for (const key of keys) {
      const values = found[key].sort((a, b) => a[0] - b[0]).map(([, v]) => (v === NONE_TEXT ? none : v));
      filters[key] = [...new Set(values)];
    }
    return filters;
  };

  const pickFilterQuery = (query) => {
    const picked = {};
    for (const [name, value] of Object.entries(query ?? {})) {
      const m = INDEXED.exec(name);
      if (m && wanted.has(m[1])) picked[name] = value;
    }
    return picked;
  };

  return { buildQuery, parseFilters, pickFilterQuery };
};
