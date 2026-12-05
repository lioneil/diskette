import { computed, toValue } from 'vue';
import { useEpics } from '@/composables/useEpics.js';
import { useTicketView } from '@/composables/useTicketView.js';

/**
 * Provides the Epic filter menu: the project's epics, a chosen code no epic has any more, and No epic.
 *
 * @param {import('vue').MaybeRefOrGetter<string[]>} chosen - The codes chosen in the menu, including the No epic value.
 * @returns {{
 *   menu: import('vue').ComputedRef<{
 *     key: 'epic',
 *     label: string,
 *     options: { value: string, label: string, type?: string, pinned?: boolean }[],
 *   }>,
 * }} The menu: its key and label, and its options in this order: the open epics, then the resolved ones, each as code
 *   and title; each chosen code that no epic has, by its code; then No epic, pinned, listed only when an epic or a
 *   chosen code is listed or No epic is chosen. A project with no epic and no choice has no option.
 */
export const useEpicFilter = (chosen) => {
  const { epics } = useEpics();
  const { NONE } = useTicketView();

  const menu = computed(() => {
    const picked = toValue(chosen);
    const codes = epics.value.map((t) => t.code);
    const gone = picked.filter((v) => v !== NONE && !codes.includes(v));
    const options = [
      ...epics.value.map((t) => ({ value: t.code, label: `${t.code} ${t.title}`, type: 'epic' })),
      ...gone.map((v) => ({ value: v, label: v })),
    ];
    if (options.length || picked.includes(NONE)) options.push({ value: NONE, label: 'No epic', pinned: true });
    return { key: 'epic', label: 'Epic', options };
  });

  return { menu };
};
