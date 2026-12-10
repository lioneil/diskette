import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningBatch } from '@/composables/usePlanningBatch.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningRowMoves } from '@/composables/usePlanningRowMoves.js';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningView } from '@/composables/usePlanningView.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

// The points of rows added together, a row without points adding none.
const points = (rows) => rows.reduce((sum, t) => sum + (t.points ?? 0), 0);

/**
 * Moves the selected tickets of the Planning page together: to a sprint or the backlog, or to the top or bottom of their
 * own groups. Each ticket is one edit, sent in page order after the one before it was answered, with the live reloads
 * held and `progress` telling how far it is. A ticket the server refuses stays selected and the rest still move. One
 * toast and one announcement give the result. A selection dropped at a place in a group goes there together, in page
 * order, and a drop that changes nothing says nothing. Done tickets sent to the backlog can be undone from the toast. A
 * viewer without write access, a batch already running or an empty selection makes no request.
 *
 * @returns {{
 *   moveTo: (group: { code: string, name?: string, state: string }, focus?: string) => Promise<void>,
 *   toEdge: (edge: 'top' | 'bottom') => Promise<void>,
 *   moveToPlace: (group: { code: string, name?: string, state: string }, index: number, lead: string) => Promise<void>,
 *   progress: import('vue').Ref<{ done: number, total: number, verb: string } | null>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 * }} The function that moves the selection into a group, with an optional row that takes focus after, the function
 *   that moves each selected ticket to the top or bottom of its part of its group, the function that places the
 *   selection at a 0-based index among the rows shown in a group, with the row that was dragged taking focus after, how
 *   many tickets of the batch have been started (null when none runs), and whether a batch is running.
 */
