import { nextTick } from 'vue';
import { useBatch } from '@/composables/useBatch.js';
import { useBatchWrite } from '@/composables/useBatchWrite.js';
import { useBoard } from '@/composables/useBoard.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningRowMoves } from '@/composables/usePlanningRowMoves.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';

// The selector of the row drawn for a ticket code, and of the chevron of a group.
const rowSelector = (code) => `[data-row="${CSS.escape(code)}"]`;
const chevronSelector = (group) => `[data-group="${CSS.escape(group.code)}"] [data-chevron]`;

/**
 * The frame every batch of the Planning page runs in: one busy state, the live reloads held while the writes go out,
 * the write of one ticket with its retry on a neighbor's change, the reasons of the refused tickets and the focus
 * after.
 * The state is shared, so a move and an edit never run together.
 *
 * @returns {{
 *   progress: import('vue').Ref<{ done: number, total: number, verb: string } | null>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 *   run: (
 *     work: (codes: string[], outcome: object) => Promise<void>,
 *     options: {
 *       verb: 'Moving' | 'Updating' | 'Archiving' | 'Deleting',
 *       report: (codes: string[], outcome: object) => void,
 *       restore?: (before: HTMLElement | null, codes: string[]) => Promise<void>,
 *     },
 *   ) => Promise<void>,
 *   advance: (done: number, total: number) => void,
 *   write: (code: string, fields: object, outcome: object) => Promise<object | null>,
 *   reasons: (outcome: { refused: { code: string, conflict?: boolean, message?: string }[] }) => string,
 *   restoreFocus: (before: HTMLElement | null, codes: string[], lead?: string) => Promise<void>,
 *   cardOf: (code: string) => object | undefined,
 *   rowSelector: (code: string) => string,
 *   chevronSelector: (group: { code: string }) => string,
 * }} How far the running batch is, with its verb (null when none runs), whether a batch is running, the function that
 *   runs a batch over the selection and reports it, the function that moves the count of the running batch on, the
 *   function that writes fields for one ticket and records the result, the sentence that gives the reasons for the
 *   refused tickets, the function that puts focus back after a batch, the lookup of a ticket's card (undefined when the
 *   board no longer has it), and the selectors of the row drawn for a ticket code and of a group's chevron.
 */
export const usePlanningBatch = () => {
  const { tickets } = useBoard();
  const { canWrite } = useMeta();
  const { settleConflict } = usePlanningRowMoves();
  const { selected } = usePlanningSelection();
  const { groupOf } = usePlanningGroups();
  const { hold, release } = useLiveUpdates();
  const batchWrite = useBatchWrite();
  const { progress, isBusy, advance, reasons } = useBatch();

  // The card of the ticket code, or undefined when the board no longer has it.
  const cardOf = (code) => tickets.value.find((t) => t.code === code);

  // The frame of a batch: takes the selection in page order, holds the live reloads while work writes, then reports.
  const run = async (work, { verb, report, restore }) => {
    if (!canWrite.value || isBusy.value || selected.value.length === 0) return;
    const codes = selected.value.slice();
    const before = /** @type {HTMLElement | null} */ (document.activeElement);
    const outcome = { moved: [], stayed: [], refused: [], home: [] };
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

  // Writes fields for code with the hash the card holds, and records the result in outcome, with the one retry of
  // useBatchWrite. Resolves the saved ticket, or null when the server refused.
  const write = (code, fields, outcome) =>
    batchWrite.write(code, fields, outcome, { cardOf, onConflict: (c) => settleConflict(c, { warn: false }) });

  // Puts focus on the lead row of a drop, else back on the element that had it, else on the first row of the batch that
  // is drawn once it has settled, else on the chevron of the group the first ticket is in. A bar button that had focus
  // is left out when the selection is empty, since the bar is about to leave and takes the focus with it.
  const restoreFocus = async (before, codes, lead) => {
    await nextTick();
    const isLeaving = selected.value.length === 0 && before?.closest('[role="toolbar"]') != null;
    if (!lead && before?.isConnected && !isLeaving) return before.focus({ preventScroll: true });
    for (const code of lead ? [lead, ...codes] : codes) {
      const row = /** @type {HTMLElement | null} */ (document.querySelector(rowSelector(code)));
      if (row) return row.focus({ preventScroll: true });
    }
    /** @type {HTMLElement | null} */ (document.querySelector(chevronSelector(groupOf(codes[0]))))?.focus({
      preventScroll: true,
    });
  };

  return { progress, isBusy, run, advance, write, reasons, restoreFocus, cardOf, rowSelector, chevronSelector };
};
