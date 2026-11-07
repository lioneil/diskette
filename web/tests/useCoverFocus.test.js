import { describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { useCoverFocus } from '@/composables/useCoverFocus.js';

function setup(activeInside) {
  const inside = {};
  const heading = { focus: vi.fn() };
  const view = { contains: (node) => node === inside };
  const root = {
    querySelector: (selector) => (selector === '[data-ticket-view]' ? view : heading),
  };
  vi.stubGlobal('document', { activeElement: activeInside ? inside : {} });
  return { heading, root };
}

describe('useCoverFocus', () => {
  it('moves focus to the document heading when the cover starts and focus was in the ticket view', async () => {
    const { heading, root } = setup(true);
    const covering = ref(false);
    useCoverFocus(covering, () => root);
    covering.value = true;
    await nextTick();
    expect(heading.focus).toHaveBeenCalledTimes(1);
  });

  it('leaves focus alone when it was outside the ticket view', async () => {
    const { heading, root } = setup(false);
    const covering = ref(false);
    useCoverFocus(covering, () => root);
    covering.value = true;
    await nextTick();
    expect(heading.focus).not.toHaveBeenCalled();
  });

  it('does nothing when the cover ends', async () => {
    const { heading, root } = setup(true);
    const covering = ref(true);
    useCoverFocus(covering, () => root);
    covering.value = false;
    await nextTick();
    expect(heading.focus).not.toHaveBeenCalled();
  });
});
