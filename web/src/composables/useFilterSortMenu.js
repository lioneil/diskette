import { computed } from 'vue';
import { useEpicFilter } from '@/composables/useEpicFilter.js';

/**
 * Provides the rows and picks of the phone's Filter and sort menu: one row per filter menu with its values in a
 * submenu, the Epic menu after the page's own, the sort, any extra rows the view adds, and Clear filters while any
 * menu has a choice.
 *
 * @param {{
 *   filters: Record<string, string[]> & { epic: string[] },
 *   menus: import('vue').ComputedRef<object[]>,
 *   anyMenuFilter: import('vue').ComputedRef<boolean>,
 *   clear: () => void,
 *   sortItems: import('vue').ComputedRef<object[]>,
 *   pickSort: (key: string) => void,
 *   extraItems?: import('vue').ComputedRef<object[]>,
 *   pickExtra?: (key: string) => void,
 * }} view - The page's view: its filters, menus, sort and, optionally, extra checkbox rows with their pick.
 * @returns {{
 *   items: import('vue').ComputedRef<object[]>,
 *   pick: (key: string) => void,
 *   count: import('vue').ComputedRef<number>,
 * }} The menu's rows, the function that applies a pick by its key, and the number of menus with a choice.
 */
export const useFilterSortMenu = (view) => {
  const { filters, menus, anyMenuFilter, clear, sortItems, pickSort, extraItems, pickExtra } = view;

  const { menu: epicFilter } = useEpicFilter(() => filters.epic);
  const all = computed(() => [...menus.value, epicFilter.value]);

  const count = computed(() => all.value.filter((m) => filters[m.key].length).length);

  const items = computed(() => [
    ...all.value.map((m) => {
      const n = filters[m.key].length;
      return {
        key: `menu:${m.key}`,
        label: m.label,
        keepOpen: true,
        submenuLabel: m.label,
        badge: n ? String(n) : undefined,
        submenu: m.options.length
          ? m.options.map((o) =>
              o.separator
                ? { separator: true }
                : {
                    key: `${m.key}:${o.value}`,
                    label: o.label,
                    prio: o.prio,
                    handle: o.handle,
                    nobody: o.nobody,
                    role: 'menuitemcheckbox',
                    checked: filters[m.key].includes(o.value),
                  },
            )
          : [{ key: `empty:${m.key}`, label: m.noDataText ?? 'No items', disabled: true }],
      };
    }),
    { separator: true },
    { key: 'menu:sort', label: 'Sort', submenuLabel: 'Sort by', submenu: sortItems.value },
    ...(extraItems?.value?.length ? [{ separator: true }, ...extraItems.value] : []),
    ...(anyMenuFilter.value ? [{ separator: true }, { key: 'clear', label: 'Clear filters' }] : []),
  ]);

  // A menu value may hold colons or a NUL, so only the first colon splits the key.
  const pick = (key) => {
    if (key === 'clear') return clear();
    if (key.startsWith('empty:')) return;
    const at = key.indexOf(':');
    const menu = at > 0 ? all.value.find((m) => m.key === key.slice(0, at)) : undefined;
    if (!menu) return extraItems?.value?.some((e) => e.key === key) ? pickExtra(key) : pickSort(key);
    const value = key.slice(at + 1);
    const chosen = filters[menu.key];
    filters[menu.key] = chosen.includes(value) ? chosen.filter((v) => v !== value) : [...chosen, value];
  };

  return { items, pick, count };
};
