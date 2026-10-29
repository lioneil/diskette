import { computed, nextTick } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useSidebar } from '@/composables/useSidebar.js';

// The sidebar's column list: the lanes shown, their ticket counts, and jumping to one.
export function useColumnNavigation() {
  const { closeSheet } = useSidebar();
  const { columns: all, tickets } = useBoard();
  const { isolated, isolateColumn } = useBoardView();

  const columns = computed(() => all.value.filter((c) => !c.hidden));
  const countOf = (name) => tickets.value.filter((t) => t.column === name).length;
  const total = computed(() => columns.value.reduce((n, c) => n + countOf(c.name), 0));

  // Collapses every other lane so the column stands alone, or opens them all again when it already
  // does, and brings the column to the left edge of the board.
  async function goTo(name) {
    isolateColumn(name);
    await nextTick();
    document.getElementById(`col-${name}`)?.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'smooth' });
    closeSheet();
  }

  return { columns, total, countOf, isolated, goTo };
}
