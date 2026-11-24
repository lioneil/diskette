import { nextTick } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardSort } from '@/composables/useBoardSort.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useDropPosition } from '@/composables/useDropPosition.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

/**
 * Moves the focused card with Alt and an arrow key: up or down one visible place in its lane, left or right to the
 * nearest lane that is not collapsed, except an epic that has tickets, which stays in the lane they give. A card moved
 * to another lane keeps its rank and appears where that rank places it there. The card keeps the focus and scrolls
 * into sight, and the move is announced for a screen reader.
 *
 * @returns {{
 *   onMoveKey: (e: globalThis.KeyboardEvent) => Promise<void>,
 * }} The keydown handler that moves the card.
 */
export const useCardMoveKeys = () => {
  const { ordered, columnTitle } = useBoard();
  const { sort, viewColumns, collapsed } = useBoardView();
  const { orderName } = useBoardSort();
  const { dropPosition } = useDropPosition();
  const { canWrite } = useMeta();
  const { move } = useTicketWrites();
  const { announce } = useAnnounce();
  const { columnOf } = useEpicProgress();

  const lane = (column) => ordered.value.filter((t) => t.column === column).map((t) => t.code);

  const moveWithin = (code, column, shown, key) => {
    if (sort.field !== 'manual') {
      announce(`Switch to ${orderName.value} to reorder`);
      return false;
    }
    const i = shown.indexOf(code);
    const up = key === 'ArrowUp';
    if (i === (up ? 0 : shown.length - 1)) return false;
    const neighbor = shown[i + (up ? -1 : 1)];
    move(code, column, dropPosition(lane(column), code, up ? { before: neighbor } : { after: neighbor }));
    announce(`${code} moved to position ${i + (up ? 0 : 2)} of ${shown.length} in ${columnTitle(column)}`);
    return true;
  };

  const moveAcross = (code, column, key) => {
    const names = viewColumns.value.map((c) => c.name).filter((n) => n === column || !collapsed.has(n));
    const target = names[names.indexOf(column) + (key === 'ArrowLeft' ? -1 : 1)];
    if (!target) return false;
    const follows = columnOf(code);
    if (follows && follows !== target) {
      announce(`${code} follows its tickets`);
      return false;
    }
    move(code, target, null);
    announce(`${code} moved to ${columnTitle(target)}`);
    return true;
  };

  const onMoveKey = async (e) => {
    const card = e.target.closest?.('[data-card]');
    if (!card || !canWrite.value || e.ctrlKey || e.metaKey || e.shiftKey || !ARROWS.includes(e.key)) return;
    e.preventDefault();
    const code = card.dataset.card;
    const body = card.closest('[data-column]');
    const column = body.dataset.column;
    const shown = [...body.querySelectorAll(':scope > [data-code]')].map((el) => el.dataset.code);
    const vertical = e.key === 'ArrowUp' || e.key === 'ArrowDown';
    const moved = vertical ? moveWithin(code, column, shown, e.key) : moveAcross(code, column, e.key);
    if (!moved) return;
    await nextTick();
    const moving = /** @type {HTMLElement | null} */ (document.querySelector(`[data-card="${CSS.escape(code)}"]`));
    moving?.focus({ preventScroll: true });
    moving?.scrollIntoView({ block: 'nearest' });
  };

  return { onMoveKey };
};
