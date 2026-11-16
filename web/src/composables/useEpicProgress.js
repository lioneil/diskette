import { computed } from 'vue';
import { useBoard } from '@/composables/useBoard.js';

/**
 * Counts an epic's tickets and points, so the Planning page, the drawer and the Epics page show the same numbers. An
 * epic's tickets are the ones whose parent is its code, in the board's one order and with the tickets in a hidden
 * column left out, and a ticket is done when its column is one the project marks resolved.
 *
 * @returns {{
 *   progressOf: (code: string) => {
 *     tickets: object[],
 *     done: number,
 *     total: number,
 *     donePoints: number,
 *     totalPoints: number,
 *     percent: number,
 *   },
 * }} The function that reads an epic's progress by its code: its tickets in planning order, how many are done, how many
 *   there are, the points of the done ones, all the points (a ticket with no points counting 0), and the share done as
 *   a whole percent, 0 when the epic has no ticket. It follows the board's tickets, so a computed that calls it
 *   updates on a reload.
 */
export const useEpicProgress = () => {
  const { ordered, columns } = useBoard();

  const resolved = computed(() => new Set(columns.value.filter((c) => c.resolved).map((c) => c.name)));
  const hidden = computed(() => new Set(columns.value.filter((c) => c.hidden).map((c) => c.name)));

  const progressOf = (code) => {
    const tickets = ordered.value.filter((t) => t.parent === code && !hidden.value.has(t.column));
    const finished = tickets.filter((t) => resolved.value.has(t.column));
    const points = (rows) => rows.reduce((sum, t) => sum + (t.points ?? 0), 0);
    return {
      tickets,
      done: finished.length,
      total: tickets.length,
      donePoints: points(finished),
      totalPoints: points(tickets),
      percent: tickets.length ? Math.round((100 * finished.length) / tickets.length) : 0,
    };
  };

  return { progressOf };
};
