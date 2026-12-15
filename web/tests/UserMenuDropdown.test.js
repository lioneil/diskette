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
