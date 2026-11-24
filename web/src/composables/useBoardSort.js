import { computed } from 'vue';
import { useBoardView } from '@/composables/useBoardView.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';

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
 *   orderName: import('vue').ComputedRef<string>,
 *   pickSort: (key: string) => void,
 * }} The choices with the current one checked, the label of the current choice, the name of the rank order (Planning
 *   order, or Board order while sprints are off), and the function that picks a choice by its key.
 */
export const useBoardSort = () => {
  const { sort } = useBoardView();

  const { isUsingSprints } = useSprintsSetting();

  const orderName = computed(() => (isUsingSprints.value ? SORTS[0].label : 'Board order'));
  const labels = computed(() => SORTS.map((s) => (s.key === 'manual' ? { ...s, label: orderName.value } : s)));
  const sortItems = computed(() => labels.value.map((s) => ({ ...s, checked: sort.field === s.key })));
  const sortLabel = computed(() => labels.value.find((s) => s.key === sort.field)?.label ?? labels.value[0].label);

  const pickSort = (key) => {
    sort.field = key;
  };

  return { sortItems, sortLabel, orderName, pickSort };
};
