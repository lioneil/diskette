import { computed } from 'vue';
import { useBoardView } from '@/composables/useBoardView.js';

const SORTS = [
  { key: 'manual', label: 'Planning order' },
  { key: 'priority', label: 'Priority' },
  { key: 'code', label: 'Code' },
  { key: 'updated', label: 'Recently updated' },
];

/**
 * Provides the sort choices of the board's toolbar.
 *
 * @returns {{
 *   sortItems: import('vue').ComputedRef<{ key: string, label: string, checked: boolean }[]>,
 *   sortLabel: import('vue').ComputedRef<string>,
 *   pickSort: (key: string) => void,
 * }} The choices with the current one checked, the label of the current choice, and the function that picks a choice
 *   by its key.
 */
export const useBoardSort = () => {
  const { sort } = useBoardView();

  const sortItems = computed(() => SORTS.map((s) => ({ ...s, checked: sort.field === s.key })));
  const sortLabel = computed(() => SORTS.find((s) => s.key === sort.field)?.label ?? SORTS[0].label);

  const pickSort = (key) => {
    sort.field = key;
  };

  return { sortItems, sortLabel, pickSort };
};
