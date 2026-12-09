import { computed, nextTick, ref } from 'vue';
import { getTicket } from '@/api/tickets.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningRowMoves } from '@/composables/usePlanningRowMoves.js';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

// The three fields another ticket's write changes without this ticket's writer having changed them.
const NEIGHBOR_FIELDS = new Set(['hash', 'rank', 'updated']);

// Joins the codes a toast names, as "A, B and C".
const LIST = new Intl.ListFormat('en');

// One batch runs at a time, and the bar and the row menu read the same one.
/** @type {import('vue').Ref<{ done: number, total: number } | null>} */
const progress = ref(null);
const isBusy = computed(() => progress.value !== null);

// Whether two field values are equal, comparing lists by their items.
const same = (a, b) => {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => v === b[i]);
  return a === b;
};

// Whether the ticket the server has differs from the card only in the fields a neighbor's write changes. fresh holds
// the card fields of the server's ticket, each key present, so a field the card lacks reads as undefined and a field the
// server sets since shows as a difference.
const isUnchanged = (card, fresh) =>
  Object.keys(fresh)
    .filter((k) => !NEIGHBOR_FIELDS.has(k))
    .every((k) => same(card[k], fresh[k]));

// The points of rows added together, a row without points adding none.
const points = (rows) => rows.reduce((sum, t) => sum + (t.points ?? 0), 0);

/**
 * Moves the selected tickets of the Planning page together: to a sprint or the backlog, or to the top or bottom of their
 * own groups. Each ticket is one edit, sent in page order after the one before it was answered, with the live reloads
 * held and `progress` telling how far it is. A ticket the server refuses stays selected and the rest still move. One
 * toast and one announcement give the result. Done tickets sent to the backlog can be undone from the toast. A
 * viewer without write access, a batch already running or an empty selection makes no request.
 *
 * @returns {{
 *   moveTo: (group: { code: string, name?: string, state: string }) => Promise<void>,
 *   toEdge: (edge: 'top' | 'bottom') => Promise<void>,
 *   progress: import('vue').Ref<{ done: number, total: number } | null>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 * }} The function that moves the selection into a group, the function that moves each selected ticket to the top or
 *   bottom of its part of its group, how many tickets of the batch have been started (null when none runs), and whether
 *   a batch is running.
 */
