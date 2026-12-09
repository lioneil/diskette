import { onMounted, onScopeDispose, toValue, watch } from 'vue';
import Sortable from 'sortablejs';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardSort } from '@/composables/useBoardSort.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useDropPosition } from '@/composables/useDropPosition.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

/**
 * Provides drag and drop on one lane's list of cards. SortableJS moves the card in the page while it is dragged; on the
 * drop the card is put back where Vue rendered it and the move is made through the store, which renders it in its new
 * place, so the page and Vue's picture of it always agree. An epic card that has tickets cannot be dragged to a lane
 * other than the one its tickets give. Live reloads wait while a card is dragged and until its move is answered.
 *
 * @param {import('vue').MaybeRefOrGetter<globalThis.HTMLElement>} list - The lane's list element, or a ref or function
 *   that returns it.
 */
export const useLaneSortable = (list) => {
  const { ordered } = useBoard();
  const { sort } = useBoardView();
  const { orderName } = useBoardSort();
  const { dropPosition } = useDropPosition();
  const { canWrite } = useMeta();
  const { move } = useTicketWrites();
  const { toast } = useToast();
  const { hold, release } = useLiveUpdates();
  const { columnOf } = useEpicProgress();
  let sortable = null;
  let refused = false;
  let dragging = false;

  const visible = (el) => [...el.querySelectorAll(':scope > [data-code]')].map((card) => card.dataset.code);
  const lane = (column) => ordered.value.filter((t) => t.column === column).map((t) => t.code);

  const drop = async (e) => {
    const code = e.item.dataset.code;
    const column = e.to.dataset.column;
    const shown = visible(e.to);
    const at = shown.indexOf(code);
    const after = shown[at - 1] ?? null;
    const before = shown[at + 1] ?? null;
    e.item.remove();
    e.from.insertBefore(e.item, e.from.children[e.oldIndex] ?? null);
    if (e.from === e.to && (e.oldIndex === e.newIndex || refused)) return;
    const manual = sort.field === 'manual';
    if (e.from === e.to && !manual) {
      toast(`Switch to ${orderName.value} to reorder`, 'info');
      return;
    }
    const others = lane(column).filter((c) => c !== code);
    await move(code, column, manual ? dropPosition(lane(column), code, { after, before }) : others.length);
  };

  const onStart = () => {
    refused = false;
    dragging = true;
    hold();
  };

  // An epic card that has tickets stays in the lane they give; the toast says why once in a drag.
  const onMove = (e) => {
    const code = e.dragged.dataset.code;
    const follows = columnOf(code);
    if (e.from === e.to || !follows || e.to.dataset.column === follows) return true;
    if (!refused) toast(`${code} follows its tickets`, 'info');
    refused = true;
    return false;
  };

  const onEnd = (e) => {
    dragging = false;
    drop(e).finally(release);
  };

  onMounted(() => {
    sortable = Sortable.create(toValue(list), {
      group: 'diskette-lanes',
      draggable: '[data-code]',
      ghostClass: 'kanban-card-ghost',
      chosenClass: 'kanban-card-chosen',
      dragClass: 'kanban-card-drag',
      animation: 150,
      delay: 150,
      delayOnTouchOnly: true,
      // A touch drag waits for the same 10 px as the long press, so a touch that trembles less stays a press.
      fallbackTolerance: 10,
      disabled: !canWrite.value,
      onStart,
      onMove,
      onEnd,
    });
  });
  watch(canWrite, (can) => sortable?.option('disabled', !can));
  // Destroying a Sortable in the middle of its own drag ends that drag without an end event, so the hold taken at its
  // start is released here.
  const destroy = () => {
    if (dragging) {
      dragging = false;
      release();
    }
    sortable?.destroy();
  };
  onScopeDispose(destroy);
};
