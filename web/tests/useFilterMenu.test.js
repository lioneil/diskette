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
});
