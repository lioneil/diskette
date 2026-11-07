import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { useItems } from '@/composables/useItems.js';
import { useTicketLinks } from '@/composables/useTicketLinks.js';

vi.mock('@/composables/useBoard.js', () => ({
  useBoard: () => ({ tickets: ref([{ code: 'A-2', title: 'Board title', type: 'bug', column: 'done' }]) }),
}));

const rowsOf = (items) => useItems({ items, itemTitle: 'title', itemValue: 'code' });

describe('useTicketLinks', () => {
  it('groups the rows by kind and drops empty kinds', () => {
    const rows = rowsOf([
      { kind: 'blocks', code: 'A-1', title: 'One' },
      { kind: 'relates', code: 'A-3', title: 'Three' },
    ]);
    const { groups } = useTicketLinks(rows, () => 'A-0', null);
    expect(groups.value.map((g) => g.kind)).toEqual(['blocks', 'relates']);
    expect(groups.value[0].items[0]).toMatchObject({ value: 'A-1', title: 'One' });
  });

  it('fills the title, type and column from the board', () => {
    const rows = rowsOf([{ kind: 'blocks', code: 'A-2', title: '' }]);
    const { groups } = useTicketLinks(rows, () => 'A-0', null);
    const row = groups.value[0].items[0];
    expect(row.title).toBe('Board title');
    expect(row.raw).toMatchObject({ kind: 'blocks', type: 'bug', column: 'done' });
  });

  it('follows the item keys the rows were read with', () => {
    const rows = useItems({ items: [{ kind: 'blocks', id: 'Z-9', name: 'Nine' }], itemTitle: 'name', itemValue: 'id' });
    const { groups } = useTicketLinks(rows, () => 'A-0', null);
    expect(groups.value[0].items[0]).toMatchObject({ value: 'Z-9', title: 'Nine' });
  });
});
