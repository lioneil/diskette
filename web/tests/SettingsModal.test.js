// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let app;
let root;
let done;
let fields;

// Mounts the open modal with fresh modules, since the Done column setting is read when they load.
async function mount() {
  vi.resetModules();
  const { useSettingsModal } = await import('@/composables/useSettingsModal.js');
  done = (await import('@/composables/useDoneWindow.js')).useDoneWindow();
  fields = (await import('@/composables/useFieldsLayout.js')).useFieldsLayout();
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

describe('SettingsModal Ticket drawer section', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  const drawerSection = () =>
    [...document.querySelectorAll('section[data-component="SettingsSection"]')].find(
      (s) => s.querySelector('h3')?.textContent === 'Ticket drawer',
    );
  const drawerRadio = (label) =>
    [...drawerSection().querySelectorAll('label.control-selection')]
      .find((l) => l.textContent.trim().startsWith(label))
      .querySelector('input');

  it('follows Board and describes the Fields choice', async () => {
    await mount();
    const sections = [...document.querySelectorAll('section[data-component="SettingsSection"]')];
    expect(sections[2]).toBe(drawerSection());
    expect(drawerSection().querySelector('.settings-section-text').textContent.replace(/\s+/g, ' ').trim()).toBe(
      "Where a ticket's fields are shown in a wide drawer. Remembered in this browser.",
    );
    expect(drawerSection().querySelector('legend').textContent).toBe('Fields');
    expect(drawerRadio('Wrapped in the description').checked).toBe(true);
    expect(drawerRadio('In a side pane').checked).toBe(false);
    const hintId = drawerRadio('In a side pane').getAttribute('aria-describedby');
    expect(document.getElementById(hintId).textContent.trim()).toBe(
      'Below 680 px the fields run across under the title.',
    );
  });

  it('sets the shared choice to pane when In a side pane is chosen', async () => {
    await mount();
    const pane = drawerRadio('In a side pane');
    pane.checked = true;
    pane.dispatchEvent(new Event('change'));
    await nextTick();
    expect(fields.setting.value).toBe('pane');
    expect(localStorage.getItem('diskette.drawer.fields')).toBe('pane');
  });
});
