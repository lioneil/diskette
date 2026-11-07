import { onMounted, onScopeDispose, toValue, watch } from 'vue';
import Sortable from 'sortablejs';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useDropPosition } from '@/composables/useDropPosition.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

/**
 * Provides drag and drop on one lane's list of cards. SortableJS moves the card in the page while it is dragged; on the
 * drop the card is put back where Vue rendered it and the move is made through the store, which renders it in its new
 * place, so the page and Vue's picture of it always agree. Live reloads wait while a card is dragged and until its move
 * is answered.
 *
 * @param {import('vue').MaybeRefOrGetter<globalThis.HTMLElement>} list - The lane's list element, or a ref or function
 *   that returns it.
 */
export const useLaneSortable = (list) => {
  const { ordered } = useBoard();
  const { sort } = useBoardView();
  const { dropPosition } = useDropPosition();
  const { canWrite } = useMeta();
  const { move } = useTicketWrites();
  const { toast } = useToast();
  const { hold, release } = useLiveUpdates();
  let sortable = null;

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
    if (e.from === e.to && e.oldIndex === e.newIndex) return;
    const manual = sort.field === 'manual';
    if (e.from === e.to && !manual) {
      toast('Switch to Manual order to reorder', 'info');
      return;
    }
    const others = lane(column).filter((c) => c !== code);
    await move(code, column, manual ? dropPosition(lane(column), code, { after, before }) : others.length);
  };

  const onEnd = (e) => {
    drop(e).finally(release);
  };

  onMounted(() => {
    sortable = Sortable.create(toValue(list), {
      group: 'diskette-lanes',
      draggable: '[role="listitem"]',
      ghostClass: 'lane-sortable-ghost',
      chosenClass: 'lane-sortable-chosen',
      dragClass: 'lane-sortable-drag',
      animation: 150,
      delay: 150,
      delayOnTouchOnly: true,
      disabled: !canWrite.value,
      onStart: hold,
      onEnd,
    });
  });
  watch(canWrite, (can) => sortable?.option('disabled', !can));
  onScopeDispose(() => sortable?.destroy());
};
