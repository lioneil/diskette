import { computed, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useBoardSprint } from '@/composables/useBoardSprint.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useSidebar } from '@/composables/useSidebar.js';

/**
 * Provides the sidebar's column list: the lanes shown, their ticket counts, and jumping to one.
 *
 * @returns {{
 *   columns: import('vue').ComputedRef<import('@/api/meta.js').Column[]>,
 *   total: import('vue').ComputedRef<number>,
 *   countOf: (name: string) => number,
 *   isolated: (name: string) => boolean,
 *   isOpeningAll: (name: string) => boolean,
 *   goTo: (name: string) => Promise<void>,
 * }} The columns the board shows, the number of tickets in them (epics left out while the board hides them, and tickets outside the active sprint while one scopes the board), the
 *   function that counts a column's tickets without those epics, the function that tells whether a lane is the one left
 *   open, the function that tells whether picking a column opens every lane again (only on the board), and the
 *   function that collapses every other lane so the column stands alone (or, on the board, opens them all again when it
 *   already does) and brings the column to the left edge of the board. From the Planning page it goes to the board
 *   first and keeps an isolated column isolated.
 */
export const useColumnNavigation = () => {
  const { closeSheet } = useSidebar();
  const router = useRouter();
  const { view } = useCurrentView();
  const { columns: all, tickets } = useBoard();
  const { isolated, isolateColumn } = useBoardView();
  const { isOnBoard } = useBoardEpics();
  const { isInScope } = useBoardSprint();

  const columns = computed(() => all.value.filter((c) => !c.hidden));
  const countOf = (name) => tickets.value.filter((t) => t.column === name && isOnBoard(t) && isInScope(t)).length;
  const total = computed(() => columns.value.reduce((n, c) => n + countOf(c.name), 0));

  // The Planning page shows no lanes, so a pick there is a way back to the column. Only the board has a lane left open
  // that a second pick can close.
  const isOpeningAll = (name) => view.value === 'board' && isolated(name);

  // The toggle is decided before the push because the push changes the view. A pick from the Planning page keeps an
  // isolated column isolated, since the user came back to see it.
  const goTo = async (name) => {
    const isToggling = isOpeningAll(name) || !isolated(name);
    if (view.value === 'planning') await router.push('/board');
    if (isToggling) isolateColumn(name);
    await nextTick();
    document.getElementById(`col-${name}`)?.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'smooth' });
    closeSheet();
  };

  return { columns, total, countOf, isolated, isOpeningAll, goTo };
};
