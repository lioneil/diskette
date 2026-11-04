import { computed, toValue } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoardView } from '@/composables/useBoardView.js';

/**
 * Whether the board's Sprint filter shows only one sprint's tickets, and a switch between that and every ticket.
 *
 * @param {import('vue').MaybeRefOrGetter<{ code: string, name: string } | null>} sprint - The sprint, or null.
 * @returns {{ filtering: import('vue').ComputedRef<boolean>, toggleFilter: () => void }} Whether the filter is
 *   exactly this sprint, and the switch.
 */
export const useSprintFilter = (sprint) => {
  const { filters } = useBoardView();
  const { announce } = useAnnounce();

  /** @type {import('vue').ComputedRef<boolean>} */
  const filtering = computed(() => {
    const code = toValue(sprint)?.code;
    return Boolean(code) && filters.sprint.length === 1 && filters.sprint[0] === code;
  });

  /**
   * Shows only the sprint's tickets, or every ticket when that is what the board already shows, and says which.
   *
   * @returns {void}
   */
  const toggleFilter = () => {
    const current = toValue(sprint);
    if (!current) return;
    if (filtering.value) {
      filters.sprint = [];
      announce('Showing every ticket');
    } else {
      filters.sprint = [current.code];
      announce(`Showing only the tickets in ${current.name}`);
    }
  };

  return { filtering, toggleFilter };
};
