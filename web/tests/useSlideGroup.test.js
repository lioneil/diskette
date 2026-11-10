// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSlideGroup } from '@/composables/useSlideGroup.js';

let app;

// Mounts a host that reads the scroller's edges, and returns the scroller and the edge refs.
function setup({ scrollLeft = 0, clientWidth = 120, scrollWidth = 300, mounted = true } = {}) {
  const el = document.createElement('div');
  el.appendChild(document.createElement('span'));
  const size = { scrollLeft, clientWidth, scrollWidth };
  for (const name of Object.keys(size)) {
    Object.defineProperty(el, name, { configurable: true, get: () => size[name] });
  }
  const scroller = ref(null);
  let edges;
  app = createApp({
    setup() {
      edges = useSlideGroup(scroller);
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
  if (mounted) scroller.value = el;
  return { el, size, edges, scroller };
}

const scrollTo = async (el, size, left) => {
  size.scrollLeft = left;
  el.dispatchEvent(new Event('scroll'));
  await nextTick();
};

afterEach(() => {
  app?.unmount();
  vi.unstubAllGlobals();
});

describe('useSlideGroup', () => {
  it('starts false before a scroller mounts', () => {
    const { edges } = setup({ mounted: false });
    expect(edges.moreStart.value).toBe(false);
    expect(edges.moreEnd.value).toBe(false);
  });

  it('reads more at the end only, at the start', async () => {
    const { edges } = setup();
    await nextTick();
    expect(edges.moreStart.value).toBe(false);
    expect(edges.moreEnd.value).toBe(true);
  });

  it('reads more on both sides in the middle', async () => {
    const { el, size, edges } = setup();
    await nextTick();
    await scrollTo(el, size, 60);
    expect(edges.moreStart.value).toBe(true);
    expect(edges.moreEnd.value).toBe(true);
  });

  it('reads a scroller 1 px short of its end as at the end', async () => {
    const { el, size, edges } = setup();
    await nextTick();
    await scrollTo(el, size, 179.4);
    expect(edges.moreStart.value).toBe(true);
    expect(edges.moreEnd.value).toBe(false);
  });

  it('reads no more on either side when the content fits', async () => {
    const { edges } = setup({ scrollWidth: 120 });
    await nextTick();
    expect(edges.moreStart.value).toBe(false);
    expect(edges.moreEnd.value).toBe(false);
  });

  it('stops listening when the scope is disposed', async () => {
    const { el, size, edges } = setup();
    await nextTick();
    app.unmount();
    await scrollTo(el, size, 60);
    expect(edges.moreStart.value).toBe(false);
  });
});
