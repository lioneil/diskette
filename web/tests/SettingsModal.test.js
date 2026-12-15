// @vitest-environment happy-dom
import { createApp, h, nextTick, render } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import IconMonitor from '@/components/icons/IconMonitor.vue';
import IconMoon from '@/components/icons/IconMoon.vue';
import IconSave from '@/components/icons/IconSave.vue';
import IconSun from '@/components/icons/IconSun.vue';

let app;
let root;
let epics;

// Mounts the open modal with fresh modules, since the modal's state is read when they load.
async function mount(meta) {
  vi.resetModules();
  const { useSettingsModal } = await import('@/composables/useSettingsModal.js');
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

describe('SettingsModal Board section', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  it('follows Appearance', async () => {
    await mount();
    const sections = [...document.querySelectorAll('section[data-component="SettingsSection"]')];
    expect(sections[0].querySelector('h3').textContent).toBe('Appearance');
    expect(sections[1]).toBe(section());
  });
});

const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const switchInput = () => document.querySelector('input[role="switch"]');

describe('SettingsModal Epics card and copy', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    delete document.documentElement.dataset.theme;
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  it('holds only the Epics card in the Board section', async () => {
    await mount();
    const cards = section().querySelectorAll('[data-component="SettingsCard"]');
    expect(cards).toHaveLength(1);
    expect(section().querySelector('fieldset')).toBeNull();
    expect(cards[0].querySelector('.card-header-title').textContent).toBe('Epics');
    expect(text(cards[0].querySelector('label.control-selection'))).toContain('Show epics on the board');
    expect(cards[0].querySelector('input[role="switch"]')).not.toBeNull();
  });

  it('describes the switch with its hint', async () => {
    await mount();
    const hint = document.getElementById(switchInput().getAttribute('aria-describedby'));
    expect(text(hint)).toBe("Epics show while no sprint is active. The Planning page's Epics card lists every epic.");
  });

  it('names the Tickets page in the hint while sprints are off', async () => {
    await mount({ dir: '/work/a', sprints: false });
    const hint = document.getElementById(switchInput().getAttribute('aria-describedby'));
    expect(text(hint)).toBe('The Tickets page lists every epic.');
  });

  it('keeps the Planning page in the hint with sprints on', async () => {
    await mount({ dir: '/work/a', sprints: true });
    const hint = document.getElementById(switchInput().getAttribute('aria-describedby'));
    expect(text(hint)).toBe("Epics show while no sprint is active. The Planning page's Epics card lists every epic.");
  });

  it('reads one set of section texts', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' });
    const texts = [...document.querySelectorAll('.settings-section-text')].map(text);
    expect(texts).toEqual([
      "Choose the board's colors. System follows your computer's light or dark setting. Retro Light and Retro Dark take their colors from the diskette logo.",
      'Choose which tickets the lanes show.',
      'Kept in .diskette/config.yml with the project.',
      'The board reads these from the project and git while diskette serve runs.',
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

  const themeButton = () => document.querySelector('.select-button-button');
  const themeRows = () => [...document.querySelectorAll('[role="menuitemradio"]')];
  const iconMarkup = (icon) => {
    const host = document.createElement('div');
    render(h(icon), host);
    const markup = host.querySelector('svg').innerHTML;
    render(null, host);
    return markup;
  };
  const openMenu = async () => {
    themeButton().click();
    await new Promise((resolve) => setTimeout(resolve));
  };

  it('names the theme dropdown by the Theme title and its value', async () => {
    await mount();
    const names = themeButton().getAttribute('aria-labelledby').split(' ');
    const title = document.getElementById(names[0]);
    expect(title.classList.contains('card-header')).toBe(true);
    expect(title.textContent).toBe('Theme');
    expect(document.getElementById(names[1])).toBe(themeButton());
    expect(document.querySelectorAll('.control-label')).toHaveLength(0);
  });

  it('offers the five themes in order, each with its icon', async () => {
    await mount();
    await openMenu();
    expect(themeRows().map(text)).toEqual(['System', 'Light', 'Dark', 'Retro Light', 'Retro Dark']);
    expect(themeRows().map((row) => row.querySelector('svg').innerHTML)).toEqual(
      [IconMonitor, IconSun, IconMoon, IconSave, IconSave].map(iconMarkup),
    );
  });

  it('shows the saved retro theme in the closed button and checks it in the menu', async () => {
    localStorage.setItem('diskette.theme', 'retro-dark');
    await mount();
    expect(text(themeButton())).toBe('Retro Dark');
    expect(themeButton().querySelector('svg').innerHTML).toBe(iconMarkup(IconSave));
    await openMenu();
    const checked = themeRows().filter((row) => row.getAttribute('aria-checked') === 'true');
    expect(checked.map(text)).toEqual(['Retro Dark']);
  });

  it('saves and applies a retro choice from the menu', async () => {
    await mount();
    await openMenu();
    themeRows()
      .find((row) => text(row) === 'Retro Light')
      .click();
    await nextTick();
    expect(localStorage.getItem('diskette.theme')).toBe('retro-light');
    expect(document.documentElement.dataset.theme).toBe('retro-light');
    expect(text(themeButton())).toBe('Retro Light');
  });

  it('applies a theme the arrow keys step to', async () => {
    await mount();
    themeButton().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await nextTick();
    expect(localStorage.getItem('diskette.theme')).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('returns to the system choice from the menu', async () => {
    await mount();
    await openMenu();
    themeRows()
      .find((row) => text(row) === 'Retro Light')
      .click();
    await nextTick();
    await openMenu();
    themeRows()
      .find((row) => text(row) === 'System')
      .click();
    await nextTick();
    expect(localStorage.getItem('diskette.theme')).toBeNull();
    expect(document.documentElement.dataset.theme).toBeUndefined();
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

  it('pads the top of a card with no title from its body', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' });
    const bodyOf = (name) =>
      sections()
        .find((s) => s.querySelector('h3')?.textContent === name)
        .querySelector('.card-body');
    const untitled = bodyOf('This board');
    expect(untitled).toBe(untitled.parentElement.firstElementChild);
    const titled = bodyOf('Appearance');
    expect(titled).not.toBe(titled.parentElement.firstElementChild);
  });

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
    expect(project().querySelector('.card-header-title').textContent).toBe('Sprints');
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
