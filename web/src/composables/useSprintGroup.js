import { computed, toValue } from 'vue';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprintDays } from '@/composables/useSprintDays.js';
import { useSprintDetails } from '@/composables/useSprintDetails.js';

const STATES = { active: 'Active', planned: 'Planned', closed: 'Closed' };
const NO_DAYS = Object.freeze({ text: '', short: '', late: false, pace: null });

/**
 * What a sprint's card on the Planning page shows besides the sprint's own fields. The days count from the server's
 * today.
 *
 * @param {import('vue').MaybeRefOrGetter<import('@/api/sprints.js').Sprint>} sprint - The sprint.
 * @returns {{
 *   rows: import('vue').ComputedRef<object[]>,
 *   dates: import('vue').ComputedRef<string>,
 *   days: import('vue').ComputedRef<{ text: string, short: string, late: boolean, pace: number | null }>,
 *   stateText: import('vue').ComputedRef<string>,
 * }} The sprint's tickets in code order, its dates as "Nov 2 to Nov 15" or "No dates", the days left and
 *   pace for the active sprint (none for any other), and its state as text.
 */
export const useSprintGroup = (sprint) => {
  const { rowsFor } = usePlanningGroups();
  const { range } = useSprintDetails(sprint);
  const { sprintDays } = useSprintDays();
  const { today } = useMeta();

  const rows = computed(() => rowsFor(toValue(sprint)));
  const dates = computed(() => range.value || 'No dates');
  const days = computed(() => {
    const current = toValue(sprint);
    return current.state === 'active' ? sprintDays(current, today.value) : NO_DAYS;
  });
  // A sprint whose state is neither active nor closed is planned, as the server reads it.
  const stateText = computed(() => STATES[toValue(sprint).state] ?? STATES.planned);

  return { rows, dates, days, stateText };
};
