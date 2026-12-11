import { nextTick } from 'vue';
import { useBatch } from '@/composables/useBatch.js';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardFocus } from '@/composables/useBoardFocus.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';

/**
 * The frame every batch of the board runs in: one busy state, the live reloads held while the writes go out, the
 * reasons of the refused tickets and the focus after.
 * The state is shared with the Planning page, so a move and an edit never run together.
 *
 * @returns {{
 *   progress: import('vue').Ref<{ done: number, total: number, verb: string } | null>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 *   advance: (done: number, total: number) => void,
 *   reasons: (outcome: { refused: { code: string, conflict?: boolean, message?: string }[] }) => string,
 *   cardOf: (code: string) => object | undefined,
 *   run: (
 *     work: (codes: string[], outcome: { moved: string[], stayed: string[], refused: object[] }) => Promise<void>,
 *     options: {
 *       verb: 'Moving' | 'Updating' | 'Archiving' | 'Deleting',
 *       report: (codes: string[], outcome: object) => void,
 *       restore?: (before: HTMLElement | null, codes: string[]) => Promise<void>,
 *     },
 *   ) => Promise<void>,
 * }} How far the running batch is, with its verb (null when none runs), whether a batch is running, the function that
 *   moves the count of the running batch on, the sentence that gives the reasons for the refused tickets, the lookup of
 *   a ticket's card (undefined when the board no longer has it), and the function that runs a batch over the selection
 *   in board order and reports it. After the report, restore puts focus back; without it focus returns to the element
 *   that had it when that is still drawn, else goes to the first card of the batch that is drawn, else to the fold
 *   button of its lane.
 */
export const useBoardBatch = () => {
  const { tickets } = useBoard();
  const { canWrite } = useMeta();
  const { selected } = useBoardSelection();
  const { hold, release } = useLiveUpdates();
  const { cardSelector, focusCard, focusToggle } = useBoardFocus();
  const { progress, isBusy, advance, reasons } = useBatch();

  // The card of the ticket code, or undefined when the board no longer has it.
  const cardOf = (code) => tickets.value.find((t) => t.code === code);

  // Puts focus back on the element that had it, else on the first card of the batch that is drawn once the board has
  // settled, else on the fold button of the first card's lane. A bar button that had focus is left out when the
  // selection is empty, since the bar is about to leave and takes the focus with it.
  const restoreFocus = async (before, codes) => {
    await nextTick();
    const isLeaving = selected.value.length === 0 && before?.closest('[role="toolbar"]') != null;
    if (before?.isConnected && !isLeaving) return before.focus({ preventScroll: true });
    const drawn = codes.find((code) => document.querySelector(cardSelector(code)));
    if (drawn) return focusCard(drawn);
    const column = cardOf(codes[0])?.column;
    if (column) return focusToggle(column);
  };

  // The frame of a batch: takes the selection in board order, holds the live reloads while work writes, then reports.
  const run = async (work, { verb, report, restore }) => {
    if (!canWrite.value || isBusy.value || selected.value.length === 0) return;
    const codes = selected.value.slice();
    const before = /** @type {HTMLElement | null} */ (document.activeElement);
    const outcome = { moved: [], stayed: [], refused: [] };
    progress.value = { done: 0, total: codes.length, verb };
    hold();
    try {
      await work(codes, outcome);
    } finally {
      progress.value = null;
      release();
    }
    report(codes, outcome);
    await (restore ? restore(before, codes) : restoreFocus(before, codes));
  };

  return { progress, isBusy, advance, reasons, cardOf, run };
};
