import { computed } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useBoardSprint } from '@/composables/useBoardSprint.js';

/**
 * Provides the number of tickets the sidebar's Board row shows: the tickets in the lanes the board shows, leaving out
 * epics while the board hides them and tickets outside the active sprint while one scopes the board.
 *
 * @returns {{ total: import('vue').ComputedRef<number> }} The ticket count of the board.
 */
export const useBoardCount = () => {
  const { columns: all, tickets } = useBoard();
  const { isOnBoard } = useBoardEpics();
  const { isInScope } = useBoardSprint();

  const columns = computed(() => all.value.filter((c) => !c.hidden));
  /** Counts the tickets the board shows in a lane. */
  const countOf = (name) => tickets.value.filter((t) => t.column === name && isOnBoard(t) && isInScope(t)).length;
  const total = computed(() => columns.value.reduce((n, c) => n + countOf(c.name), 0));

  return { total };
};