export const usePlanningBatchMoves = () => {
  const { tickets, columns } = useBoard();
  const { canWrite } = useMeta();
  const { saveEdit } = useTicketWrites();
  const { settleConflict, placeText } = usePlanningRowMoves();
  const { selected, isSelected } = usePlanningSelection();
  const { shownCodes } = usePlanningRows();
  const { viewRowsFor, shownRowsFor, partOf, placeAmong } = usePlanningFilter();
  const { canReorder, sort } = usePlanningView();
  const { backlog, rowsFor, groupOf } = usePlanningGroups();
  const { hold, release } = useLiveUpdates();
  const frame = usePlanningBatch();
  const { progress, isBusy, advance, write, reasons, restoreFocus } = frame;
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

  // The sentence that tells how many done tickets sent to the backlog are not listed there, with its leading ". ".
  const leftOut = (home) =>
    home.length > 0
      ? `. ${count(home.length, 'done ticket')} ${home.length === 1 ? 'is' : 'are'} not listed there.`
      : '';

  // The toast and announcement text of a batch, from what was written, skipped and refused.
  const summary = (outcome, { group, edge, lead, groups }) => {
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
    const done = moved.length + (edge || lead ? stayed.length : 0);
    if (refused.length > 0) {
      const opening =
        moved.length === 0 ? 'Could not move the tickets.' : `Moved ${done} of ${done + refused.length} tickets.`;
      return `${opening} ${reasons(outcome)}`.trim();
    }
    if (edge) return `Moved ${count(done, 'ticket')} to the ${edge} of ${groupOfTickets(done)}`;
    const total = group.code === backlog.code ? '' : `, now ${count(points(rowsFor(group)), 'point')}`;
    return `Moved ${count(done, 'ticket')} to ${nameOf(group)}${total}${leftOut(home)}`;
  };

  // Whether the ticket goes in the done part of its group, which Done last sets apart.
  const partIsDone = (code) => sort.doneLast && isResolved(cardOf(code)?.column);

  // Reports a selection dropped at a place: a refusal gives the usual summary, else the toast says where they went.
  const reportDrop = (codes, outcome, context) => {
    const { group, isWithin, isDropInDone } = context;
    const { moved, stayed, refused, home } = outcome;
    const placed = moved.length + stayed.length;
    const listed = new Set(rowsFor(group).map((t) => t.code));
    const inGroup = codes.filter((code) => listed.has(code));
    // The first ticket placed at the drop line is the first one of the part the line is in.
    const atLine = inGroup.find((code) => partIsDone(code) === isDropInDone) ?? inGroup[0];
    let text = summary(outcome, { ...context, groups: 0 });
    let said = text;
    if (refused.length === 0) {
      if (isWithin) {
        const at = rowsFor(group).findIndex((t) => t.code === inGroup[0]);
        text = `Moved ${count(placed, 'ticket')} to position ${at + 1} in ${nameOf(group)}`;
      }
      said = inGroup.length
        ? `${count(placed - home.length, 'ticket')} moved to ${placeText(atLine, group)}${leftOut(home)}`
        : text;
    }
    const action = home.length > 0 ? { label: 'Undo', run: () => undo(home) } : undefined;
    toast(text, refused.length > 0 ? 'warning' : 'success', { action });
    announce(said);
  };

  // Runs a move over the selection in the shared frame, then says the result and puts focus back.
  const run = (work, context) =>
    frame.run(work, {
      verb: 'Moving',
      report: (codes, outcome) => {
        const groups = new Set(codes.map((c) => groupOf(c).code)).size;
        if (context.lead) {
          if (outcome.moved.length + outcome.refused.length > 0) reportDrop(codes, outcome, context);
        } else if (outcome.moved.length + outcome.stayed.length + outcome.refused.length > 0) {
          const text = summary(outcome, { ...context, groups });
          const action = outcome.home.length > 0 ? { label: 'Undo', run: () => undo(outcome.home) } : undefined;
          toast(text, outcome.refused.length > 0 ? 'warning' : 'success', { action });
          announce(text);
        }
      },
      restore: (before, codes) => restoreFocus(before, codes, context.lead ?? context.focus),
    });

  const moveTo = (group, focus) => {
    if (group.state === 'closed') return Promise.resolve();
    return run(
      async (codes, outcome) => {
        const isToBacklog = group.code === backlog.code;
        // The tickets already in the target stay without a pause, so only the rest are counted.
        const isStaying = (code) => cardOf(code) && isShown(code) && groupOf(code).code === group.code;
        outcome.stayed.push(...codes.filter(isStaying));
        const rest = codes.filter((code) => !isStaying(code));
        for (const [i, code] of rest.entries()) {
          advance(i + 1, rest.length);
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
      { group, focus },
    );
  };

  // Places the selection at index among the rows shown in group, each ticket after the one before it.
  const moveToPlace = (group, index, lead) => {
    if (group.state === 'closed' || !canReorder.value) return Promise.resolve();
    // Whether every selected ticket is already in the group, read before the writes. A drop that asks for the order the
    // group already shows sends nothing, since placing each ticket after the one before it would write tickets that
    // end where they began.
    const isWithin = selected.value.every((code) => groupOf(code).code === group.code);
    if (isWithin) {
      const shown = shownRowsFor(group).map((t) => t.code);
      const rest = shown.filter((code) => !isSelected(code));
      const wanted = [...rest.slice(0, index), ...selected.value, ...rest.slice(index)];
      if (wanted.every((code, i) => code === shown[i])) return Promise.resolve();
    }
    // Whether the drop line is below every open row left in the group, so the line is in the done part under Done last.
    const isDropInDone =
      sort.doneLast &&
      index > shownRowsFor(group).filter((t) => !selected.value.includes(t.code) && !isResolved(t.column)).length;
    return run(
      async (codes, outcome) => {
        const isToBacklog = group.code === backlog.code;
        const chosen = new Set(codes);
        // The rows the drop line was counted among: the group's shown rows without the selection.
        const others = shownRowsFor(group).filter((t) => !chosen.has(t.code));
        // The ticket placed last in each part of the group (open, or done under Done last), which the next one follows.
        const last = new Map();
        for (const [i, code] of codes.entries()) {
          advance(i + 1, codes.length);
          const card = cardOf(code);
          if (!card || !isShown(code)) continue;
          const isDone = isResolved(card.column);
          if (isToBacklog && isDone) {
            const from = groupOf(code);
            const saved = await write(code, { sprint: '' }, outcome);
            if (saved) outcome.home.push({ code, from, hash: saved.hash });
            continue;
          }
          const isDonePart = sort.doneLast && isDone;
          // The group's rows are read again for each ticket, since the write before it previewed its move.
          const whole = rowsFor(group).filter((t) => t.code !== code);
          const after = whole.findIndex((t) => t.code === last.get(isDonePart));
          const position = after >= 0 ? after + 1 : placeAmong(code, group, others, index);
          const isInGroup = groupOf(code).code === group.code;
          if (isInGroup && (position === null || rowsFor(group).findIndex((t) => t.code === code) === position)) {
            outcome.stayed.push(code);
            last.set(isDonePart, code);
            continue;
          }
          const fields = isInGroup ? { position } : { sprint: isToBacklog ? '' : group.code };
          if (!isInGroup && position !== null) fields.position = position;
          if (await write(code, fields, outcome)) last.set(isDonePart, code);
        }
      },
      { group, lead, isWithin, isDropInDone },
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
            advance((started += 1), codes.length);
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

  return { moveTo, moveToPlace, toEdge, progress, isBusy };
};
