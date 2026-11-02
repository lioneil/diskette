import { onBeforeUnmount, onMounted, toValue, watch } from 'vue';
import Sortable from 'sortablejs';
import { useBacklogMoves } from '@/composables/useBacklogMoves.js';
import { useBoard } from '@/composables/useBoard.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningDrag } from '@/composables/usePlanningDrag.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';

// The rows of a list. SortableJS puts a copy of the lifted row in the source list while it is dragged; it is no row.
const rowsOf = (list) =>
  [...list.children].filter((el) => el.dataset.code && !el.classList.contains('dk-planning-lifted'));
const stillMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/**
 * Drag and drop on the rows of one Planning group. Every group's list is one SortableJS group, so a row can be dragged
 * into any open or planned sprint or the Backlog. SortableJS moves the row in the page while it is dragged, shown as
 * the drop line; on the drop the row is put back where Vue rendered it and the move is made through the ticket writes,
 * which render it in its new place. The line stays inside the run of rows of the dragged ticket's column, so a ticket
 * is only ever placed among its own column. Live reloads wait while a row is dragged and until its move is answered.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null>} list - The group's list element.
 * @param {import('vue').MaybeRefOrGetter<boolean>} draggable - Whether the group takes drags.
 */
export function usePlanningSortable(list, draggable) {
  const { tickets, columns } = useBoard();
  const { canWrite } = useMeta();
  const { moveToGroup, reorder } = useBacklogMoves();
  const { groupsInOrder } = usePlanningGroups();
  const { drag, begin, over, end } = usePlanningDrag();
  const { hold, release } = useLiveUpdates();
  let sortable = null;
  // The faded copy of the dragged row that keeps its place in the source list, so no list changes height when a drag starts.
  let origin = null;

  const columnOf = (code) => tickets.value.find((t) => t.code === code)?.column;
  const placeOf = (column) => columns.value.findIndex((c) => c.name === column);

  function showOrigin(item) {
    origin = item.cloneNode(true);
    origin.classList.remove('dk-planning-line', 'dk-planning-chosen');
    origin.classList.add('dk-planning-origin');
    origin.removeAttribute('data-code');
    origin.removeAttribute('data-column');
    origin.setAttribute('aria-hidden', 'true');
    origin.setAttribute('inert', '');
    origin.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    item.before(origin);
  }

  function hideOrigin() {
    origin?.remove();
    origin = null;
  }

  function onStart(e) {
    showOrigin(e.item);
    hold();
    begin(e.item.dataset.code, e.from.dataset.group);
  }

  // Keeps the drop line inside the run of rows of the dragged column. A list with no row of that column takes the line
  // at the column's place: before the first row of a later column, or after the last row of an earlier one.
  function onMove(e) {
    const place = placeFor(e);
    if (place !== false) over(e.to.dataset.group);
    return place;
  }

  function placeFor(e) {
    const rows = rowsOf(e.to).filter((el) => el !== e.dragged);
    const column = columnOf(e.dragged.dataset.code);
    const run = rows.filter((el) => columnOf(el.dataset.code) === column);
    if (!rows.length) return true;
    if (run.length) return run.includes(e.related);
    const later = rows.find((el) => placeOf(columnOf(el.dataset.code)) > placeOf(column));
    if (!later) return e.related === rows.at(-1) ? 1 : false;
    if (e.related === later) return -1;
    return e.related === rows[rows.indexOf(later) - 1] ? 1 : false;
  }

  async function drop(e) {
    hideOrigin();
    const newIndex = [...e.to.children].indexOf(e.item);
    const code = e.item.dataset.code;
    const column = columnOf(code);
    const sameColumn = (el) => (el && columnOf(el.dataset.code) === column ? el.dataset.code : null);
    const after = sameColumn(e.item.previousElementSibling);
    const before = sameColumn(e.item.nextElementSibling);
    e.item.remove();
    e.from.insertBefore(e.item, e.from.children[e.oldIndex] ?? null);
    end();
    if (e.from === e.to) {
      if (e.oldIndex === newIndex) return;
      await reorder(code, after ?? before, after === null);
      return;
    }
    const group = groupsInOrder().find((g) => g.code === e.to.dataset.group);
    if (group) await moveToGroup(code, group, after || before ? { after, before } : null);
  }

  function onEnd(e) {
    // The writes report their own failures, so a rejection here has nothing more to say.
    drop(e)
      .catch(() => {})
      .finally(release);
  }

  function create() {
    sortable = Sortable.create(toValue(list), {
      group: 'diskette-planning',
      draggable: '[data-code]',
      filter: '.dk-planning-row-actions',
      preventOnFilter: false,
      forceFallback: true,
      ghostClass: 'dk-planning-line',
      chosenClass: 'dk-planning-chosen',
      dragClass: 'dk-planning-lifted',
      fallbackClass: 'dk-planning-lifted',
      animation: stillMotion() ? 0 : 150,
      delay: 150,
      delayOnTouchOnly: true,
      disabled: !canWrite.value,
      onStart,
      onMove,
      onEnd,
    });
  }

  onMounted(() => {
    if (toValue(draggable)) create();
  });
  // Destroying a Sortable in the middle of its own drag ends that drag without an end event, so the drag state and the
  // hold on the live updates are ended here.
  function destroy() {
    hideOrigin();
    if (sortable && drag.value?.from === toValue(list)?.dataset.group) {
      end();
      release();
    }
    sortable?.destroy();
    sortable = null;
  }

  watch(
    () => toValue(draggable),
    (on) => {
      destroy();
      if (on) create();
    },
  );
  watch(canWrite, (can) => sortable?.option('disabled', !can));
  onBeforeUnmount(destroy);
}
