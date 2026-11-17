// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

let app;
let root;

// Mounts a heading with the modules freshly loaded.
async function mount(props = {}, onToggle = () => {}) {
  vi.resetModules();
  const SectionHeader = (await import('@/components/ticket/SectionHeader.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({
    render: () =>
      h(
        SectionHeader,
        { title: 'Links', count: 3, controls: 'drawer-section-links', onToggle, ...props },
        { actions: () => h('button', { id: 'add', type: 'button' }, 'Add') },
      ),
  });
  app.mount(root);
  await nextTick();
}

describe('SectionHeader', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
  });

  it('holds the chevron, the title and the count in one button', async () => {
    await mount();
    const toggle = root.querySelector('h5 button[aria-expanded]');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-controls')).toBe('drawer-section-links');
    expect(toggle.querySelector('svg')).not.toBeNull();
    expect(toggle.textContent.replace(/\s+/g, ' ').trim()).toBe('Links 3');
    expect(toggle.closest('h5')).not.toBeNull();
  });

  it('reads collapsed as aria-expanded false', async () => {
    await mount({ collapsed: true });
    expect(root.querySelector('button[aria-controls]').getAttribute('aria-expanded')).toBe('false');
  });

  it('sends toggle when the button is pressed', async () => {
    const onToggle = vi.fn();
    await mount({}, onToggle);
    root.querySelector('button[aria-controls]').click();
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('keeps the actions beside the button, not inside it', async () => {
    await mount();
    const toggle = root.querySelector('button[aria-controls]');
    const add = root.querySelector('#add');
    expect(toggle.contains(add)).toBe(false);
    expect(add.closest('h5')).toBe(toggle.closest('h5'));
  });
});
