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
 *   columnOf: (code: string) => string | null,
 * }} The function that reads an epic's progress by its code: its tickets in planning order, how many are done, how many
 *   there are, the points of the done ones, all the points (a ticket with no points counting 0), and the share done as
 *   a whole percent, 0 when the epic has no ticket. The function columnOf gives the column an epic's tickets put it
 *   in, by the rule the server follows: null unless the code is a ticket of type epic in a visible column, and null
 *   when the epic has no ticket. Both follow the board's tickets, so a computed that calls them updates on a reload.
 */
export const useEpicProgress = () => {
  const { ordered, columns, isResolved, isHidden, isStarted } = useBoard();

  const progressOf = (code) => {
    const tickets = ordered.value.filter((t) => t.parent === code && !isHidden(t.column));
    const finished = tickets.filter((t) => isResolved(t.column));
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

  const columnOf = (code) => {
    const epic = ordered.value.find((t) => t.code === code);
    if (epic?.type !== 'epic' || isHidden(epic.column)) return null;
    const { tickets } = progressOf(code);
    if (!tickets.length) return null;
    const names = columns.value.map((c) => c.name);
    if (tickets.every((t) => isResolved(t.column))) return names.find(isResolved);
    const started = names.find(isStarted);
    const underWay = tickets.some((t) => isStarted(t.column) || isResolved(t.column));
    return started && underWay ? started : names[0];
  };

  return { progressOf, columnOf };
};
