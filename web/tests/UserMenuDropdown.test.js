// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

let app;
let root;

// Mounts the user menu with the given identity in the meta.
async function mount(me) {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir: '/w', me, team: [] };
  const UserMenuDropdown = (await import('@/components/user-menu/UserMenuDropdown.vue')).default;
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(UserMenuDropdown) });
  app.mount(root);
  await nextTick();
}

describe('UserMenuDropdown', () => {
  afterEach(() => {
    app?.unmount();
    root?.remove();
    document.body.replaceChildren();
  });

  it('names the button and the menu after the identity', async () => {
    await mount({ handle: 'mara', name: 'Mara Quinn' });
    const button = root.querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('User menu, signed in as mara');
    button.click();
    await nextTick();
    await nextTick();
    const menu = document.querySelector('[role="menu"]');
    expect(menu.getAttribute('aria-label')).toBe('Signed in as mara, Mara Quinn');
    expect(menu.textContent).toContain('mara');
    expect(menu.textContent).toContain('Mara Quinn');
  });

  it('names the menu with the handle alone when the name is empty', async () => {
    await mount({ handle: 'mara', name: '' });
    root.querySelector('button').click();
    await nextTick();
    await nextTick();
    expect(document.querySelector('[role="menu"]').getAttribute('aria-label')).toBe('Signed in as mara');
  });

  it('says no identity is set when the meta has none', async () => {
    await mount(null);
    const button = root.querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('User menu');
    button.click();
    await nextTick();
    await nextTick();
    const menu = document.querySelector('[role="menu"]');
    expect(menu.getAttribute('aria-label')).toBe('No identity set');
    expect(menu.textContent).toContain('No identity set');
  });
});
