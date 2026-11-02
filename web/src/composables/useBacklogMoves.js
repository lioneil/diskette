import { nextTick } from 'vue';
import { getTicket } from '@/api/tickets.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useDropPosition } from '@/composables/useDropPosition.js';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

const ARROWS = { ArrowUp: true, ArrowDown: false };
const DONE_TOAST = (code) => `Moved ${code} to the backlog. Done tickets are not listed there.`;
const points = (ticket) => ticket.points ?? 0;

// The move of each ticket still waiting on its answer, so a second move of the same ticket starts from the first one's
// result.
const queued = new Map();

/**
 * The moves of a ticket on the Planning page: to another group, which changes its sprint, and to another place among
 * the tickets of its column in a group. Each is written through the ticket writes, so the card changes at once and
 * goes back when the server refuses, and each is announced for a screen reader. A viewer without write access makes
 * no request.
 * @returns {{
 *   onMoveKey: (e: KeyboardEvent) => Promise<void>,
 *   moveToGroup: (code: string, group: object, place?: { after?: string, before?: string } | null) => Promise<void>,
 *   reorder: (code: string, neighbor: string, up: boolean, said?: string) => Promise<void>,
 *   toEdge: (code: string, edge: 'top' | 'bottom') => Promise<void>,
 * }} The handler of Alt with Up or Down on a row, which moves the ticket one place or into the neighboring group; move
 *   a ticket to a group, optionally next to a ticket of its column there; move it past a neighbor of its column in its
 *   own group, with the toast text it is given; and move it to the first or last place of its column in its group.
 */
