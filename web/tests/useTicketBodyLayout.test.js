import { ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { useTicketBodyLayout } from '@/composables/useTicketBodyLayout.js';

// The layout for a drawer width, read as plain values.
const layout = (width, phone = false) => {
  const { beside, columns } = useTicketBodyLayout({ width, phone });
  return { beside: beside.value, columns: columns.value };
};

describe('useTicketBodyLayout', () => {
  it('gives one pair under the two pair width', () => {
    expect(layout(459)).toEqual({ beside: false, columns: 1 });
  });

  it('gives two pairs from the two pair width', () => {
    expect(layout(460)).toEqual({ beside: false, columns: 2 });
  });

  it('gives two pairs just under the side width', () => {
    expect(layout(679)).toEqual({ beside: false, columns: 2 });
  });

  it('puts the fields beside the description from the side width, in one pair', () => {
    expect(layout(680)).toEqual({ beside: true, columns: 1 });
  });

  it('reads the phone flag over the width', () => {
    expect(layout(1000, true)).toEqual({ beside: false, columns: 1 });
  });

  it('follows refs and getters', () => {
    const width = ref(500);
    const { columns } = useTicketBodyLayout({ width, phone: () => false });
    expect(columns.value).toBe(2);
    width.value = 400;
    expect(columns.value).toBe(1);
  });
});
