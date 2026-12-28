import { onMounted, onScopeDispose, toValue, watch } from 'vue';
import Sortable from 'sortablejs';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardBatchMoves } from '@/composables/useBoardBatchMoves.js';
import { useBoardDrag } from '@/composables/useBoardDrag.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useDropPosition } from '@/composables/useDropPosition.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useLaneOrder } from '@/composables/useLaneOrder.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

/**
 * Provides drag and drop on one lane's list of cards. SortableJS moves the card in the page while it is dragged; on the
 * drop the card is put back where Vue rendered it and the move is made through the store, which renders it in its new
 * place, so the page and Vue's picture of it always agree. An epic card that has tickets cannot be dragged to a lane
 * other than the one its tickets give. Live reloads wait while a card is dragged and until its move is answered.
 * Dragging a selected card while others are selected moves the whole selection, which an epic in it never blocks. The
 * lifted card is a copy the board draws itself, the same in every browser. No card can be dragged while a batch runs.
 * No key press reaches the page while a card is dragged.
 *
 * @param {import('vue').MaybeRefOrGetter<globalThis.HTMLElement>} list - The lane's list element, or a ref or function
 *   that returns it.
 */
export const useLaneSortable = (list) => {
  const { ordered } = useBoard();
  const { sortOf } = useBoardView();
  const { refusal } = useLaneOrder();
  const { dropPosition } = useDropPosition();
  const { canWrite } = useMeta();
  const { move } = useTicketWrites();
  const { toast } = useToast();
  const { hold, release } = useLiveUpdates();
  const { columnOf } = useEpicProgress();
  const { selected, isSelected, count } = useBoardSelection();
  const { moveTo, moveToPlace, isBusy } = useBoardBatchMoves();
  const drag = useBoardDrag();
  const isMotionReduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  let sortable = null;
  let refused = false;
  let dragging = false;
  // Whether the card being dragged takes the rest of the selection with it.
  let isSelectionDrag = false;

  const visible = (el) => [...el.querySelectorAll(':scope > [data-code]')].map((card) => card.dataset.code);
  const lane = (column) => ordered.value.filter((t) => t.column === column).map((t) => t.code);

  const drop = async (e) => {
    // A filter changed during the drag may have taken the card off the board. Putting it back would draw it again.
    if (!e.item.parentNode) return;
    const code = e.item.dataset.code;
    const column = e.to.dataset.column;
    const shown = visible(e.to);
    const at = shown.indexOf(code);
    // The nearest card on a side of the drop place that stays where it is, so is none the drag takes along.
    const stays = (c) => !isSelectionDrag || !isSelected(c);
    const neighbors = {
      after: shown.slice(0, at).findLast(stays) ?? null,
      before: shown.slice(at + 1).find(stays) ?? null,
    };
    e.item.remove();
    e.from.insertBefore(e.item, e.from.children[e.oldIndex] ?? null);
    if (e.from === e.to && (e.oldIndex === e.newIndex || refused)) return;
    const isManual = sortOf(column) === 'manual';
    if (e.from === e.to && !isManual) {
      toast(refusal(column), 'info');
      return;
    }
    if (isSelectionDrag) {
      await (isManual ? moveToPlace(column, neighbors, code) : moveTo(column, code));
      return;
    }
    const others = lane(column).filter((c) => c !== code);
    await move(code, column, isManual ? dropPosition(lane(column), code, neighbors) : others.length);
  };

  // SortableJS swallows the next click after a drag it draws itself. A drag that ends without a click leaves that
  // guard for the writer's next one, so a click on nothing is sent once the end is over.
  const spendClickGuard = () => setTimeout(() => document.dispatchEvent(new MouseEvent('click')));

  // A browser sends no key to the page during a drag of its own, and the page relies on that: Vue cannot redraw the
  // lanes around a card SortableJS has moved, which a key that changes a filter would have it do.
  const blockKey = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const unblockKeys = () => window.removeEventListener('keydown', blockKey, true);

  const onStart = (e) => {
    refused = false;
    dragging = true;
    hold();
    window.addEventListener('keydown', blockKey, true);
    const code = e.item.dataset.code;
    isSelectionDrag = isSelected(code) && count.value > 1;
    // The dragged card keeps the look of the drop place, so only the others fade.
    drag.begin(isSelectionDrag ? selected.value.filter((c) => c !== code) : []);
  };

  // An epic card that has tickets, dragged alone, stays in the lane they give; the toast says why once in a drag.
  const onMove = (e) => {
    if (isSelectionDrag) return true;
    const code = e.dragged.dataset.code;
    const follows = columnOf(code);
    if (e.from === e.to || !follows || e.to.dataset.column === follows) return true;
    if (!refused) toast(`${code} follows its tickets`, 'info');
    refused = true;
    return false;
  };

  const onEnd = (e) => {
    dragging = false;
    unblockKeys();
    drag.end();
    drop(e).finally(release);
    spendClickGuard();
  };

  onMounted(() => {
    sortable = Sortable.create(toValue(list), {
      group: 'diskette-lanes',
      draggable: '[data-code]',
      ghostClass: 'kanban-card-ghost',
      chosenClass: 'kanban-card-chosen',
      dragClass: 'kanban-card-drag',
      // The board draws the lifted card, since a browser's own drag picture shows no stack or count.
      forceFallback: true,
      // Outside the lane, the copy is not clipped by it, and it is no card of the list when the drop counts them.
      fallbackOnBody: true,
      animation: isMotionReduced.value ? 0 : 150,
      delay: 150,
      delayOnTouchOnly: true,
      // A drag waits for the same 10 px as the long press, so a touch or a click that trembles less stays a press.
      fallbackTolerance: 10,
      disabled: !canWrite.value || isBusy.value,
      onStart,
      onMove,
      onEnd,
    });
  });
  watch([canWrite, isBusy], ([can, busy]) => sortable?.option('disabled', !can || busy));
  watch(isMotionReduced, (reduced) => sortable?.option('animation', reduced ? 0 : 150));
  // Destroying a Sortable in the middle of its own drag ends that drag without an end event, so what its start and end
  // do is undone here.
  const destroy = () => {
    if (dragging) {
      dragging = false;
      unblockKeys();
      drag.end();
      release();
      spendClickGuard();
    }
    // Nor does it remove the lifted copy from body. The first lane destroyed ends the drag for all of them, so every
    // lane removes it.
    Sortable.ghost?.remove();
    sortable?.destroy();
  };
  onScopeDispose(destroy);
};
