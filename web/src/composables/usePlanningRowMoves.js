import { nextTick } from 'vue';
import { getTicket } from '@/api/tickets.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningMotion } from '@/composables/usePlanningMotion.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

const ARROWS = { ArrowUp: true, ArrowDown: false };
const DONE_TOAST = (code) => `Moved ${code} to the backlog. Done tickets are not listed there.`;
const points = (ticket) => ticket.points ?? 0;

// The move of each ticket still waiting on its answer, so a second move of the same ticket starts from the first one's
// result.
const queued = new Map();

/**
 * The moves of a ticket on the Planning page: to another group, which changes its sprint, and to another place in its
 * group, whatever the columns of the rows around it. Each is written through the ticket writes in one edit, so the card
 * changes at once and goes back when the server refuses, and each is announced for a screen reader. A viewer without
 * write access makes no request. A move the caller asks to animate also shows where the row went, once the page shows
 * the new order.
 *
 * @returns {{
 *   onMoveKey: (e: KeyboardEvent) => Promise<void>,
 *   moveToGroup: (code: string, group: object, position?: number | null, motion?: { animate?: boolean }) => Promise<void>,
 *   reorder: (code: string, position: number, said?: string, motion?: { animate?: boolean }) => Promise<void>,
 *   toEdge: (code: string, edge: 'top' | 'bottom') => Promise<void>,
 *   removeRow: (code: string, write: () => Promise<boolean>) => Promise<void>,
 *   settleConflict: (code: string, options?: { warn?: boolean }) => Promise<void>,
 *   placeText: (code: string, group: object) => string,
 * }} The handler of Alt with Up or Down on a row, which moves the ticket one place or into the neighboring group; move
 *   a ticket to a group, optionally to a 0-based position there; move it to a 0-based position in its own group, with
 *   the toast text it is given (both take `{ animate: true }` to show where the row went); move it to the first or
 *   last place of its group; and run a write that removes a ticket, then focus the row that was below it, else the
 *   row above, else the group's chevron, or the row itself when the write did not remove it; and show a ticket as the
 *   server has it after a conflict, with a warning unless `{ warn: false }`; and tell where a ticket stands in a group,
 *   as "position 2 of 5 in SPRINT-0003".
 */
