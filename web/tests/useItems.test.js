import { describe, expect, it } from 'vitest';
import { reactive } from 'vue';
import { useItems } from '@/composables/useItems.js';

describe('useItems', () => {
  it('maps title and value from the default keys', () => {
    const raw = { title: 'Alpha', value: 'a', extra: 1 };
    const rows = useItems({ items: [raw], itemTitle: 'title', itemValue: 'value' });
    expect(rows.value).toEqual([{ title: 'Alpha', value: 'a', raw }]);
  });

  it('maps the keys the props name', () => {
    const rows = useItems({ items: [{ code: 'X-1', label: 'One' }], itemTitle: 'label', itemValue: 'code' });
    expect(rows.value[0].title).toBe('One');
    expect(rows.value[0].value).toBe('X-1');
  });

  it('keeps the original object as raw', () => {
    const raw = { title: 'A', value: 'a' };
    const rows = useItems({ items: [raw], itemTitle: 'title', itemValue: 'value' });
    expect(rows.value[0].raw).toBe(raw);
  });

  it('gives an empty list for null items', () => {
    const rows = useItems({ items: null, itemTitle: 'title', itemValue: 'value' });
    expect(rows.value).toEqual([]);
  });

  it('follows a change to items', () => {
    const props = reactive({ items: [{ title: 'A', value: 'a' }], itemTitle: 'title', itemValue: 'value' });
    const rows = useItems(props);
    expect(rows.value).toHaveLength(1);
    props.items = [...props.items, { title: 'B', value: 'b' }];
    expect(rows.value.map((row) => row.value)).toEqual(['a', 'b']);
  });
});
