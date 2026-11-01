import { ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { usePriorityMark } from '@/composables/usePriorityMark.js';
import IconCriticalAlert from '@/components/icons/IconCriticalAlert.vue';
import IconChevronUp from '@/components/icons/IconChevronUp.vue';
import IconEqual from '@/components/icons/IconEqual.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IconCircleSmall from '@/components/icons/IconCircleSmall.vue';

describe('usePriorityMark', () => {
  it('maps each level to its icon and tone, in any letter case', () => {
    const cases = [
      ['critical', IconCriticalAlert],
      ['High', IconChevronUp],
      ['MEDIUM', IconEqual],
      ['low', IconChevronDown],
      ['Trivial', IconCircleSmall],
    ];
    for (const [level, icon] of cases) {
      const mark = usePriorityMark(() => level);
      expect(mark.icon.value).toBe(icon);
      expect(mark.tone.value).toBe(level.toLowerCase());
    }
  });

  it('draws nothing for a missing or unknown level', () => {
    for (const level of [undefined, '', 'None', 'Highest']) {
      const mark = usePriorityMark(() => level);
      expect(mark.icon.value).toBeNull();
      expect(mark.tone.value).toBe('');
    }
  });

  it('follows a ref', () => {
    const level = ref('low');
    const mark = usePriorityMark(level);
    expect(mark.tone.value).toBe('low');
    level.value = 'critical';
    expect(mark.tone.value).toBe('critical');
  });
});
