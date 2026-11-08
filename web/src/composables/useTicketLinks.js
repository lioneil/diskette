import { computed, nextTick, toValue } from 'vue';
import { useBoard } from '@/composables/useBoard.js';

const KINDS = [
  ['blocks', 'Blocks'],
  ['blocked-by', 'Blocked by'],
  ['relates', 'Relates to'],
  ['duplicates', 'Duplicates'],
  ['duplicated-by', 'Duplicated by'],
];

/**
 * Provides the tickets a ticket is linked to, grouped by how they are linked. The type and column come from the board's
 * list when that ticket is on it. Each group's items are rows: the title falls back to the board's title, and `raw`
 * carries the link's `kind` with the `type` and `column` the board knows.
 *
 * @param {import('vue').MaybeRefOrGetter<{ title: string, value: string, raw: import('@/api/tickets.js').Link }[]>} links - The
 *   ticket's link rows, as `useItems` reads them.
 * @param {() => string} code - Returns the ticket's code.
 * @param {ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>} writes - The ticket store.
 * @returns {{
 *   groups: import('vue').ComputedRef<Array<{ kind: string, label: string, items: Array<{ title: string, value: string, raw: { kind: string, type?: string, column?: string } }> }>>,
 *   unlink: (e: globalThis.MouseEvent, kind: string, target: string) => Promise<void>,
 * }} The groups that have a link, each with its kind, its label and its tickets, and the function that removes the link
 *   to target from its remove button's click. The button goes with its row, so the focus moves to the next row's remove
 *   button, or to Add link when no row follows.
 */
export const useTicketLinks = (links, code, writes) => {
  const { tickets } = useBoard();

  const groups = computed(() =>
    KINDS.map(([kind, label]) => ({
      kind,
      label,
      items: toValue(links)
        .filter((row) => row.raw.kind === kind)
        .map((row) => {
          const known = tickets.value.find((t) => t.code === row.value);
          return {
            title: row.title || known?.title || '',
            value: row.value,
            raw: { ...row.raw, type: known?.type, column: known?.column },
          };
        }),
    })).filter((g) => g.items.length),
  );

  // Removes the link to target from its remove button's click. The button goes with its row, so the focus moves to the
  // next row's remove button, or to Add link when no row follows.
  const unlink = async (e, kind, target) => {
    const button = e.currentTarget;
    const list = button.closest('[data-component="TicketLinks"]');
    const at = [...list.querySelectorAll('.ticket-links-unlink')].indexOf(button);
    if (!(await writes.unlink(code(), { kind, code: target }))) return;
    await nextTick();
    (list.querySelectorAll('.ticket-links-unlink')[at] ?? document.getElementById('add-link'))?.focus();
  };

  return { groups, unlink };
};
