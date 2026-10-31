import { computed, toValue } from 'vue';

/**
 * Reads a YYYY-MM-DD string as a local calendar day, so the viewer's time zone cannot move it.
 * @param {string} iso - The calendar date.
 * @returns {string} The month and day, such as "Oct 29".
 */
function shortDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * The text and numbers the sprint's details show.
 * @param {import('vue').MaybeRefOrGetter<{ start?: string, end?: string, done_points: number, scope_points: number }>}
 *   sprint - The sprint.
 * @returns {{ range: import('vue').ComputedRef<string>, done: import('vue').ComputedRef<number> }} The first and
 *   last day as "Oct 29 to Nov 11" (empty without both), and the share of its points done, from 0 to 100.
 */
export function useSprintDetails(sprint) {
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
}
