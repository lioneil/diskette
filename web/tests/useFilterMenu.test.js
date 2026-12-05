import { ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { useFilterMenu } from '@/composables/useFilterMenu.js';

describe('useFilterMenu', () => {
  it('carries the priority mark of an option into its menu item', () => {
    const options = [
      { value: 'Critical', label: 'Critical', prio: 'critical' },
      { value: 'bug', label: 'Bug' },
    ];
    const { items } = useFilterMenu(() => options, ref(['Critical']));
    expect(items.value[0]).toMatchObject({ key: 'Critical', prio: 'critical', checked: true });
    expect(items.value[1].prio).toBeUndefined();
  });

  it("passes each option's type to its item", () => {
    const options = [
      { value: 'bug', label: 'Bug', type: 'bug' },
      { value: 'High', label: 'High', prio: 'high' },
    ];
    const { items } = useFilterMenu(() => options, ref([]));
    expect(items.value[0].type).toBe('bug');
    expect(items.value[1].type).toBeUndefined();
  });

  it('adds values on pickAll and keeps the rest', () => {
    const selection = ref(['a']);
    const { pickAll } = useFilterMenu(() => [], selection);
    pickAll(['a', 'b', 'c'], true);
    expect(selection.value).toEqual(['a', 'b', 'c']);
  });

  it('removes only the given values', () => {
    const selection = ref(['a', 'b', 'z']);
    const { pickAll } = useFilterMenu(() => [], selection);
    pickAll(['a', 'b', 'c'], false);
    expect(selection.value).toEqual(['z']);
  });

  it('passes pinned from an option to its item', () => {
    const { items } = useFilterMenu(
      () => [
        { value: '-', label: 'Unassigned', pinned: true },
        { value: 'a', label: 'a' },
      ],
      ref([]),
    );
    expect(items.value.map((i) => i.pinned)).toEqual([true, undefined]);
  });

  it('carries pinned into the item', () => {
    const { items } = useFilterMenu(() => [{ value: '', label: 'None', pinned: true }], ref([]));
    expect(items.value[0].pinned).toBe(true);
  });
});
