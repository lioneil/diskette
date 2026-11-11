import { ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { useTicketBodyLayout } from '@/composables/useTicketBodyLayout.js';

// The layout for a drawer width, read as plain values.
const layout = (width, phone = false, editing, setting) => {
  const { placement, columns } = useTicketBodyLayout({ width, phone, editing, setting });
  return { placement: placement.value, columns: columns.value };
};

describe('useTicketBodyLayout', () => {
  it('gives one pair under the two pair width', () => {
    expect(layout(459)).toEqual({ placement: 'top', columns: 1 });
  });

  it('gives two pairs from the two pair width', () => {
    expect(layout(460)).toEqual({ placement: 'top', columns: 2 });
  });

  it('gives two pairs just under the wrap width', () => {
    expect(layout(679)).toEqual({ placement: 'top', columns: 2 });
  });

  it('wraps the description round the fields from the wrap width, in one pair', () => {
    expect(layout(680)).toEqual({ placement: 'wrap', columns: 1 });
  });

  it('puts the fields across the top with three pairs from the wrap width while editing', () => {
    expect(layout(680, false, true)).toEqual({ placement: 'top', columns: 3 });
  });

  it('keeps two pairs just under the wrap width while editing', () => {
    expect(layout(679, false, true)).toEqual({ placement: 'top', columns: 2 });
  });

  it('reads the phone flag over the width', () => {
    expect(layout(1000, true)).toEqual({ placement: 'top', columns: 1 });
  });

  it('counts a missing editing state as not editing', () => {
    expect(layout(700, false, undefined)).toEqual({ placement: 'wrap', columns: 1 });
  });

  it('follows refs and getters, the editing state included', () => {
    const width = ref(500);
    const editing = ref(false);
    const { placement, columns } = useTicketBodyLayout({ width, phone: () => false, editing });
    expect(columns.value).toBe(2);
    width.value = 400;
    expect(columns.value).toBe(1);
    width.value = 760;
    expect(placement.value).toBe('wrap');
    editing.value = true;
    expect(placement.value).toBe('top');
    expect(columns.value).toBe(3);
    editing.value = false;
    expect(placement.value).toBe('wrap');
  });

  it('counts a missing setting as wrap', () => {
    expect(layout(700, false, false, undefined)).toEqual({ placement: 'wrap', columns: 1 });
  });

  it('gives the pane from the wrap width, in one pair, editing or not', () => {
    expect(layout(680, false, false, 'pane')).toEqual({ placement: 'pane', columns: 1 });
    expect(layout(680, false, true, 'pane')).toEqual({ placement: 'pane', columns: 1 });
  });

  it('gives the fields across the top below the wrap width with the pane', () => {
    expect(layout(679, false, false, 'pane')).toEqual({ placement: 'top', columns: 2 });
    expect(layout(679, false, true, 'pane')).toEqual({ placement: 'top', columns: 2 });
    expect(layout(459, false, false, 'pane')).toEqual({ placement: 'top', columns: 1 });
  });

  it('gives a phone the fields across the top with the pane', () => {
    expect(layout(1000, true, false, 'pane')).toEqual({ placement: 'top', columns: 1 });
  });

  it('follows a setting that changes', () => {
    const setting = ref('wrap');
    const { placement } = useTicketBodyLayout({ width: 760, phone: false, setting });
    expect(placement.value).toBe('wrap');
    setting.value = 'pane';
    expect(placement.value).toBe('pane');
  });
});
