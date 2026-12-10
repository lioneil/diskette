import { computed, nextTick, ref } from 'vue';
import { getTicket } from '@/api/tickets.js';
import { useBoard } from '@/composables/useBoard.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningRowMoves } from '@/composables/usePlanningRowMoves.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

// The three fields another ticket's write changes without this ticket's writer having changed them.
const NEIGHBOR_FIELDS = new Set(['hash', 'rank', 'updated']);

// Joins the codes a toast names, as "A, B and C".
const LIST = new Intl.ListFormat('en');

// One batch runs at a time, and the bar and the row menu read the same one.
/** @type {import('vue').Ref<{ done: number, total: number, verb: string } | null>} */
const progress = ref(null);
const isBusy = computed(() => progress.value !== null);

// The selector of the row drawn for a ticket code, and of the chevron of a group.
const rowSelector = (code) => `[data-row="${CSS.escape(code)}"]`;
const chevronSelector = (group) => `[data-group="${CSS.escape(group.code)}"] [data-chevron]`;

// Whether two field values are equal, comparing lists by their items.
const same = (a, b) => {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => v === b[i]);
  return a === b;
};

// Whether the ticket the server has differs from the card only in the fields a neighbor's write changes. fresh holds
// the card fields of the server's ticket, each key present, so a field the card lacks reads as undefined and a field
// the server sets since shows as a difference.
const isUnchanged = (card, fresh) =>
  Object.keys(fresh)
    .filter((k) => !NEIGHBOR_FIELDS.has(k))
    .every((k) => same(card[k], fresh[k]));

// A server message as a sentence: its first letter capitalized and a full stop added when it has none.
const sentence = (text) => {
  const trimmed = text.trim();
  return `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}${/[.!?]$/.test(trimmed) ? '' : '.'}`;
};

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
  const { saveEdit, toCard } = useTicketWrites();
  const { settleConflict } = usePlanningRowMoves();
  const { selected } = usePlanningSelection();
  const { groupOf } = usePlanningGroups();
  const { hold, release } = useLiveUpdates();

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

  // Moves the count of the running batch on, keeping its verb.
  const advance = (done, total) => {
    progress.value = { ...progress.value, done, total };
  };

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

  // The reasons a batch gives for the tickets the server refused.
  const reasons = ({ refused }) => {
    const conflicts = refused.filter((r) => r.conflict).map((r) => r.code);
    const message = refused.find((r) => r.message)?.message;
    return [conflicts.length ? `${LIST.format(conflicts)} changed elsewhere.` : '', message ? sentence(message) : '']
      .filter(Boolean)
      .join(' ');
  };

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