export const usePlanningRowMoves = () => {
  const { tickets, columns } = useBoard();
  const { canWrite } = useMeta();
  const { saveEdit, preview } = useTicketWrites();
  const { announce } = useAnnounce();
  const { toast } = useToast();
  const { count } = useFormat();
  const { capture } = usePlanningMotion();
  const { isCollapsed } = usePlanningCollapse();
  const { isFiltering, viewRowsFor, shownRowsFor, partOf, placeAmong, placeAmongShown } = usePlanningFilter();
  const { canReorder } = usePlanningView();
  const { active, backlog, rowsFor, groupOf, groupsInOrder, tallyAfter } = usePlanningGroups();

  const cardOf = (code) => tickets.value.find((t) => t.code === code);
  const isResolved = (column) => columns.value.find((c) => c.name === column)?.resolved === true;
  const nameOf = (group) => (group.code === backlog.code ? 'the backlog' : group.code);

  const say = (text, kind = 'success') => {
    announce(text);
    if (kind === 'warning') toast(text, 'warning');
  };

  // Focuses the element the selector names once the page has drawn it where it now is.
  const focusAt = async (selector) => {
    await nextTick();
    document.querySelector(selector)?.focus({ preventScroll: true });
  };

  // Writes the move and, when asked, shows where the row went once the page has drawn the previewed order.
  const writeWithMotion = async (animate, code, write) => {
    const play = animate ? capture() : null;
    const written = write();
    if (play) {
      await nextTick();
      play(code);
    }
    return written;
  };

  const rowSelector = (code) => `[data-row="${CSS.escape(code)}"]`;
  const focusRow = (code) => focusAt(rowSelector(code));

  const chevronSelector = (group) => `[data-group="${CSS.escape(group.code)}"] [data-chevron]`;

  // Where focus goes when a ticket leaves the page: the row below it in its group, else the row above, else the
  // group's chevron.
  const selectorAfterLeaving = (code, group) => {
    const rows = shownRowsFor(group);
    const at = rows.findIndex((t) => t.code === code);
    const next = rows[at + 1] ?? rows[at - 1];
    return next ? rowSelector(next.code) : chevronSelector(group);
  };

  // The words of the toast for a move between groups, from and to being the groups it leaves and enters.
  const toastFor = (card, from, to) => {
    const sprint = active.value;
    if (sprint && to.code === sprint.code) {
      const now = rowsFor(sprint).reduce((sum, t) => sum + points(t), 0) + points(card);
      return `Added ${card.code} to the active sprint ${sprint.code}, now ${count(now, 'point')}`;
    }
    if (sprint && from.code === sprint.code) {
      const now = rowsFor(sprint).reduce((sum, t) => sum + points(t), 0) - points(card);
      return `Removed ${card.code} from the active sprint ${sprint.code}, now ${count(now, 'point')}`;
    }
    return `Moved ${card.code} to ${nameOf(to)}`;
  };

  // Shows the ticket as the server has it after another writer changed it, and says the move did not happen unless
  // warn is false, where the caller reports.
  const settleConflict = async (code, { warn = true } = {}) => {
    try {
      const fresh = await getTicket(code);
      const card = cardOf(code);
      if (card) preview(code, Object.fromEntries(Object.keys(card).map((k) => [k, fresh[k]])));
    } catch {
      // The live update brings the ticket's new state.
    }
    if (warn) say(`${code} changed elsewhere. Its row is up to date; move it again.`, 'warning');
  };

  // Puts a done ticket that was sent to the backlog back in the sprint it came from, with the hash the move gave it, so
  // a change made elsewhere since then is a conflict and not overwritten.
  const moveBack = async (code, from, hash) => {
    if (!canWrite.value || !cardOf(code)) return;
    const result = await saveEdit(code, { sprint: from.code }, hash, `Moved ${code} back to ${from.code}`);
    if (result.conflict) return settleConflict(code);
    if (result.error) return say(result.error.message);
    announce(`${code} moved back to ${from.code}`);
    await focusRow(code);
  };

  const send = async (code, group, position, animate) => {
    const card = cardOf(code);
    if (!canWrite.value || !card) return;
    if (group.state === 'closed') return say(`${group.name} is closed and cannot take tickets`, 'warning');
    const from = groupOf(code);
    if (from.code === group.code) return;
    const doneToBacklog = group.code === backlog.code && isResolved(card.column);
    const said = doneToBacklog ? DONE_TOAST(code) : toastFor(card, from, group);
    const told = doneToBacklog
      ? `${code} moved to the backlog. Done tickets are not listed there. Undo is in the notification.`
      : `${code} moved to ${nameOf(group)}, which now has ${tallyAfter(group, [code], group.code).replace(', ', ' and ')}`;
    const leaving = selectorAfterLeaving(code, from);
    let movedHash = null;
    const undo = doneToBacklog ? { label: 'Undo', run: () => moveBack(code, from, movedHash) } : undefined;
    const fields = { sprint: group.code === backlog.code ? '' : group.code };
    if (typeof position === 'number' && !doneToBacklog && rowsFor(group).length > 0) fields.position = position;
    const result = await writeWithMotion(animate, code, () => saveEdit(code, fields, card.hash, said, undo));
    if (result.conflict || result.error) {
      if (result.conflict) await settleConflict(code);
      else say(result.error.message);
      return focusRow(code);
    }
    movedHash = result.saved.hash;
    announce(told);
    await (doneToBacklog ? focusAt(leaving) : focusRow(code));
  };

  // Runs a write that removes the ticket and focuses where the ticket was once it has left, or the row itself when the
  // write did not remove it. The write asks first, so the neighbor chosen before it may have left by the time it is
  // answered; the group's chevron takes focus then.
  const removeRow = async (code, write) => {
    const group = groupOf(code);
    const leaving = selectorAfterLeaving(code, group);
    if (!(await write())) return focusRow(code);
    await nextTick();
    /** @type {HTMLElement | null} */
    const target = document.querySelector(leaving) ?? document.querySelector(chevronSelector(group));
    target?.focus({ preventScroll: true });
  };

  // Runs work for code once the move before it on code has been answered, so it reads the card's hash and place as that
  // move left them.
  const inOrder = (code, work) => {
    const before = queued.get(code);
    const afterPrevious = async () => {
      await before.catch(() => {});
      return work();
    };
    const mine = before ? afterPrevious() : work();
    queued.set(code, mine);
    return mine.finally(() => {
      if (queued.get(code) === mine) queued.delete(code);
    });
  };

  const moveToGroup = (code, group, position = null, { animate = false } = {}) =>
    inOrder(code, () => send(code, group, position, animate));

  // Where the ticket stands once it has moved, among the rows the page lists for the group.
  const placeText = (code, group) => {
    const list = isFiltering.value ? shownRowsFor(group) : viewRowsFor(group);
    const place = list.findIndex((t) => t.code === code) + 1;
    if (place === 0) {
      // A live update has hidden the ticket from the page's rows, so the place is told in the group's rank order.
      const whole = rowsFor(group);
      const rank = whole.findIndex((t) => t.code === code) + 1;
      if (rank === 0) return nameOf(group);
      return `position ${rank} of ${whole.length} in ${nameOf(group)}`;
    }
    return `position ${place} of ${list.length}${isFiltering.value ? ' shown' : ''} in ${nameOf(group)}`;
  };

  const place = async (code, position, said, animate) => {
    const card = cardOf(code);
    if (!canWrite.value || !card || !canReorder.value || position == null) return;
    const group = groupOf(code);
    const rows = rowsFor(group);
    const at = rows.findIndex((t) => t.code === code);
    if (at < 0) return;
    const to = Math.min(Math.max(position, 0), rows.length - 1);
    if (to === at) return focusRow(code);
    const result = await writeWithMotion(animate, code, () =>
      saveEdit(code, { position: to }, card.hash, said ?? `Moved ${code} to position ${to + 1} in ${nameOf(group)}`),
    );
    if (result.conflict) await settleConflict(code);
    else if (result.error) say(result.error.message);
    else announce(`${code} moved to ${placeText(code, group)}`);
    await focusRow(code);
  };

  const reorder = (code, position, said, { animate = false } = {}) =>
    inOrder(code, () => place(code, position, said, animate));

  const toEdge = async (code, edge) => {
    if (!canReorder.value) return;
    const group = groupOf(code);
    const view = viewRowsFor(group);
    const { rows, offset } = partOf(code, group, view);
    const at = rows.findIndex((t) => t.code === code);
    if (rows.length < 2 || at === (edge === 'top' ? 0 : rows.length - 1)) return;
    await reorder(
      code,
      placeAmong(code, group, view, edge === 'top' ? offset : offset + rows.length - 1),
      `Moved ${code} to the ${edge === 'top' ? 'top' : 'bottom'} of ${nameOf(group)}`,
      { animate: true },
    );
  };

  // Moves the focused ticket one place in its part of its group, whatever the column of the row it passes. At the end of
  // its part it goes into the same part of the previous or next group that is shown. While the rows are sorted it goes
  // straight to that group and keeps its rank.
  const onMoveKey = async (e) => {
    const row = e.target.closest?.('[data-row]');
    if (!row || !canWrite.value || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !(e.key in ARROWS)) return;
    const code = row.dataset.row;
    const card = cardOf(code);
    const from = card && groupOf(code);
    if (!from || from.state === 'closed') return;
    e.preventDefault();
    const up = ARROWS[e.key];
    const shown = groupsInOrder().filter((g) => g.code === from.code || !isCollapsed(g));
    const target = shown[shown.findIndex((g) => g.code === from.code) + (up ? -1 : 1)];
    if (!canReorder.value) {
      if (!target) return announce(`${code} is the ${up ? 'first' : 'last'} ticket`);
      return moveToGroup(code, target, null, { animate: true });
    }
    const view = shownRowsFor(from);
    const { rows, offset } = partOf(code, from, view);
    const at = rows.findIndex((t) => t.code === code);
    const next = at + (up ? -1 : 1);
    if (rows[next]) return reorder(code, placeAmongShown(code, from, offset + next), undefined, { animate: true });
    if (!target) return announce(`${code} is the ${up ? 'first' : 'last'} ticket`);
    // Into the same part of the next group, filter or not: its bottom when moving up, its top when moving down.
    const into = viewRowsFor(target);
    const { rows: part, offset: start } = partOf(code, target, into);
    await moveToGroup(code, target, placeAmong(code, target, into, up ? start + part.length : start), {
      animate: true,
    });
  };

  return { onMoveKey, moveToGroup, reorder, toEdge, removeRow, settleConflict, placeText };
};
