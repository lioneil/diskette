import { computed } from 'vue';
import { useBoard } from '@/composables/useBoard.js';

const KINDS = [
  ['blocks', 'Blocks'],
  ['blocked-by', 'Blocked by'],
  ['relates', 'Relates to'],
  ['duplicates', 'Duplicates'],
  ['duplicated-by', 'Duplicated by'],
];

// The tickets a ticket is linked to, grouped by how they are linked. The type and column come from
// the board's list when that ticket is on it. links returns the ticket's links.
export function useTicketLinks(links) {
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

  return { groups };
}