export function useBacklogMoves() {
  const { tickets, columns, columnTitle } = useBoard();
  const { canWrite } = useMeta();
  const { saveEdit, move, preview } = useTicketWrites();
  const { announce } = useAnnounce();
  const { toast } = useToast();
  const { dropPosition } = useDropPosition();
  const { count } = useFormat();
  const { isCollapsed } = usePlanningCollapse();
  const { active, backlog, rowsFor, lane, groupOf, groupsInOrder, tallyAfter } = usePlanningGroups();

  const cardOf = (code) => tickets.value.find((t) => t.code === code);
  const isResolved = (column) => columns.value.find((c) => c.name === column)?.resolved === true;
  const nameOf = (group) => (group.code === backlog.code ? 'the backlog' : group.code);
  const inColumn = (group, column) => rowsFor(group).filter((t) => t.column === column);

  function say(text, kind = 'success') {
    announce(text);
    if (kind === 'warning') toast(text, 'warning');
  }

  // Focuses the element the selector names once the page has drawn it where it now is.
  async function focusAt(selector) {
    await nextTick();
    document.querySelector(selector)?.focus({ preventScroll: true });
  }

  const rowSelector = (code) => `[data-row="${CSS.escape(code)}"]`;
  const focusRow = (code) => focusAt(rowSelector(code));

  // Where focus goes when a ticket leaves the page: the row below it in its group, else the row above, else the
  // group's chevron.
  function selectorAfterLeaving(code, group) {
    const rows = rowsFor(group);
    const at = rows.findIndex((t) => t.code === code);
    const next = rows[at + 1] ?? rows[at - 1];
    return next ? rowSelector(next.code) : `[data-group="${CSS.escape(group.code)}"] [data-chevron]`;
  }

  // The words of the toast for a move between groups, from and to being the groups it leaves and enters.
  function toastFor(card, from, to) {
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
  }

  // Shows the ticket as the server has it after another writer changed it, and says the move did not happen.
  async function settleConflict(code) {
    try {
      const fresh = await getTicket(code);
      const card = cardOf(code);
      if (card) preview(code, Object.fromEntries(Object.keys(card).map((k) => [k, fresh[k]])));
    } catch {
      // The live update brings the ticket's new state.
    }
    say(`${code} changed elsewhere. Its row is up to date; move it again.`, 'warning');
  }

  // Puts a done ticket that was sent to the backlog back in the sprint it came from, with the hash the move gave it, so
  // a change made elsewhere since then is a conflict and not overwritten.
  async function moveBack(code, from, hash) {
    if (!canWrite.value || !cardOf(code)) return;
    const result = await saveEdit(code, { sprint: from.code }, hash, `Moved ${code} back to ${from.code}`);
    if (result.conflict) return settleConflict(code);
    if (result.error) return say(result.error.message);
    announce(`${code} moved back to ${from.code}`);
    await focusRow(code);
  }

  async function send(code, group, place) {
    const card = cardOf(code);
    if (!canWrite.value || !card) return;
    if (group.state === 'closed') return say(`${group.name} is closed and cannot take tickets`, 'warning');
    const from = groupOf(code);
    if (from.code === group.code) return;
    const doneToBacklog = group.code === backlog.code && isResolved(card.column);
    const said = doneToBacklog ? DONE_TOAST(code) : toastFor(card, from, group);
    const told = doneToBacklog
      ? `${code} moved to the backlog. Done tickets are not listed there. Undo is in the notification.`
      : `${code} moved to ${nameOf(group)}, which now has ${tallyAfter(group, code).replace(', ', ' and ')}`;
    const leaving = selectorAfterLeaving(code, from);
    let movedHash = null;
    const undo = doneToBacklog ? { label: 'Undo', run: () => moveBack(code, from, movedHash) } : undefined;
    const result = await saveEdit(
      code,
      { sprint: group.code === backlog.code ? '' : group.code },
      card.hash,
      said,
      undo,
    );
    if (result.conflict || result.error) {
      if (result.conflict) await settleConflict(code);
      else say(result.error.message);
      return focusRow(code);
    }
    movedHash = result.saved.hash;
    if (place) await move(code, card.column, dropPosition(lane(card.column), code, place), false, '');
    announce(told);
    await (doneToBacklog ? focusAt(leaving) : focusRow(code));
  }

  function moveToGroup(code, group, place = null) {
    const before = queued.get(code);
    const mine = before ? before.catch(() => {}).then(() => send(code, group, place)) : send(code, group, place);
    queued.set(code, mine);
    return mine.finally(() => {
      if (queued.get(code) === mine) queued.delete(code);
    });
  }

  async function reorder(code, neighbor, up, said) {
    const card = cardOf(code);
    if (!canWrite.value || !card) return;
    const group = groupOf(code);
    const others = inColumn(group, card.column).filter((t) => t.code !== code);
    const place = others.findIndex((t) => t.code === neighbor) + (up ? 1 : 2);
    const done = move(
      code,
      card.column,
      dropPosition(lane(card.column), code, up ? { before: neighbor } : { after: neighbor }),
      false,
      said,
    );
    if (await done) {
      announce(
        `${code} moved to position ${place} of ${others.length + 1} in ${columnTitle(card.column)} in ${nameOf(group)}`,
      );
    }
    await focusRow(code);
  }

  async function toEdge(code, edge) {
    const card = cardOf(code);
    if (!canWrite.value || !card) return;
    const shown = inColumn(groupOf(code), card.column).map((t) => t.code);
    const target = edge === 'top' ? shown[0] : shown.at(-1);
    if (shown.length < 2 || target === code) return;
    const group = groupOf(code);
    await reorder(
      code,
      target,
      edge === 'top',
      `Moved ${code} to the ${edge === 'top' ? 'top' : 'bottom'} of ${nameOf(group)}`,
    );
  }

  // Moves the focused ticket one place among its column's tickets. At the first or last row of its group it goes into
  // the previous or next group that is shown; elsewhere at the edge of its column it stays and the edge is announced.
  async function onMoveKey(e) {
    const row = e.target.closest?.('[data-row]');
    if (!row || !canWrite.value || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !(e.key in ARROWS)) return;
    const code = row.dataset.row;
    const card = cardOf(code);
    const from = card && groupOf(code);
    if (!from || from.state === 'closed') return;
    e.preventDefault();
    const up = ARROWS[e.key];
    const rows = rowsFor(from);
    const same = inColumn(from, card.column);
    const neighbor = same[same.findIndex((t) => t.code === code) + (up ? -1 : 1)];
    if (neighbor) return reorder(code, neighbor.code, up);
    const atEdge = (up ? rows[0] : rows.at(-1))?.code === code;
    const shown = groupsInOrder().filter((g) => g.code === from.code || !isCollapsed(g));
    const target = shown[shown.findIndex((g) => g.code === from.code) + (up ? -1 : 1)];
    if (!atEdge) {
      return announce(
        `${code} is ${up ? 'first' : 'last'} among ${columnTitle(card.column)} tickets in ${nameOf(from)}`,
      );
    }
    if (!target) return announce(`${code} is the ${up ? 'first' : 'last'} ticket`);
    const there = inColumn(target, card.column);
    const next = up ? there.at(-1) : there[0];
    await moveToGroup(code, target, next ? (up ? { after: next.code } : { before: next.code }) : null);
  }

  return { onMoveKey, moveToGroup, reorder, toEdge };
}
