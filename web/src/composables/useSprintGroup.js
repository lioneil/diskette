import { computed, toValue } from 'vue';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprintDays } from '@/composables/useSprintDays.js';
import { useSprintDetails } from '@/composables/useSprintDetails.js';

const STATES = { active: 'Active', planned: 'Planned', closed: 'Closed' };
const NO_DAYS = Object.freeze({ text: '', short: '', late: false, pace: null });

/**
 * What a sprint's card on the Planning page shows besides the sprint's own fields.
 * @param {import('vue').MaybeRefOrGetter<{ code: string, state: string, start?: string, end?: string }>} sprint - The
 *   sprint.
 * @returns {{
 *   rows: import('vue').ComputedRef<object[]>,
 *   summary: import('vue').ComputedRef<string>,
 *   dates: import('vue').ComputedRef<string>,
 *   days: import('vue').ComputedRef<{ text: string, short: string, late: boolean, pace: number | null }>,
 *   stateText: import('vue').ComputedRef<string>,
 * }} The sprint's tickets in code order, their tally, its dates as "Nov 2 to Nov 15" or "No dates", the days left and
 *   pace for the active sprint (none for any other), and its state as text.
 */
export function useSprintGroup(sprint) {
  const { rowsFor, tally } = usePlanningGroups();
  const { range } = useSprintDetails(sprint);
  const { sprintDays, todayISO } = useSprintDays();

  const rows = computed(() => rowsFor(toValue(sprint)));
  const summary = computed(() => tally(rows.value));
  const dates = computed(() => range.value || 'No dates');
  const days = computed(() => {
    const current = toValue(sprint);
    return current.state === 'active' ? sprintDays(current, todayISO()) : NO_DAYS;
  });
  // A sprint whose state is neither active nor closed is planned, as the server reads it.
  const stateText = computed(() => STATES[toValue(sprint).state] ?? STATES.planned);

  return { rows, summary, dates, days, stateText };
}
