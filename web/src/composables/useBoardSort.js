import { computed } from 'vue';
import { useBoardView } from '@/composables/useBoardView.js';

const SORTS = [
  { key: 'manual', label: 'Manual order' },
  { key: 'priority', label: 'Priority' },
  { key: 'code', label: 'Code' },
  { key: 'updated', label: 'Recently updated' },
];

// The sort choices of the board's toolbar.
export const useBoardSort = () => {
  const { sort } = useBoardView();

  const sortItems = computed(() => SORTS.map((s) => ({ ...s, checked: sort.field === s.key })));
  const sortLabel = computed(() => SORTS.find((s) => s.key === sort.field)?.label ?? SORTS[0].label);

  const pickSort = (key) => {
    sort.field = key;
  };

  return { sortItems, sortLabel, pickSort };
};
