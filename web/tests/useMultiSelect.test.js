import { describe, expect, it } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import { useMultiSelect } from '../src/composables/useMultiSelect.js';

const make = () => {
  const order = ref(['a', 'b', 'c', 'd', 'e']);
  const scope = effectScope();
  const select = scope.run(() => useMultiSelect(order));
  return { order, select, scope };
};

describe('useMultiSelect', () => {
  it('toggles a code on and off', () => {
    const { select } = make();
    select.toggle('b');
    expect(select.isSelected('b')).toBe(true);
    select.toggle('b');
    expect(select.isSelected('b')).toBe(false);
    expect(select.count.value).toBe(0);
  });

  it('lists the selection in the order of the list', () => {
    const { select } = make();
    select.toggle('d');
    select.toggle('a');
    select.toggle('c');
    expect(select.selected.value).toEqual(['a', 'c', 'd']);
  });

  it('selects a range down from the anchor', () => {
    const { select } = make();
    select.toggle('b');
    select.extendTo('d');
    expect(select.selected.value).toEqual(['b', 'c', 'd']);
  });

  it('selects a range up to an earlier row and keeps the anchor', () => {
    const { select } = make();
    select.toggle('d');
    select.extendTo('a');
    expect(select.selected.value).toEqual(['a', 'b', 'c', 'd']);
    select.extendTo('e');
    expect(select.selected.value).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('toggles one row when extending with no anchor', () => {
    const { select } = make();
    select.extendTo('c');
    expect(select.selected.value).toEqual(['c']);
    select.extendTo('e');
    expect(select.selected.value).toEqual(['c', 'd', 'e']);
  });

  it('ignores a code outside the list', () => {
    const { select } = make();
    select.toggle('z');
    expect(select.count.value).toBe(0);
  });

  it('drops a code that leaves the list and does not select it when it returns', async () => {
    const { order, select } = make();
    select.selectMany(['b', 'c']);
    order.value = ['a', 'b', 'd', 'e'];
    await nextTick();
    expect(select.selected.value).toEqual(['b']);
    order.value = ['a', 'b', 'c', 'd', 'e'];
    await nextTick();
    expect(select.selected.value).toEqual(['b']);
  });

  it('selects only the codes of selectMany that are in the list', () => {
    const { select } = make();
    select.selectMany(['b', 'x']);
    expect(select.selected.value).toEqual(['b']);
  });

  it('clears the selection and the anchor', () => {
    const { select } = make();
    select.toggle('b');
    select.clear();
    expect(select.count.value).toBe(0);
    select.extendTo('d');
    expect(select.selected.value).toEqual(['d']);
  });
});
