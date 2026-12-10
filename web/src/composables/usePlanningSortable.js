import { onMounted, onScopeDispose, toValue, watch } from 'vue';
import Sortable from 'sortablejs';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningBatchMoves } from '@/composables/usePlanningBatchMoves.js';
import { usePlanningDrag } from '@/composables/usePlanningDrag.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningRowMoves } from '@/composables/usePlanningRowMoves.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningView } from '@/composables/usePlanningView.js';

// The rows of a list. SortableJS puts a copy of the lifted row in the source list while it is dragged; it is no row.
const rowsOf = (list) =>
  [...list.children].filter((el) => el.dataset.code && !el.classList.contains('planning-rows-lifted'));
const stillMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/**
 * Drag and drop on the rows of one Planning group. Every group's list is one SortableJS group, so a row can be dragged
 * into any open or planned sprint or the Backlog. SortableJS moves the row in the page while it is dragged, shown as
 * the drop line; on the drop the row is put back where Vue rendered it and the move is made through the ticket writes,
 * which render it in its new place. The line goes to any place in a group, whatever the columns of its rows. Live
 * reloads wait while a row is dragged and until its move is answered. Dragging a selected row while others are selected
 * moves the whole selection. No row can be dragged while a batch moves the selection.
 *
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null>} list - The group's list element.
 * @param {import('vue').MaybeRefOrGetter<boolean>} draggable - Whether the group takes drags.
 */
