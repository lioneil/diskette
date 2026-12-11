import { nextTick } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBatch } from '@/composables/useBatch.js';
import { useBatchWrite } from '@/composables/useBatchWrite.js';
import { useBoardBatch } from '@/composables/useBoardBatch.js';
import { useBoardFocus } from '@/composables/useBoardFocus.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRemoval } from '@/composables/useTicketRemoval.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

/**
 * Sets the priority or the assignee of the selected cards of the board, or archives or deletes them. Each card is one
 * write, sent in board order after the one before it was answered, with the shared `progress` telling how far it is.
 * A card that already has the picked value sends no request and is left out of the count. A card the server refuses
 * stays on the board and selected, and the rest are still written. One toast and one announcement give the result. An
 * archive or a delete asks first, and a cancel sends nothing and keeps the selection. After a removal focus goes to the
 * card below the last removed one in its lane, else to the card above the first removed one, else to the fold button of
 * that lane. A viewer without write access, a batch already running or an empty selection makes no request.
 *
 * @returns {{
 *   setField: (field: 'priority' | 'assignee', value: string) => Promise<void>,
 *   archive: () => Promise<void>,
 *   remove: () => Promise<void>,
 * }} The function that sets a field on every selected card ('' clears the assignee), and the functions that archive
 *   and delete the selection after asking.
 */
export const useBoardBatchEdits = () => {
  const { canWrite } = useMeta();
  const writes = useTicketWrites();
  const { confirmArchiveAll, confirmDeleteAll } = useTicketRemoval(writes);
  const { selected, isSelected } = useBoardSelection();
  const { openColumns } = useBoardView();
  const { focusCard, focusToggle } = useBoardFocus();
  const frame = useBoardBatch();
  const { isBusy, advance, cardOf } = frame;
  const { editSentence, removalSentence } = useBatch();
  const batchWrite = useBatchWrite();
  const { toast } = useToast();
  const { announce } = useAnnounce();

  // Says a result in a toast and an announcement, as a warning when a card was refused.
  const say = (text, refused) => {
    toast(text, refused.length > 0 ? 'warning' : 'success');
    announce(text);
  };

  // A card the server holds newer than the board shows its new values, so the writer sees what changed.
  const onConflict = (code, fresh) => {
    if (fresh) writes.preview(code, writes.toCard(fresh));
  };

  const setField = (field, value) =>
    frame.run(
      async (codes, outcome) => {
        // The cards that already have the value stay without a pause, so only the rest are counted.
        const hasValue = (code) => {
          const card = cardOf(code);
          return card && (card[field] ?? '') === value;
        };
        outcome.stayed.push(...codes.filter(hasValue));
        const rest = codes.filter((code) => !hasValue(code));
        for (const [i, code] of rest.entries()) {
          advance(i + 1, rest.length);
          // A card a filter or a collapse hid while the batch ran has left the selection and is not written.
          if (!cardOf(code) || !isSelected(code)) continue;
          await batchWrite.write(code, { [field]: value }, outcome, { cardOf, onConflict });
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

  // The code that takes focus once the removed cards have left, from the lanes as they were drawn before: for the last
  // removed card the next card of its lane that stayed, else for the first the nearest earlier one that stayed. Null
  // when neither lane has one.
  const focusTargetAfter = (placeOf, removed) => {
    const gone = new Set(removed);
    const last = placeOf.get(removed.at(-1));
    const after = last.codes.slice(last.codes.indexOf(removed.at(-1)) + 1).find((code) => !gone.has(code));
    if (after) return after;
    const first = placeOf.get(removed[0]);
    return first.codes
      .slice(0, first.codes.indexOf(removed[0]))
      .reverse()
      .find((code) => !gone.has(code));
  };

  // Asks, then removes each selected card with a write that raises no toast of its own, and says the result once.
  const removeAll = async (verb, confirm, erase, words) => {
    if (!canWrite.value || isBusy.value || selected.value.length === 0) return;
    const codes = selected.value.slice();
    const cards = codes
      .map((code) => cardOf(code))
      .filter(Boolean)
      .map(({ code, title, points }) => ({ code, title, points }));
    // The lane and the codes drawn in it before the removal, for each selected card.
    const placeOf = new Map(
      codes.map((code) => {
        const column = cardOf(code)?.column;
        const lane = openColumns.value.find((c) => c.name === column);
        return [code, { column, codes: (lane?.tickets ?? []).map((t) => t.code) }];
      }),
    );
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
          const target = focusTargetAfter(placeOf, removed);
          if (target) return focusCard(target);
          return focusToggle(placeOf.get(removed[0]).column);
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
