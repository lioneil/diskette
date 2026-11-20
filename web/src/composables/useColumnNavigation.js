import { computed, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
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
 *   opensAll: (name: string) => boolean,
 *   goTo: (name: string) => Promise<void>,
 * }} The columns the board shows, the number of tickets in them (epics left out while the board hides them), the
 *   function that counts a column's tickets without those epics, the function that tells whether a lane is the one left
 *   open, the function that tells whether picking a column opens every lane again (only on the board), and the
 *   function that collapses every other lane so the column stands alone (or, on the board, opens them all again when it
 *   already does) and brings the column to the left edge of the board, going to the board first from the Planning page.
 */
export const useColumnNavigation = () => {
  const { closeSheet } = useSidebar();
  const router = useRouter();
  const { view } = useCurrentView();
  const { columns: all, tickets } = useBoard();
  const { isolated, isolateColumn } = useBoardView();
  const { isOnBoard } = useBoardEpics();

  const columns = computed(() => all.value.filter((c) => !c.hidden));
  const countOf = (name) => tickets.value.filter((t) => t.column === name && isOnBoard(t)).length;
  const total = computed(() => columns.value.reduce((n, c) => n + countOf(c.name), 0));

  // Only the board opens every lane again from the lane left open: the Planning page shows no lanes, so a pick there
  // is a way back to the column.
  const opensAll = (name) => view.value === 'board' && isolated(name);

  // Collapses every other lane so the column stands alone, or opens them all again when it already
  // does, and brings the column to the left edge of the board. From the Planning page it goes to the board first and
  // keeps the column standing alone when it already does.
  const goTo = async (name) => {
    if (view.value === 'planning') {
      await router.push('/board');
      if (!isolated(name)) isolateColumn(name);
    } else {
      isolateColumn(name);
    }
    await nextTick();
    document.getElementById(`col-${name}`)?.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'smooth' });
    closeSheet();
  };

  return { columns, total, countOf, isolated, opensAll, goTo };
};