export const usePlanningSortable = (list, draggable) => {
  const { canWrite } = useMeta();
  const { moveToGroup, reorder } = usePlanningRowMoves();
  const { groupsInOrder, groupOf } = usePlanningGroups();
  const { shownRowsFor, placeAmongShown } = usePlanningFilter();
  const { canReorder, sortName } = usePlanningView();
  const { announce } = useAnnounce();
  const { drag, begin, over, end } = usePlanningDrag();
  const { hold, release } = useLiveUpdates();
  const { isBusy, moveToPlace, moveTo } = usePlanningBatchMoves();
  const { selected, count, isSelected } = usePlanningSelection();
  let sortable = null;
  // The faded copy of the dragged row that keeps its place in the source list, so no list changes height on a drag.
  let origin = null;
  // Whether Escape ended the drag in progress, which then writes nothing.
  let canceled = false;

  // SortableJS ends its drag when the pointer is released on the document, so Escape sends it the release it listens
  // for: a pointer event, or a mouse event where its pointer support is off, as in desktop Safari.
  const onEscape = (e) => {
    if (e.key !== 'Escape' || e.isComposing) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    canceled = true;
    const init = { bubbles: true, cancelable: true };
    document.dispatchEvent(
      sortable?.options.supportPointer ? new PointerEvent('pointerup', init) : new MouseEvent('mouseup', init),
    );
  };
  // The release that follows a cancel would click the row it ends on, which opens the ticket, so the click after the
  // next release is swallowed, after SortableJS's own click guard has had its turn. A new press also ends the wait.
  const swallowClick = () => {
    const stop = () => {
      document.removeEventListener('click', swallow, true);
      window.removeEventListener('pointerdown', stop, true);
      window.removeEventListener('pointerup', disarm, true);
      window.removeEventListener('mouseup', disarm, true);
    };
    const swallow = (e) => {
      e.preventDefault();
      e.stopPropagation();
      stop();
    };
    const disarm = () => setTimeout(stop);
    document.addEventListener('click', swallow, true);
    window.addEventListener('pointerdown', stop, true);
    window.addEventListener('pointerup', disarm, true);
    window.addEventListener('mouseup', disarm, true);
  };
  const stopListening = () => window.removeEventListener('keydown', onEscape, true);

  const showOrigin = (item) => {
    origin = item.cloneNode(true);
    origin.classList.remove('planning-rows-line', 'planning-rows-chosen');
    origin.classList.add('planning-rows-origin');
    origin.querySelector('[data-planning-row]')?.setAttribute('data-planning-row-faded', '');
    origin.querySelectorAll('[data-avatar]').forEach((el) => el.setAttribute('data-faded', ''));
    origin.removeAttribute('data-code');
    origin.removeAttribute('data-column');
    origin.setAttribute('aria-hidden', 'true');
    origin.setAttribute('inert', '');
    origin.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    item.before(origin);
  };

  const hideOrigin = () => {
    origin?.remove();
    origin = null;
  };

  const onStart = (e) => {
    showOrigin(e.item);
    hold();
    canceled = false;
    window.addEventListener('keydown', onEscape, true);
    const code = e.item.dataset.code;
    const isSelectionDrag = isSelected(code) && count.value > 1;
    if (isSelectionDrag) begin(code, e.from.dataset.group, selected.value.slice());
    else begin(code, e.from.dataset.group);
    if (!canReorder.value) {
      const what = isSelectionDrag
        ? 'the tickets on another group to move them'
        : 'the ticket on another group to move it';
      announce(`Sorted by ${sortName.value}. Drop ${what}.`);
    }
  };

  // Every place in a group takes the drop line. The target group is reported for the drag state.
  const onMove = (e) => {
    over(e.to.dataset.group);
    return true;
  };

  const drop = async (e) => {
    hideOrigin();
    const rows = rowsOf(e.to);
    const position = rows.indexOf(e.item);
    const code = e.item.dataset.code;
    const codes = drag.value?.codes ?? [];
    e.item.remove();
    e.from.insertBefore(e.item, e.from.children[e.oldIndex] ?? null);
    end();
    if (canceled) {
      canceled = false;
      swallowClick();
      return;
    }
    if (codes.length > 1) {
      const chosen = new Set(codes);
      // The drop line's place among the rows that stay: the dragged row counts, the other selected rows do not.
      const index = rows.filter((el) => el === e.item || !chosen.has(el.dataset.code)).indexOf(e.item);
      const group = groupsInOrder().find((g) => g.code === e.to.dataset.group);
      if (!group) return;
      if (canReorder.value) return moveToPlace(group, index, code);
      if (codes.every((c) => groupOf(c).code === group.code)) return;
      return moveTo(group, code);
    }
    if (e.from === e.to) {
      if (!canReorder.value) return;
      const group = groupOf(code);
      if (position === shownRowsFor(group).findIndex((t) => t.code === code)) return;
      const at = placeAmongShown(code, group, position);
      if (at !== null) await reorder(code, at);
      return;
    }
    const group = groupsInOrder().find((g) => g.code === e.to.dataset.group);
    if (group) {
      const place = canReorder.value && rows.length > 1 ? placeAmongShown(code, group, position) : null;
      await moveToGroup(code, group, place);
    }
  };

  const onEnd = (e) => {
    stopListening();
    // The writes report their own failures, so a rejection here has nothing more to say.
    drop(e)
      .catch(() => {})
      .finally(release);
  };

  const create = () => {
    sortable = Sortable.create(toValue(list), {
      group: 'diskette-planning',
      draggable: '[data-code]',
      filter: '[data-actions], [data-select]',
      preventOnFilter: false,
      forceFallback: true,
      ghostClass: 'planning-rows-line',
      chosenClass: 'planning-rows-chosen',
      dragClass: 'planning-rows-lifted',
      fallbackClass: 'planning-rows-lifted',
      animation: stillMotion() ? 0 : 150,
      delay: 150,
      delayOnTouchOnly: true,
      disabled: !canWrite.value || isBusy.value,
      sort: canReorder.value,
      onStart,
      onMove,
      onEnd,
    });
  };

  onMounted(() => {
    if (toValue(draggable)) create();
  });
  // Destroying a Sortable in the middle of its own drag ends that drag without an end event, so the drag state and the
  // hold on the live updates are ended here.
  const destroy = () => {
    stopListening();
    hideOrigin();
    if (sortable && drag.value?.from === toValue(list)?.dataset.group) {
      end();
      release();
    }
    sortable?.destroy();
    sortable = null;
  };

  watch(
    () => toValue(draggable),
    (on) => {
      destroy();
      if (on) create();
    },
  );
  watch([canWrite, isBusy], ([can, busy]) => sortable?.option('disabled', !can || busy));
  watch(canReorder, (on) => sortable?.option('sort', on));
  onScopeDispose(destroy);
};
