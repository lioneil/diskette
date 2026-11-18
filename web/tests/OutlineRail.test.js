// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import OutlineRail from '@/components/document/OutlineRail.vue';

const outline = vi.hoisted(() => ({ value: null }));
vi.mock('@/composables/useOutline.js', () => ({ useOutline: () => outline.value }));

let app;
const host = document.createElement('div');
document.body.append(host);

afterEach(() => app?.unmount());

const mount = () => {
  outline.value = {
    headings: ref([1, 2, 3].map((n) => ({ text: `H${n}`, level: 1 }))),
    groups: ref([{ label: 'Ticket', file: 'a.md', items: [0, 1, 2] }]),
    active: ref(0),
    LEAST: 3,
    go: vi.fn(),
  };
  app = createApp({ render: () => h(OutlineRail) });
  app.mount(host);
  return host.querySelector('.outline-rail-track');
};

describe('OutlineRail', () => {
  it('names the track Outline and marks it as a menu button', () => {
    const track = mount();
    expect(track.getAttribute('aria-label')).toBe('Outline');
    expect(track.getAttribute('aria-haspopup')).toBe('menu');
    expect(track.getAttribute('aria-expanded')).toBe('false');
  });

  it('sets aria-expanded while the menu is open', async () => {
    const track = mount();
    track.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await nextTick();
    expect(track.getAttribute('aria-expanded')).toBe('true');
  });
});
