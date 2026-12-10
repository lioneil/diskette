import { nextTick } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useFormat } from '@/composables/useFormat.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningBatch } from '@/composables/usePlanningBatch.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { useTicketRemoval } from '@/composables/useTicketRemoval.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';
import { useToast } from '@/composables/useToast.js';

// Marks each item of a submenu as a radio row.
const radio = (items) => items.map((it) => ({ ...it, role: 'menuitemradio' }));
const prefixed = (kind) => (it) => ({ ...it, key: `${kind}:${it.key}` });

// The selector of the row drawn for a ticket code, and of the chevron of a group.
const rowSelector = (code) => `[data-row="${CSS.escape(code)}"]`;
const chevronSelector = (group) => `[data-group="${CSS.escape(group.code)}"] [data-chevron]`;

/**
 * Sets the priority or the assignee of the selected tickets of the Planning page, or archives or deletes them. Each
 * ticket is one write, sent in page order after the one before it was answered, with `progress` telling how far it is.
 * A ticket that already has the picked value sends no request and is left out of the count. A ticket the server refuses
 * stays on the page and selected, and the rest are still written. One toast and one announcement give the result. An
 * archive or a delete asks first, and a cancel sends nothing and keeps the selection. A viewer without write access, a
 * batch already running or an empty selection makes no request.
 *
 * @returns {{
 *   setField: (field: 'priority' | 'assignee', value: string) => Promise<void>,
 *   archive: () => Promise<void>,
 *   remove: () => Promise<void>,
 *   priorityItems: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   assigneeItems: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   progress: import('vue').Ref<{ done: number, total: number, verb: string } | null>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 * }} The function that sets a field on every selected ticket ('' clears the assignee), the functions that archive and
 *   delete the selection after asking, the items of the Priority and Assignee submenus for the selection (radio rows
 *   keyed `priority:` or `assignee:`, checked for the value every selected ticket shares), how many tickets of the
 *   batch have been started (null when none runs), and whether a batch is running.
 */
export const usePlanningBatchEdits = () => {
  const { tickets } = useBoard();
  const { canWrite, meta } = useMeta();
  const writes = useTicketWrites();
  const { confirmArchiveAll, confirmDeleteAll } = useTicketRemoval(writes);
  const { selected, isSelected } = usePlanningSelection();
  const { shownRowsFor } = usePlanningFilter();
  const { groupOf } = usePlanningGroups();
  const fieldMenus = useFieldMenus();
  const frame = usePlanningBatch();
  const { progress, isBusy, advance, write, reasons } = frame;
  const { toast } = useToast();
  const { announce } = useAnnounce();
  const { count } = useFormat();

  // The card of the ticket code, or undefined when the board no longer has it.
  const cardOf = (code) => tickets.value.find((t) => t.code === code);

  // Says a result in a toast and an announcement, as a warning when a ticket was refused.
  const say = (text, refused) => {
    toast(text, refused.length > 0 ? 'warning' : 'success');
    announce(text);
  };

  // The sentence of an edit: value is the picked value, '' clearing the assignee.
  const sentence = ({ field, value, moved, stayed, refused, outcome }) => {
    if (moved.length === 0 && refused.length === 0) {
      // One ticket is named, as the move batches name it.
      const [one] = stayed.length === 1 ? stayed : [];
      if (field === 'priority') {
        return one ? `${one} already has priority ${value}` : `Those tickets already have priority ${value}`;
      }
      if (one) return value ? `${one} is already assigned to ${value}` : `${one} is already unassigned`;
      return value ? `Those tickets are already assigned to ${value}` : 'Those tickets are already unassigned';
    }
    if (moved.length === 0) return `Could not update the tickets. ${reasons(outcome)}`.trim();
    const total = moved.length + refused.length;
    const of = refused.length > 0 ? `${moved.length} of ${total} tickets` : count(moved.length, 'ticket');
    let text = `Set priority ${value} on ${of}`;
    if (field === 'assignee') text = value ? `Assigned ${of} to ${value}` : `Unassigned ${of}`;
    return refused.length > 0 ? `${text}. ${reasons(outcome)}` : text;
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
          if (!cardOf(code)) continue;
          await write(code, { [field]: value }, outcome);
        }
      },
      {
        verb: 'Updating',
        report: (codes, outcome) => {
          const { moved, stayed, refused } = outcome;
          if (moved.length + stayed.length + refused.length === 0) return;
          say(sentence({ field, value, moved, stayed, refused, outcome }), refused);
        },
      },
    );

  // The selector of the row that takes focus once the selection has left: for the last selected row the next shown row
  // of its group that is not selected, else for the first selected row the nearest earlier one, else its group's chevron.
  const focusAfterRemoval = (codes) => {
    const lastCode = codes.at(-1);
    const lastRows = shownRowsFor(groupOf(lastCode));
    const next = lastRows.slice(lastRows.findIndex((t) => t.code === lastCode) + 1).find((t) => !isSelected(t.code));
    if (next) return rowSelector(next.code);
    const firstGroup = groupOf(codes[0]);
    const firstRows = shownRowsFor(firstGroup);
    const earlier = firstRows
      .slice(
        0,
        firstRows.findIndex((t) => t.code === codes[0]),
      )
      .reverse();
    const before = earlier.find((t) => !isSelected(t.code));
    return before ? rowSelector(before.code) : chevronSelector(firstGroup);
  };

  // Asks, then removes each selected ticket with a write that raises no toast of its own, and says the result once.
  const removeAll = async (verb, confirm, write, words) => {
    if (!canWrite.value || isBusy.value || selected.value.length === 0) return;
    const codes = selected.value.slice();
    const cards = codes
      .map((code) => cardOf(code))
      .filter(Boolean)
      .map(({ code, title, points }) => ({ code, title, points }));
    const chevron = chevronSelector(groupOf(codes[0]));
    const target = focusAfterRemoval(codes);
    if (!(await confirm(cards))) return;
    await frame.run(
      async (all, outcome) => {
        for (const [i, code] of all.entries()) {
          advance(i + 1, all.length);
          if (!cardOf(code)) continue;
          const result = await write(code, { silent: true });
          if (result.error) outcome.refused.push({ code, message: result.error.message });
          else outcome.moved.push(code);
        }
      },
      {
        verb,
        report: (all, outcome) => {
          const { moved, refused } = outcome;
          if (moved.length + refused.length === 0) return;
          let text = `${words.done} ${count(moved.length, 'ticket')}`;
          if (moved.length === 0) text = `Could not ${words.fail} the tickets. ${reasons(outcome)}`;
          else if (refused.length > 0) {
            text = `${words.done} ${moved.length} of ${moved.length + refused.length} tickets. ${reasons(outcome)}`;
          }
          say(text, refused);
        },
        restore: async () => {
          await nextTick();
          /** @type {HTMLElement | null} */ (document.querySelector(target) ?? document.querySelector(chevron))?.focus({
            preventScroll: true,
          });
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

  // The value every selected ticket shares for field, or null when they differ, so no item is checked.
  const shared = (field) => {
    const values = new Set(selected.value.map((code) => cardOf(code)?.[field] ?? ''));
    return values.size === 1 ? [...values][0] : null;
  };

  const priorityItems = () => radio(fieldMenus.priorityItems(shared('priority'))).map(prefixed('priority'));
  const assigneeItems = () =>
    radio(fieldMenus.assigneeItems(meta.value?.team ?? [], shared('assignee'))).map(prefixed('assignee'));

  return { setField, archive, remove, priorityItems, assigneeItems, progress, isBusy };
};
