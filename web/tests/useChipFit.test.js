// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import { useChipFit } from '@/composables/useChipFit.js';

let scope;
let resize;

// Builds a fit over a fake box whose content is 50 px per shown item and 4 px per gap, and a fake row of a set width.
const setup = ({ boxWidth, rowWidth = 400, labels = ['a', 'b', 'c'] }) => {
  const items = ref(labels);
  const box = ref({ clientWidth: boxWidth });
  const row = ref({ clientWidth: rowWidth });
  let fit;
  scope = effectScope();
  scope.run(() => {
    fit = useChipFit(box, row, items, 3);
  });
  // The fake box's content width follows what is shown, as a browser's would.
  Object.defineProperty(box.value, 'scrollWidth', {
    get: () => {
      const n = fit.shown.value.length;
      return n * 50 + Math.max(0, n - 1) * 4;
    },
  });
  return { fit, items, box: box.value, row: row.value };
};

const settle = async () => {
  for (let i = 0; i < 8; i += 1) await nextTick();
};

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  scope?.stop();
});

describe('useChipFit', () => {
  it('shows every label that fits', async () => {
    const { fit } = setup({ boxWidth: 160 });
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b', 'c']);
    expect(fit.hidden.value).toEqual([]);
  });

  it('drops labels until the rest fit whole', async () => {
    const { fit } = setup({ boxWidth: 120 });
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b']);
    expect(fit.hidden.value).toEqual(['c']);
  });

  it('shows only the count when no label fits', async () => {
    const { fit } = setup({ boxWidth: 30 });
    await settle();
    expect(fit.shown.value).toEqual([]);
    expect(fit.hidden.value).toEqual(['a', 'b', 'c']);
  });

  it('fits again when the row widens', async () => {
    const { fit, box, row } = setup({ boxWidth: 120 });
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b']);
    box.clientWidth = 160;
    row.clientWidth = 500;
    resize();
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b', 'c']);
  });

  it('ignores a change of height', async () => {
    const { fit, box } = setup({ boxWidth: 120 });
    await settle();
    box.clientWidth = 160;
    resize();
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b']);
  });

  it('refits when the items change', async () => {
    const { fit, items } = setup({ boxWidth: 160 });
    await settle();
    items.value = ['a', 'b', 'c', 'd'];
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b', 'c']);
    expect(fit.hidden.value).toEqual(['d']);
  });
});
