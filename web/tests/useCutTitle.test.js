import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { useCutTitle } from '@/composables/useCutTitle.js';

describe('useCutTitle', () => {
  const box = (scrollWidth, clientWidth) => ({ scrollWidth, clientWidth });

  it('has no title before the pointer enters', () => {
    const { title } = useCutTitle(box(300, 180), 'Full label', undefined);
    expect(title.value).toBeUndefined();
  });

  it('gives the full label once it is measured as cut', () => {
    const { title, measure } = useCutTitle(box(300, 180), 'Full label', undefined);
    measure();
    expect(title.value).toBe('Full label');
  });

  it('gives no title to a label that fits', () => {
    const { title, measure } = useCutTitle(box(180, 180), 'Full label', undefined);
    measure();
    expect(title.value).toBeUndefined();
  });

  it('keeps the hint over the full label', () => {
    const { title, measure } = useCutTitle(box(300, 180), 'Full label', 'The hint');
    measure();
    expect(title.value).toBe('The hint');
  });

  it('follows the element and the label it is given as refs', () => {
    const text = ref(null);
    const label = ref('First');
    const { title, measure } = useCutTitle(text, label, () => undefined);
    measure();
    expect(title.value).toBeUndefined();
    text.value = box(300, 180);
    label.value = 'Second';
    measure();
    expect(title.value).toBe('Second');
    text.value = box(100, 180);
    measure();
    expect(title.value).toBeUndefined();
  });
});
