import { computed, toValue } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useEpics } from '@/composables/useEpics.js';
import { useTicketView } from '@/composables/useTicketView.js';

/**
 * Provides the Epic filter menu: the project's epics, a chosen code no epic has any more, and No epic.
 *
 * @param {import('vue').MaybeRefOrGetter<string[]>} chosen - The codes chosen in the menu, including the No epic value.
 * @returns {{
 *   menu: import('vue').ComputedRef<import('@/composables/useFilterMenus.js').FilterMenu>,
 * }} The menu: its key and label, and its options in this order: the open epics, then the resolved ones, each as code
 *   and title, a resolved epic marked `resolved`; each chosen code that no epic has, by its code; then No epic, pinned, listed only when an epic or a
 *   chosen code is listed or No epic is chosen. A project with no epic and no choice has no option, and the menu's `noDataText` says so.
 */
export const useEpicFilter = (chosen) => {
  const { epics } = useEpics();
  const { isResolved } = useBoard();
  const { NONE } = useTicketView();

  const menu = computed(() => {
    const picked = toValue(chosen);
    const codes = epics.value.map((t) => t.code);
    const gone = picked.filter((v) => v !== NONE && !codes.includes(v));
    /** @type {import('@/composables/useFilterMenus.js').MenuOption[]} */
    const options = [
      ...epics.value.map((t) => ({
        value: t.code,
        label: `${t.code} ${t.title}`,
        type: 'epic',
        resolved: isResolved(t.column),
      })),
      ...gone.map((v) => ({ value: v, label: v })),
    ];
    if (options.length || picked.includes(NONE)) options.push({ value: NONE, label: 'No epic', pinned: true });
    return { key: 'epic', label: 'Epic', options, noDataText: 'No epics' };
  });

  return { menu };
};
