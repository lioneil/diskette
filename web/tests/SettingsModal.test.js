// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let app;
let root;
let done;

// Mounts the open modal with fresh modules, since the Done column setting is read when they load.
async function mount() {
  vi.resetModules();
  const { useSettingsModal } = await import('@/composables/useSettingsModal.js');
  done = (await import('@/composables/useDoneWindow.js')).useDoneWindow();
  const SettingsModal = (await import('@/components/settings/SettingsModal.vue')).default;
  useSettingsModal().open();
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(SettingsModal) });
  app.directive('autofocus', {});
  app.mount(root);
  await nextTick();
}

const section = () =>
  [...document.querySelectorAll('section[data-component="SettingsSection"]')].find(
    (s) => s.querySelector('h3')?.textContent === 'Board',
  );
const radio = (label) =>
  [...section().querySelectorAll('label.control-selection')]
    .find((l) => l.textContent.trim() === label)
    .querySelector('input');

describe('SettingsModal Board section', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  it('follows Appearance and describes the Done column choice', async () => {
    await mount();
    const sections = [...document.querySelectorAll('section[data-component="SettingsSection"]')];
    expect(sections[0].querySelector('h3').textContent).toBe('Appearance');
    expect(sections[1]).toBe(section());
    expect(section().querySelector('.settings-section-text').textContent.replace(/\s+/g, ' ').trim()).toBe(
      'Which tickets the Done column shows. Remembered in this browser. The button at the foot of the column shows the rest.',
    );
    expect(section().querySelector('legend').textContent).toBe('Done column');
  });

  it('holds the two radios in one group with the sprint hint described', async () => {
    await mount();
    const sprint = radio('Active sprint');
    const days = radio('Last 14 days');
    expect(section().querySelector('fieldset legend')).not.toBeNull();
    expect(sprint.checked).toBe(true);
    expect(days.checked).toBe(false);
    expect(sprint.name).toBe(days.name);
    const hint = document.getElementById(sprint.getAttribute('aria-describedby'));
    expect(hint.tagName).toBe('P');
    expect(hint.textContent.trim()).toBe('Falls back to the last 14 days when no sprint is active.');
  });

  it('sets the setting when Last 14 days is chosen', async () => {
    await mount();
    const days = radio('Last 14 days');
    days.checked = true;
    days.dispatchEvent(new Event('change'));
    await nextTick();
    expect(done.setting.value).toBe('days');
    expect(days.checked).toBe(true);
    expect(radio('Active sprint').checked).toBe(false);
  });
});

describe('SettingsModal without a fields choice', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  it('has no Ticket drawer section and no fields radios', async () => {
    await mount();
    const titles = [...document.querySelectorAll('section[data-component="SettingsSection"] h3')].map(
      (h) => h.textContent,
    );
    expect(titles).not.toContain('Ticket drawer');
    const labels = [...document.querySelectorAll('label.control-selection')].map((l) => l.textContent.trim());
    expect(labels).not.toContain('Wrapped in the description');
    expect(labels).not.toContain('In a side pane');
  });
});