export const usePlanningBatchMoves = () => {
  const { tickets, columns } = useBoard();
  const { canWrite } = useMeta();
  const { saveEdit, toCard } = useTicketWrites();
  const { settleConflict } = usePlanningRowMoves();
  const { selected } = usePlanningSelection();
  const { shownCodes } = usePlanningRows();
  const { viewRowsFor, partOf, placeAmong } = usePlanningFilter();
  const { canReorder, sort } = usePlanningView();
  const { backlog, rowsFor, groupOf } = usePlanningGroups();
  const { hold, release } = useLiveUpdates();
  const { toast } = useToast();
  const { announce } = useAnnounce();
  const { count } = useFormat();

  // The card of the ticket code, or undefined when the board no longer has it.
  const cardOf = (code) => tickets.value.find((t) => t.code === code);
  // Whether the column named column is one the project marks resolved.
  const isResolved = (column) => columns.value.find((c) => c.name === column)?.resolved === true;
  // How a toast names a group: the backlog by its name, a sprint by its code.
  const nameOf = (group) => (group.code === backlog.code ? 'the backlog' : group.code);
  // Whether the page still shows the row of code, which a filter or a collapse can take away while a batch runs.
  const isShown = (code) => shownCodes('main').includes(code);

  // Writes fields for code with the hash the card holds, and records the result in outcome. A 409 is retried once
  // with the fresh hash when the ticket differs from the card only where an earlier write of this batch changed it.
  // Resolves the saved ticket, or null when the server refused.
  const write = async (code, fields, outcome) => {
    let result = await saveEdit(code, fields, cardOf(code).hash, '');
    if (result.conflict) {
      const fresh = await getTicket(code).catch(() => null);
      const card = cardOf(code);
      if (fresh && card && isUnchanged(card, toCard(fresh))) result = await saveEdit(code, fields, fresh.hash, '');
      if (result.conflict) {
        await settleConflict(code, { warn: false });
        outcome.refused.push({ code, conflict: true });
        return null;
      }
    }
    if (result.error) {
      outcome.refused.push({ code, message: result.error.message });
      return null;
    }
    outcome.moved.push(code);
    return result.saved;
  };

  // Puts the done tickets back in the sprints they came from with the hashes their moves gave them.
  const undo = async (home) => {
    if (isBusy.value) return;
    hold();
    let restored = 0;
    try {
      for (const { code, from, hash } of home) {
        if (!canWrite.value || !cardOf(code)) continue;
        const result = await saveEdit(code, { sprint: from.code }, hash, '');
        if (result.conflict) await settleConflict(code);
        else if (result.error) toast(result.error.message, 'warning');
        else restored += 1;
      }
    } finally {
      release();
    }
    if (restored === 0) return;
    toast('Move undone');
    announce('Move undone');
  };

  // The reasons a batch gives for the tickets the server refused.
  const reasons = ({ refused }) => {
    const conflicts = refused.filter((r) => r.conflict).map((r) => r.code);
    const message = refused.find((r) => r.message)?.message;
    return [conflicts.length ? `${LIST.format(conflicts)} changed elsewhere.` : '', message ?? '']
      .filter(Boolean)
      .join(' ');
  };

  // The toast and announcement text of a batch, from what was written, skipped and refused.
  const summary = (outcome, { group, edge, groups }) => {
    const { moved, stayed, refused, home } = outcome;
    const isSeveral = stayed.length > 1;
    // "its group" names one ticket's group, "their group" several tickets in one group, "their groups" several groups.
    const groupOfTickets = (tickets) => {
      if (groups > 1) return 'their groups';
      return tickets > 1 ? 'their group' : 'its group';
    };
    if (moved.length === 0 && refused.length === 0) {
      if (edge) {
        const where = `at the ${edge} of ${groupOfTickets(stayed.length)}`;
        return stayed.length === 1 ? `${stayed[0]} is already ${where}` : `Those tickets are already ${where}`;
      }
      return isSeveral
        ? `Those tickets are already in ${nameOf(group)}`
        : `${stayed[0]} is already in ${nameOf(group)}`;
    }
    const done = moved.length + (edge ? stayed.length : 0);
    if (refused.length > 0) {
      const lead =
        moved.length === 0 ? 'Could not move the tickets.' : `Moved ${done} of ${done + refused.length} tickets.`;
      return `${lead} ${reasons(outcome)}`.trim();
    }
    if (edge) return `Moved ${count(done, 'ticket')} to the ${edge} of ${groupOfTickets(done)}`;
    const total = group.code === backlog.code ? '' : `, now ${count(points(rowsFor(group)), 'point')}`;
    const left =
      home.length > 0
        ? `. ${count(home.length, 'done ticket')} ${home.length === 1 ? 'is' : 'are'} not listed there.`
        : '';
    return `Moved ${count(moved.length, 'ticket')} to ${nameOf(group)}${total}${left}`;
  };

  // Puts focus back on the element that had it, or on the first row of the batch that is drawn once it has settled, or on
  // the chevron of the group the first ticket is in. A bar button that had focus is left out when the selection is empty,
  // since the bar is about to leave and takes the focus with it.
  const restoreFocus = async (before, codes) => {
    await nextTick();
    const isLeaving = selected.value.length === 0 && before?.closest('[role="toolbar"]') != null;
    if (before?.isConnected && !isLeaving) return before.focus({ preventScroll: true });
    for (const code of codes) {
      const row = /** @type {HTMLElement | null} */ (document.querySelector(`[data-row="${CSS.escape(code)}"]`));
      if (row) return row.focus({ preventScroll: true });
    }
    const group = groupOf(codes[0]).code;
    /** @type {HTMLElement | null} */ (
      document.querySelector(`[data-group="${CSS.escape(group)}"] [data-chevron]`)
    )?.focus({ preventScroll: true });
  };

  // The frame of a batch: takes the selection in page order, holds the live reloads while work writes, then reports.
  const run = async (work, context) => {
    if (!canWrite.value || isBusy.value || selected.value.length === 0) return;
    const codes = selected.value.slice();
    const before = /** @type {HTMLElement | null} */ (document.activeElement);
    const outcome = { moved: [], stayed: [], refused: [], home: [] };
    progress.value = { done: 0, total: codes.length };
    hold();
    try {
      await work(codes, outcome);
    } finally {
      progress.value = null;
      release();
    }
    if (outcome.moved.length + outcome.stayed.length + outcome.refused.length > 0) {
      const text = summary(outcome, { ...context, groups: new Set(codes.map((c) => groupOf(c).code)).size });
      const action = outcome.home.length > 0 ? { label: 'Undo', run: () => undo(outcome.home) } : undefined;
      toast(text, outcome.refused.length > 0 ? 'warning' : 'success', { action });
      announce(text);
    }
    await restoreFocus(before, codes);
  };

  const moveTo = (group) => {
    if (group.state === 'closed') return Promise.resolve();
    return run(
      async (codes, outcome) => {
        const isToBacklog = group.code === backlog.code;
        // The tickets already in the target stay without a pause, so only the rest are counted.
        const isStaying = (code) => cardOf(code) && isShown(code) && groupOf(code).code === group.code;
        outcome.stayed.push(...codes.filter(isStaying));
        const rest = codes.filter((code) => !isStaying(code));
        for (const [i, code] of rest.entries()) {
          progress.value = { done: i + 1, total: rest.length };
          const card = cardOf(code);
          if (!card || !isShown(code)) continue;
          const from = groupOf(code);
          const isDone = isToBacklog && isResolved(card.column);
          const fields = { sprint: isToBacklog ? '' : group.code };
          if (!isDone && rowsFor(group).length > 0) fields.position = rowsFor(group).length;
          const saved = await write(code, fields, outcome);
          if (saved && isDone) outcome.home.push({ code, from, hash: saved.hash });
        }
      },
      { group },
    );
  };

  const toEdge = (edge) => {
    if (!canReorder.value) return Promise.resolve();
    return run(
      async (codes, outcome) => {
        // The selected tickets of each part of each group, in page order of the first one seen.
        const buckets = new Map();
        for (const code of codes) {
          const card = cardOf(code);
          if (!card) continue;
          const key = `${groupOf(code).code}:${sort.doneLast && isResolved(card.column)}`;
          if (!buckets.has(key)) buckets.set(key, []);
          buckets.get(key).push(code);
        }
        let started = 0;
        for (const bucket of buckets.values()) {
          for (const [i, code] of bucket.entries()) {
            progress.value = { done: (started += 1), total: codes.length };
            if (!isShown(code)) continue;
            // The views are read again for each ticket, since the one before it has moved.
            const group = groupOf(code);
            const view = viewRowsFor(group);
            const { rows, offset } = partOf(code, group, view);
            const at = rows.findIndex((t) => t.code === code);
            const to = edge === 'top' ? i : rows.length - 1;
            // A ticket at the bottom run stays only when the tickets after it are already below it, since each
            // one that moves goes to the very end.
            const tail = bucket.slice(i);
            const isInPlace =
              edge === 'top'
                ? at === i
                : tail.every((c, k) => rows.findIndex((t) => t.code === c) === rows.length - tail.length + k);
            const position = isInPlace ? null : placeAmong(code, group, view, offset + to);
            if (position === null) {
              outcome.stayed.push(code);
              continue;
            }
            await write(code, { position }, outcome);
          }
        }
      },
      { edge },
    );
  };

  return { moveTo, toEdge, progress, isBusy };
};
