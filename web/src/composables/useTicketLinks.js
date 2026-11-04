import { computed, nextTick } from 'vue';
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
 * list when that ticket is on it.
 *
 * @param {() => import('@/api/tickets.js').Link[]} links - Returns the ticket's links.
 * @param {() => string} code - Returns the ticket's code.
 * @param {ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>} writes - The ticket store.
 * @returns {{
 *   groups: import('vue').ComputedRef<Array<{ kind: string, label: string, items: Array<{ code: string, title: string, type?: string, column?: string }> }>>,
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
      items: links()
        .filter((l) => l.kind === kind)
        .map((l) => {
          const known = tickets.value.find((t) => t.code === l.code);
          return { code: l.code, title: l.title || known?.title || '', type: known?.type, column: known?.column };
        }),
    })).filter((g) => g.items.length),
  );

  // Removes the link to target from its remove button's click. The button goes with its row, so the focus moves to the
  // next row's remove button, or to Add link when no row follows.
  const unlink = async (e, kind, target) => {
    const button = e.currentTarget;
    const list = button.closest('.dk-links');
    const at = [...list.querySelectorAll('.dk-unlink')].indexOf(button);
    if (!(await writes.unlink(code(), { kind, code: target }))) return;
    await nextTick();
    (list.querySelectorAll('.dk-unlink')[at] ?? document.getElementById('add-link'))?.focus();
  };

  return { groups, unlink };
};
