// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref, watch } from 'vue';
import { useChipFit } from '@/composables/useChipFit.js';

let scope;
let resize;
const disconnect = vi.fn();
let scrollReads = 0;

// Each chip's width in px, non-round and unequal, with 4 px between chips and a 26 px "+N" chip after them.
const widths = { a: 37.5, b: 75.25, c: 93 };
const GAP = 4;
const PLUS = 26;

// Builds a fit over a fake box whose content is the shown chips, their gaps and the "+N" chip when any is hidden, read
// through Math.ceil as a browser rounds scrollWidth, and a fake row of a set width. The content is read from what was
// last rendered, which trails the counts by one update, as a browser's layout does.
const setup = ({ boxWidth, rowWidth = 400, labels = ['a', 'b', 'c'] }) => {
  const items = ref(labels);
  const box = ref({ clientWidth: boxWidth });
  const row = ref({ clientWidth: rowWidth });
  let fit;
  let rendered = { shown: [], hidden: [] };
  scope = effectScope();
  scope.run(() => {
    fit = useChipFit(box, row, items, 3);
    watch(
      [fit.shown, fit.hidden],
      ([shown, hidden]) => {
        rendered = { shown, hidden };
      },
      { flush: 'post', immediate: true },
    );
  });
  Object.defineProperty(box.value, 'scrollWidth', {
    get: () => {
      scrollReads += 1;
      const { shown, hidden } = rendered;
      let total = shown.reduce((sum, label) => sum + (widths[label] ?? 50), 0) + Math.max(0, shown.length - 1) * GAP;
      if (hidden.length) total += (shown.length ? GAP : 0) + PLUS;
      return Math.ceil(total);
    },
  });
  return { fit, items, box: box.value, row: row.value };
};

const settle = async () => {
  for (let i = 0; i < 8; i += 1) await nextTick();
};

beforeEach(() => {
  scrollReads = 0;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback) {
        resize = callback;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
});

afterEach(() => {
  scope?.stop();
  vi.clearAllMocks();
});

describe('useChipFit', () => {
  it('shows every label that fits', async () => {
    const { fit } = setup({ boxWidth: 220 });
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b', 'c']);
    expect(fit.hidden.value).toEqual([]);
  });

  it('drops labels until the rest fit whole', async () => {
    const { fit } = setup({ boxWidth: 150 });
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b']);
    expect(fit.hidden.value).toEqual(['c']);
  });

  it('shows only the count when no label fits', async () => {
    const { fit } = setup({ boxWidth: 20 });
    await settle();
    expect(fit.shown.value).toEqual([]);
    expect(fit.hidden.value).toEqual(['a', 'b', 'c']);
  });

  it('fits again when the row widens', async () => {
    const { fit, box, row } = setup({ boxWidth: 150 });
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b']);
    box.clientWidth = 220;
    row.clientWidth = 500;
    resize();
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b', 'c']);
  });

  it('shows all three when the box is exactly as wide as the chips and their gaps', async () => {
    const { fit } = setup({ boxWidth: 214 });
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b', 'c']);
    expect(fit.hidden.value).toEqual([]);
  });

  it('shows two and a count when the box is one pixel too narrow for three', async () => {
    const { fit } = setup({ boxWidth: 213 });
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b']);
    expect(fit.hidden.value).toEqual(['c']);
  });

  it('shows one when two and the count chip do not fit', async () => {
    const { fit } = setup({ boxWidth: 146 });
    await settle();
    expect(fit.shown.value).toEqual(['a']);
    expect(fit.hidden.value).toEqual(['b', 'c']);
  });

  it('ignores a change of height', async () => {
    const { fit, box } = setup({ boxWidth: 150 });
    await settle();
    box.clientWidth = 220;
    const reads = scrollReads;
    resize();
    await settle();
    expect(scrollReads).toBe(reads);
    expect(fit.shown.value).toEqual(['a', 'b']);
  });

  it('disconnects the observer when the scope is disposed', async () => {
    setup({ boxWidth: 150 });
    await settle();
    scope.stop();
    expect(disconnect).toHaveBeenCalled();
  });

  it('stops a refit that is running when the scope is disposed', async () => {
    const { fit, row } = setup({ boxWidth: 150 });
    await settle();
    row.clientWidth = 500;
    resize();
    scope.stop();
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b', 'c']);
  });

  it('lets a refit started while one is running win', async () => {
    const { fit, items, row } = setup({ boxWidth: 150 });
    await settle();
    row.clientWidth = 500;
    resize();
    items.value = ['a', 'b', 'c', 'd'];
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b']);
    expect(fit.hidden.value).toEqual(['c', 'd']);
  });

  it('refits when the items change', async () => {
    const { fit, items } = setup({ boxWidth: 250 });
    await settle();
    items.value = ['a', 'b', 'c', 'd'];
    await settle();
    expect(fit.shown.value).toEqual(['a', 'b', 'c']);
    expect(fit.hidden.value).toEqual(['d']);
  });
});
