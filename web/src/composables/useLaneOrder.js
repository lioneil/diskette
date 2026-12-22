import { useBoard } from '@/composables/useBoard.js';
import { useBoardSort } from '@/composables/useBoardSort.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useLaneSorts } from '@/composables/useLaneSorts.js';

// The sort only a resolved lane offers, listed after the board's own.
const RECENTLY_DONE = { key: 'resolved', label: 'Recently done' };

/**
 * Names the sorts of a board lane, for its sort choices and for the moves that only the rank order allows.
 *
 * @returns {{
 *   choicesFor: (column: string) => { key: string, label: string }[],
 *   sortName: (column: string) => string,
 *   refusal: (column: string) => string,
 * }} The function that gives the sorts a lane offers (the board's and, on a resolved lane, Recently done), the one
 *   that gives the label of the sort in effect in a lane, and the one that gives what to say when a lane in another sort
 *   refuses a reorder: a lane with its own sort is named, and one that follows the board's is not.
 */
export const useLaneOrder = () => {
  const { columnTitle, isResolved } = useBoard();
  const { sortItems, orderName } = useBoardSort();
  const { sortOf } = useBoardView();
  const { laneSort } = useLaneSorts();

  /** Gives the sorts a lane offers. */
  const choicesFor = (column) => (isResolved(column) ? [...sortItems.value, RECENTLY_DONE] : sortItems.value);

  /** Gives the label of the sort in effect in a lane. */
  const sortName = (column) => {
    const field = sortOf(column);
    return choicesFor(column).find((choice) => choice.key === field).label;
  };

  /** Says how to make a lane take a reorder. */
  const refusal = (column) =>
    laneSort(column)
      ? `Sort ${columnTitle(column)} by ${orderName.value} to reorder`
      : `Switch to ${orderName.value} to reorder`;

  return { choicesFor, sortName, refusal };
};
