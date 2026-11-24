// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let app;
let root;
let done;
let epics;

// Mounts the open modal with fresh modules, since the Done column setting is read when they load.
async function mount(meta) {
  vi.resetModules();
  const { useSettingsModal } = await import('@/composables/useSettingsModal.js');
  done = (await import('@/composables/useDoneWindow.js')).useDoneWindow();
  epics = (await import('@/composables/useBoardEpics.js')).useBoardEpics();
  if (meta) (await import('@/composables/useMeta.js')).useMeta().meta.value = meta;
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

const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const switchInput = () => document.querySelector('input[role="switch"]');

describe('SettingsModal Epics card and copy', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  it('shows the Epics card after the Done column card', async () => {
    await mount();
    const cards = section().querySelectorAll('[data-component="SettingsCard"]');
    expect(cards).toHaveLength(2);
    expect(cards[0].querySelector('fieldset')).not.toBeNull();
    expect(cards[1].querySelector('.settings-card-title').textContent).toBe('Epics');
    expect(text(cards[1].querySelector('label.control-selection'))).toContain('Show epics on the board');
    expect(cards[1].querySelector('input[role="switch"]')).not.toBeNull();
  });

  it('describes the switch with its hint', async () => {
    await mount();
    const hint = document.getElementById(switchInput().getAttribute('aria-describedby'));
    expect(text(hint)).toBe("The Planning page's Epics card lists every epic.");
  });

  it('names the Tickets page in the hint while sprints are off', async () => {
    await mount({ dir: '/work/a', sprints: false });
    const hint = document.getElementById(switchInput().getAttribute('aria-describedby'));
    expect(text(hint)).toBe('The Tickets page lists every epic.');
  });

  it('keeps the Planning page in the hint with sprints on', async () => {
    await mount({ dir: '/work/a', sprints: true });
    const hint = document.getElementById(switchInput().getAttribute('aria-describedby'));
    expect(text(hint)).toBe("The Planning page's Epics card lists every epic.");
  });

  it('reads one set of section texts', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' });
    const texts = [...document.querySelectorAll('.settings-section-text')].map(text);
    expect(texts).toEqual([
      "Choose the board's colors. System follows your computer's light or dark setting.",
      'Choose which tickets the lanes show.',
      'Kept in .diskette/config.yml with the project.',
      'The board reads these when diskette serve starts.',
    ]);
    texts.forEach((t) => expect(t).not.toContain('browser'));
  });

  it('says who you are not yet', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' });
    const term = [...document.querySelectorAll('dt')].find((t) => text(t) === 'You are');
    expect(text(term.nextElementSibling)).toBe('Nobody yet, set with diskette whoami');
  });

  const projectLine = () => {
    const term = [...document.querySelectorAll('dt')].find((t) => text(t) === 'Project');
    return text(term.nextElementSibling);
  };

  it('names every key and marks the default', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'DEV', keys: ['DEV', 'ABC'] });
    expect(projectLine()).toBe('A, keys DEV (default) and ABC');
  });

  it('names three keys in a list', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'DEV', keys: ['DEV', 'ABC', 'XYZ'] });
    expect(projectLine()).toBe('A, keys DEV (default), ABC, and XYZ');
  });

  it('names one key with no default mark', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'DEV', keys: ['DEV'] });
    expect(projectLine()).toBe('A, key DEV');
  });

  it('reads the key alone when the meta lists no keys', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' });
    expect(projectLine()).toBe('A, key A');
  });

  it('names the theme buttons by the Theme title', async () => {
    await mount();
    const group = document.querySelector('.button-group');
    const title = document.getElementById(group.getAttribute('aria-labelledby'));
    expect(title.classList.contains('settings-card-title')).toBe(true);
    expect(title.textContent).toBe('Theme');
  });

  it('turns epics on and off from the switch', async () => {
    await mount();
    switchInput().click();
    await nextTick();
    expect(epics.isShowingEpics.value).toBe(true);
    expect(localStorage.getItem('diskette.board.epics')).toBe('true');
    switchInput().click();
    await nextTick();
    expect(epics.isShowingEpics.value).toBe(false);
    expect(localStorage.getItem('diskette.board.epics')).toBe('false');
  });

  it('shows the switch on a read-only board', async () => {
    await mount({ can_write: false });
    expect(switchInput()).not.toBeNull();
    expect(switchInput().disabled).toBe(false);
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

describe('SettingsModal Project section', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.unstubAllGlobals();
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  const sections = () => [...document.querySelectorAll('section[data-component="SettingsSection"]')];
  const project = () => sections().find((s) => s.querySelector('h3')?.textContent === 'Project');
  const sprintsSwitch = () => project().querySelector('input[role="switch"]');

  it('orders the sections Appearance, Board, Project, This board', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' });
    expect(sections().map((s) => s.querySelector('h3').textContent)).toEqual([
      'Appearance',
      'Board',
      'Project',
      'This board',
    ]);
  });

  it('shows the copy', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' });
    expect(text(project().querySelector('.settings-section-text'))).toBe(
      'Kept in .diskette/config.yml with the project.',
    );
    expect(project().querySelector('.settings-card-title').textContent).toBe('Sprints');
    expect(text(project().querySelector('label.control-selection'))).toContain('Use sprints');
    const hint = document.getElementById(sprintsSwitch().getAttribute('aria-describedby'));
    expect(text(hint)).toBe('View and manage the sprints for the tickets.');
  });

  it("shows the project's state", async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A', sprints: false, can_write: true });
    expect(sprintsSwitch().checked).toBe(false);
    expect(sprintsSwitch().disabled).toBe(false);
  });

  it('is disabled on a read-only board', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A', sprints: false, can_write: false });
    expect(sprintsSwitch().disabled).toBe(true);
    expect(sprintsSwitch().checked).toBe(false);
  });

  it('saves the choice when the switch is toggled', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ sprints: false }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await mount({ dir: '/work/a', name: 'A', key: 'A', sprints: true, can_write: true });
    sprintsSwitch().click();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/settings');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toEqual({ sprints: false });
    expect(sprintsSwitch().checked).toBe(false);
  });
});

describe('SettingsModal with sprints off', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  it('leaves the Done column choice out while sprints are off', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A', sprints: false });
    expect(text(section())).not.toContain('Done column');
    expect(text(section())).toContain('Show epics on the board');
    app.unmount();
    root.remove();
    document.body.innerHTML = '';
    await mount({ dir: '/work/a', name: 'A', key: 'A', sprints: true });
    expect(text(section())).toContain('Done column');
  });
});
