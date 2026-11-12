import { ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { useTicketBodyLayout } from '@/composables/useTicketBodyLayout.js';

// The layout for a drawer width, read as plain values.
const layout = (width, phone = false) => {
  const { placement, columns } = useTicketBodyLayout({ width, phone });
  return { placement: placement.value, columns: columns.value };
};

describe('useTicketBodyLayout', () => {
  it('gives one pair under the two pair width', () => {
    expect(layout(459)).toEqual({ placement: 'top', columns: 1 });
  });

  it('gives two pairs from the two pair width', () => {
    expect(layout(460)).toEqual({ placement: 'top', columns: 2 });
  });

  it('gives two pairs just under the pane width', () => {
    expect(layout(679)).toEqual({ placement: 'top', columns: 2 });
  });

  it('gives the side pane from the pane width, in one pair', () => {
    expect(layout(680)).toEqual({ placement: 'pane', columns: 1 });
  });

  it('keeps the side pane on a wide drawer', () => {
    expect(layout(1200)).toEqual({ placement: 'pane', columns: 1 });
  });

  it('reads the phone flag over the width', () => {
    expect(layout(1000, true)).toEqual({ placement: 'top', columns: 1 });
  });

  it('follows refs and getters', () => {
    const width = ref(480);
    const { placement, columns } = useTicketBodyLayout({ width, phone: () => false });
    expect(placement.value).toBe('top');
    expect(columns.value).toBe(2);
    width.value = 760;
    expect(placement.value).toBe('pane');
    expect(columns.value).toBe(1);
    width.value = 400;
    expect(placement.value).toBe('top');
    expect(columns.value).toBe(1);
  });
});
