import { nextTick } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBatch } from '@/composables/useBatch.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRemoval } from '@/composables/useTicketRemoval.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

// The code that takes focus once the removed tickets have left, from the codes each was drawn among before: for the
// last removed ticket the next code of its place that stayed, else for the first the nearest earlier one that stayed.
// Null when neither has one.
const focusTargetAfter = (placeOf, removed) => {
  const gone = new Set(removed);
  const last = placeOf.get(removed.at(-1));
  const after = last.codes.slice(last.codes.indexOf(removed.at(-1)) + 1).find((code) => !gone.has(code));
  if (after) return after;
  const first = placeOf.get(removed[0]);
  const before = first.codes
    .slice(0, first.codes.indexOf(removed[0]))
    .reverse()
    .find((code) => !gone.has(code));
  return before ?? null;
};

/**
 * The edit and removal batches both pages share: set the priority or the assignee of the selected tickets, or archive
 * or delete them. Each ticket is one write, sent in the page's order after the one before it was answered, with the
 * shared `progress` telling how far it is.
 * A ticket that already has the picked value sends no request and is left out of the count. A ticket the server
 * refuses stays on the page and selected, and the rest are still written. One toast and one announcement give the
 * result. An archive or a delete asks first, and a cancel sends nothing and keeps the selection. After a removal focus
 * goes to the ticket after the last removed one in its place, else to the one before the first removed one, else to
 * the place itself. A viewer without write access, a batch already running or an empty selection makes no request.
 *
 * @param {object} page - What the page gives the batches.
 * @param {{
 *   run: (
 *     work: (codes: string[], outcome: object) => Promise<void>,
 *     options: { verb: string, report: (codes: string[], outcome: object) => void, restore?: (before: HTMLElement | null, codes: string[]) => Promise<void> },
 *   ) => Promise<void>,
 *   cardOf: (code: string) => object | undefined,
 *   advance: (done: number, total: number) => void,
 *   isBusy: import('vue').ComputedRef<boolean>,
 * }} page.frame - The page's batch frame.
 * @param {import('vue').Ref<string[]>} page.selected - The page's selection, in its order.
 * @param {(code: string, fields: object, outcome: object) => Promise<object | null>} page.write - The write of one
 *   ticket, which records the result in the outcome.
 * @param {(code: string) => boolean} [page.skip] - Whether a ticket the page stopped showing during an edit batch is
 *   left out.
 * @param {(code: string) => { place: string | { code: string }, codes: string[] }} page.placeOf - Where a ticket is drawn, and the codes
 *   drawn there.
 * @param {(code: string) => void | Promise<void>} page.focusCode - Focuses the ticket's element.
 * @param {(place: string | { code: string }) => void | Promise<void>} page.focusPlace - Focuses the element that stands for a place.
 * @returns {{
 *   setField: (field: 'priority' | 'assignee', value: string) => Promise<void>,
 *   archive: () => Promise<void>,
 *   remove: () => Promise<void>,
 * }} The function that sets a field on every selected ticket ('' clears the assignee), and the functions that archive
 *   and delete the selection after asking.
 */
export const useBatchEdits = ({ frame, selected, write, skip, placeOf, focusCode, focusPlace }) => {
  const { canWrite } = useMeta();
  const writes = useTicketWrites();
  const { confirmArchiveAll, confirmDeleteAll } = useTicketRemoval(writes);
  const { isBusy, advance, cardOf } = frame;
  const { editSentence, removalSentence } = useBatch();
  const { toast } = useToast();
  const { announce } = useAnnounce();

  // Says a result in a toast and an announcement, as a warning when a ticket was refused.
  const say = (text, refused) => {
    toast(text, refused.length > 0 ? 'warning' : 'success');
    announce(text);
  };

  const setField = (field, value) =>
    frame.run(
      async (codes, outcome) => {
        // The tickets that already have the value stay without a pause, so only the rest are counted.
        const hasValue = (code) => {
          const card = cardOf(code);
          return card && (card[field] ?? '') === value;
        };
        outcome.stayed.push(...codes.filter(hasValue));
        const rest = codes.filter((code) => !hasValue(code));
        for (const [i, code] of rest.entries()) {
          advance(i + 1, rest.length);
          if (!cardOf(code) || skip?.(code)) continue;
          await write(code, { [field]: value }, outcome);
        }
      },
      {
        verb: 'Updating',
        report: (codes, outcome) => {
          const { moved, stayed, refused } = outcome;
          if (moved.length + stayed.length + refused.length === 0) return;
          say(editSentence({ field, value, one: codes.length === 1 ? codes[0] : null, outcome }), refused);
        },
      },
    );

  // Asks, then removes each selected ticket with a write that raises no toast of its own, and says the result once.
  const removeAll = async (verb, confirm, erase, words) => {
    if (!canWrite.value || isBusy.value || selected.value.length === 0) return;
    const codes = selected.value.slice();
    const cards = codes
      .map((code) => cardOf(code))
      .filter(Boolean)
      .map(({ code, title, points }) => ({ code, title, points }));
    // The place and the codes drawn in it before the removal, for each selected ticket.
    const places = new Map(codes.map((code) => [code, placeOf(code)]));
    // The element that opened the question, which keeps focus when nothing is removed.
    const opener = /** @type {HTMLElement | null} */ (document.activeElement);
    if (!(await confirm(cards))) return;
    /** @type {string[]} */
    let removed = [];
    await frame.run(
      async (all, outcome) => {
        for (const [i, code] of all.entries()) {
          advance(i + 1, all.length);
          if (!cardOf(code)) continue;
          const result = await erase(code, { isSilent: true });
          if (result.error) outcome.refused.push({ code, message: result.error.message });
          else outcome.moved.push(code);
        }
      },
      {
        verb,
        report: (all, outcome) => {
          const { moved, refused } = outcome;
          removed = moved;
          if (moved.length + refused.length === 0) return;
          const one = all.length === 1 ? all[0] : null;
          say(removalSentence({ ...words, one, outcome }), refused);
        },
        restore: async (before) => {
          await nextTick();
          if (removed.length === 0) return (opener?.isConnected ? opener : before)?.focus({ preventScroll: true });
          const target = focusTargetAfter(places, removed);
          if (target) return focusCode(target);
          return focusPlace(places.get(removed[0]).place);
        },
      },
    );
  };

  const archive = () =>
    removeAll('Archiving', confirmArchiveAll, (code, options) => writes.archive(code, options), {
      done: 'Archived',
      fail: 'archive',
    });
  const remove = () =>
    removeAll('Deleting', confirmDeleteAll, (code, options) => writes.remove(code, options), {
      done: 'Deleted',
      fail: 'delete',
    });

  return { setField, archive, remove };
};
