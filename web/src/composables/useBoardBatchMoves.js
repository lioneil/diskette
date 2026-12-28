import { nextTick } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardBatch } from '@/composables/useBoardBatch.js';
import { useBoardFocus } from '@/composables/useBoardFocus.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useDropPosition } from '@/composables/useDropPosition.js';
import { useFormat } from '@/composables/useFormat.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

/**
 * Moves the selected cards of the board to a lane together. Each card is one move, sent in board order after the one
 * before it was answered, with the live reloads held and `progress` telling how far it is. Cards can go to the lane or
 * to a place in it, where they end up together. A card already where it is asked to go sends no request, and a drop
 * that would not change the order the lane shows sends none at all and says nothing. A card the server refuses is drawn
 * where it was and stays selected, and the rest still move. One toast and one announcement give the result. Focus stays
 * on the card that had it, following the card to its new lane or to the fold button of that lane when it is collapsed.
 * A viewer without write access, a batch already running or an empty selection makes no request.
 *
 * @returns {{
 *   moveTo: (column: string, lead?: string) => Promise<void>,
 *   moveToPlace: (
 *     column: string,
 *     neighbors: { after: string | null, before: string | null },
 *     lead: string,
 *   ) => Promise<void>,
 *   progress: import('vue').Ref<{ done: number, total: number, verb: string } | null>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 * }} The function that moves the selected cards into a lane, with an optional card that takes the focus after, the
 *   function that places them together in a lane between the shown cards around the place that are not selected (null
 *   where there is none), how many cards of the batch have been started (null when none runs), and whether a batch is
 *   running.
 */
export const useBoardBatchMoves = () => {
  const { columnTitle, ordered } = useBoard();
  const { move } = useTicketWrites();
  const { selected, isSelected } = useBoardSelection();
  const { collapsed, viewColumns } = useBoardView();
  const { dropPosition } = useDropPosition();
  const { focusCard, focusToggle } = useBoardFocus();
  const { progress, isBusy, advance, reasons, cardOf, run } = useBoardBatch();
  const { toast } = useToast();
  const { announce } = useAnnounce();
  const { count } = useFormat();

  // The toast and announcement text of a batch, from what was moved, left in place and refused. Cards placed at a drop
  // place count with the moved ones when they were already there.
  const summary = ({ moved, stayed, refused }, title, isPlaced) => {
    if (moved.length === 0 && refused.length === 0) {
      return stayed.length === 1 ? `${stayed[0]} is already in ${title}` : `Those tickets are already in ${title}`;
    }
    const done = moved.length + (isPlaced ? stayed.length : 0);
    if (refused.length === 0) return `Moved ${count(done, 'ticket')} to ${title}`;
    const opening =
      moved.length === 0 ? 'Could not move the tickets.' : `Moved ${done} of ${done + refused.length} tickets.`;
    return `${opening} ${reasons({ refused })}`.trim();
  };

  // Puts focus where the writer was: on the card that had it, wherever the move left it, else on the fold button of the
  // lane when the bar that had it is leaving, else back on the element that had it.
  const restoreFocus = async (before, focusedCode, column) => {
    await nextTick();
    const card = focusedCode ? cardOf(focusedCode) : undefined;
    if (card) return collapsed.has(card.column) ? focusToggle(card.column) : focusCard(focusedCode);
    if (selected.value.length === 0 && before?.closest?.('[role="toolbar"]')) return focusToggle(column);
    if (before?.isConnected) before.focus({ preventScroll: true });
  };

  // Moves one card and notes in the outcome whether the server took it, which it also returns.
  const write = async (code, column, position, outcome) => {
    const result = await move(code, column, position, false, '', { isSilent: true });
    if (!result) return false;
    if ('error' in result) {
      outcome.refused.push(
        result.error.status === 409 ? { code, conflict: true } : { code, message: result.error.message },
      );
      return false;
    }
    outcome.moved.push(code);
    return true;
  };

  // Runs a move over the selection in the shared frame, then says the result and puts focus back.
  const batch = (column, lead, work, isPlaced = false) => {
    // The card that takes the focus after: the one given, else the one that has it, read before the batch runs, so
    // focus can follow it to its new lane.
    const focusedCode = lead ?? document.activeElement?.closest?.('[data-card]')?.getAttribute('data-card') ?? null;
    return run(work, {
      verb: 'Moving',
      report: (_codes, outcome) => {
        if (outcome.moved.length + outcome.stayed.length + outcome.refused.length === 0) return;
        const text = summary(outcome, columnTitle(column), isPlaced);
        toast(text, outcome.refused.length > 0 ? 'warning' : 'success');
        announce(text);
      },
      restore: (before) => restoreFocus(before, focusedCode, column),
    });
  };

  const moveTo = (column, lead = undefined) =>
    batch(column, lead, async (codes, outcome) => {
      const isStaying = (code) => cardOf(code)?.column === column;
      outcome.stayed.push(...codes.filter(isStaying));
      const rest = codes.filter((code) => !isStaying(code));
      for (const [i, code] of rest.entries()) {
        advance(i + 1, rest.length);
        // A card a filter or a collapse hid while the batch ran has left the selection and is not moved.
        if (!cardOf(code) || !isSelected(code)) continue;
        await write(code, column, null, outcome);
      }
    });

  // Places the selected cards together between the shown cards around the drop place, in board order.
  const moveToPlace = (column, neighbors, lead) => {
    // A drop that asks for the order the lane already shows sends nothing, since placing each card after the one
    // before it could write cards that end where they began.
    const shown = (viewColumns.value.find((c) => c.name === column)?.tickets ?? []).map((t) => t.code);
    const rest = shown.filter((code) => !isSelected(code));
    const at = dropPosition(rest, '', neighbors);
    const wanted = [...rest.slice(0, at), ...selected.value, ...rest.slice(at)];
    if (selected.value.every((code) => shown.includes(code)) && wanted.every((code, i) => code === shown[i])) {
      return Promise.resolve();
    }
    const place = async (codes, outcome) => {
      // The card placed last, which the next one follows.
      let last = null;
      for (const [i, code] of codes.entries()) {
        advance(i + 1, codes.length);
        if (!cardOf(code) || !isSelected(code)) continue;
        // The lane is read again for each card, since the move before it changed it. It holds the hidden cards too.
        const lane = ordered.value.filter((t) => t.column === column).map((t) => t.code);
        const position = dropPosition(lane, code, last ? { after: last } : neighbors);
        if (cardOf(code).column === column && lane.indexOf(code) === position) outcome.stayed.push(code);
        else if (!(await write(code, column, position, outcome))) continue;
        last = code;
      }
    };
    return batch(column, lead, place, true);
  };

  return { moveTo, moveToPlace, progress, isBusy };
};
