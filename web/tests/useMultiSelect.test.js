import { describe, expect, it } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import { useMultiSelect } from '@/composables/useMultiSelect.js';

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
  });

  it('shrinks the range when it moves back toward the anchor', () => {
    const { select } = make();
    select.toggle('b');
    select.extendTo('c');
    select.extendTo('d');
    select.extendTo('c');
    expect(select.selected.value).toEqual(['b', 'c']);
  });

  it('shrinks a longer range to a shorter one in the same direction', () => {
    const { select } = make();
    select.toggle('a');
    select.extendTo('e');
    select.extendTo('c');
    expect(select.selected.value).toEqual(['a', 'b', 'c']);
  });

  it('selects only the new side and the anchor when the range crosses the anchor', () => {
    const { select } = make();
    select.toggle('c');
    select.extendTo('e');
    select.extendTo('a');
    expect(select.selected.value).toEqual(['a', 'b', 'c']);
  });

  it('keeps the rows selected before the anchor was set', () => {
    const { select } = make();
    select.toggle('a');
    select.toggle('c');
    select.extendTo('e');
    select.extendTo('d');
    expect(select.selected.value).toEqual(['a', 'c', 'd']);
  });

  it('resets what a range keeps when selectMany or clear is called', () => {
    const { select } = make();
    select.toggle('a');
    select.selectMany(['b']);
    select.toggle('d');
    select.extendTo('e');
    select.extendTo('d');
    expect(select.selected.value).toEqual(['b', 'd']);
    select.clear();
    select.toggle('c');
    select.extendTo('d');
    expect(select.selected.value).toEqual(['c', 'd']);
  });

  it('drops a code that leaves the list from what a range keeps', async () => {
    const { order, select } = make();
    select.toggle('a');
    select.toggle('c');
    order.value = ['b', 'c', 'd', 'e'];
    await nextTick();
    order.value = ['a', 'b', 'c', 'd', 'e'];
    await nextTick();
    select.extendTo('d');
    select.extendTo('c');
    expect(select.selected.value).toEqual(['c']);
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
