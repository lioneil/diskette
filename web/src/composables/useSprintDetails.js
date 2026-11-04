import { computed, toValue } from 'vue';
import { useSprintDays } from '@/composables/useSprintDays.js';

const { shortDate } = useSprintDays();

/**
 * The text and numbers the sprint's details show.
 *
 * @param {import('vue').MaybeRefOrGetter<{ start?: string, end?: string, done_points: number, scope_points: number }>}
 *   sprint - The sprint.
 * @returns {{ range: import('vue').ComputedRef<string>, done: import('vue').ComputedRef<number> }} The first and
 *   last day as "Oct 29 to Nov 11" (empty without both), and the share of its points done, from 0 to 100.
 */
export const useSprintDetails = (sprint) => {
  /** @type {import('vue').ComputedRef<string>} */
  const range = computed(() => {
    const { start, end } = toValue(sprint);
    return start && end ? `${shortDate(start)} to ${shortDate(end)}` : '';
  });

  /** @type {import('vue').ComputedRef<number>} */
  const done = computed(() => {
    const { done_points: points, scope_points: scope } = toValue(sprint);
    return scope > 0 ? Math.min((points / scope) * 100, 100) : 0;
  });

  return { range, done };
};
