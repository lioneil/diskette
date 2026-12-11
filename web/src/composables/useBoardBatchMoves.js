import { nextTick } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBatch } from '@/composables/useBatch.js';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardFocus } from '@/composables/useBoardFocus.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useFormat } from '@/composables/useFormat.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

/**
 * Moves the selected cards of the board to a lane together. Each card is one move, sent in board order after the one
 * before it was answered, with the live reloads held and `progress` telling how far it is. A card already in the lane
 * is left out and sends no request. A card the server refuses is drawn where it was and stays selected, and the rest
 * still move. One toast and one announcement give the result. Focus stays on the card that had it, following the card
 * to its new lane or to the fold button of that lane when it is collapsed. A viewer without write access, a batch
 * already running or an empty selection makes no request.
 *
 * @returns {{
 *   moveTo: (column: string) => Promise<void>,
 *   progress: import('vue').Ref<{ done: number, total: number, verb: string } | null>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 * }} The function that moves the selected cards into a lane, how many cards of the batch have been started (null when
 *   none runs), and whether a batch is running.
 */
export const useBoardBatchMoves = () => {
  const { tickets, columnTitle } = useBoard();
  const { canWrite } = useMeta();
  const { move } = useTicketWrites();
  const { selected, isSelected } = useBoardSelection();
  const { collapsed } = useBoardView();
  const { focusCard, focusToggle } = useBoardFocus();
  const { hold, release } = useLiveUpdates();
  const { progress, isBusy, advance, reasons } = useBatch();
  const { toast } = useToast();
  const { announce } = useAnnounce();
  const { count } = useFormat();

  // The card of the ticket code, or undefined when the board no longer has it.
  const cardOf = (code) => tickets.value.find((t) => t.code === code);

  // The toast and announcement text of a batch, from what was moved, left in place and refused.
  const summary = ({ moved, stayed, refused }, title) => {
    if (moved.length === 0 && refused.length === 0) {
      return stayed.length === 1 ? `${stayed[0]} is already in ${title}` : `Those tickets are already in ${title}`;
    }
    if (refused.length === 0) return `Moved ${count(moved.length, 'ticket')} to ${title}`;
    const opening =
      moved.length === 0
        ? 'Could not move the tickets.'
        : `Moved ${moved.length} of ${moved.length + refused.length} tickets.`;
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

  // The frame of a batch: takes the selection in board order, holds the live reloads while work writes, then reports.
  const run = async (work, column) => {
    if (!canWrite.value || isBusy.value || selected.value.length === 0) return;
    const codes = selected.value.slice();
    const before = /** @type {HTMLElement | null} */ (document.activeElement);
    const focusedCode = before?.closest?.('[data-card]')?.getAttribute('data-card') ?? null;
    const outcome = { moved: [], stayed: [], refused: [] };
    progress.value = { done: 0, total: codes.length, verb: 'Moving' };
    hold();
    try {
      await work(codes, outcome);
    } finally {
      progress.value = null;
      release();
    }
    if (outcome.moved.length + outcome.stayed.length + outcome.refused.length > 0) {
      const text = summary(outcome, columnTitle(column));
      toast(text, outcome.refused.length > 0 ? 'warning' : 'success');
      announce(text);
    }
    await restoreFocus(before, focusedCode, column);
  };

  const moveTo = (column) =>
    run(async (codes, outcome) => {
      const isStaying = (code) => cardOf(code)?.column === column;
      outcome.stayed.push(...codes.filter(isStaying));
      const rest = codes.filter((code) => !isStaying(code));
      for (const [i, code] of rest.entries()) {
        advance(i + 1, rest.length);
        // A card a filter or a collapse hid while the batch ran has left the selection and is not moved.
        if (!cardOf(code) || !isSelected(code)) continue;
        const result = await move(code, column, null, false, '', { isSilent: true });
        if (!result) continue;
        if ('error' in result) {
          outcome.refused.push(
            result.error.status === 409 ? { code, conflict: true } : { code, message: result.error.message },
          );
        } else {
          outcome.moved.push(code);
        }
      }
    }, column);

  return { moveTo, progress, isBusy };
};
