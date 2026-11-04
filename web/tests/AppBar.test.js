// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const stub = (name, tag = 'i') => ({ default: { render: () => h(tag, { class: name }) } });
vi.mock('@/components/shells/ReadOnlyBadge.vue', () => stub('stub-read-only'));
vi.mock('@/components/shells/SprintChip.vue', () => stub('stub-sprint'));
vi.mock('@/components/shells/LiveStatus.vue', () => stub('stub-live'));

vi.mock('@/composables/useSidebar.js', () => ({ useSidebar: () => ({ shown: ref(true), toggle: () => {} }) }));

let app;
let root;

// Mounts a fresh bar with the slots and returns its header element.
async function mount(slots) {
  vi.resetModules();
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  const AppBar = (await import('@/components/shells/AppBar.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(AppBar, null, slots) });
  app.mount(root);
  await nextTick();
  return root.querySelector('header.dk-bar');
}

const index = (header, selector) => [...header.children].indexOf(header.querySelector(selector));

beforeEach(() => localStorage.clear());
afterEach(() => {
  app?.unmount();
  root?.remove();
});

describe('AppBar', () => {
  it('draws the search slot between the start and end clusters', async () => {
    const header = await mount({ search: () => h('i', { class: 'probe-search' }) });
    const probe = header.querySelector(':scope > .probe-search');
    expect(probe).not.toBeNull();
    expect(index(header, '.probe-search')).toBeGreaterThan(index(header, '.dk-bar-start'));
    expect(index(header, '.probe-search')).toBeLessThan(index(header, '.dk-bar-end'));
  });

  it('draws the actions slot last in the end cluster', async () => {
    const header = await mount({ actions: () => h('i', { class: 'probe-actions' }) });
    const end = header.querySelector('.dk-bar-end');
    expect(end.lastElementChild.classList.contains('probe-actions')).toBe(true);
    expect(end.children.length).toBeGreaterThan(1);
    expect(end.lastElementChild.previousElementSibling.classList.contains('stub-live')).toBe(true);
  });

  it('draws no domain trigger when the slots are empty', async () => {
    const header = await mount();
    const end = header.querySelector('.dk-bar-end');
    expect(end.lastElementChild.classList.contains('stub-live')).toBe(true);
    expect(header.querySelector('button[aria-label="Settings"], button[aria-label="Keyboard shortcuts"]')).toBeNull();
  });
});
