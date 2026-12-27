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
async function mount(meta, category) {
  vi.resetModules();
  const { useSettingsModal } = await import('@/composables/useSettingsModal.js');
  epics = (await import('@/composables/useBoardEpics.js')).useBoardEpics();
  if (meta) (await import('@/composables/useMeta.js')).useMeta().meta.value = meta;
  const SettingsModal = (await import('@/components/settings/SettingsModal.vue')).default;
  useSettingsModal().open(category);
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(SettingsModal) });
  app.directive('autofocus', {});
  app.mount(root);
  await nextTick();
}

const tab = (title) => [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent.trim() === title);
const section = () => document.querySelector('section[data-component="SettingsSection"]');
const heading = () => section().querySelector('h3').textContent;

describe('SettingsModal categories', () => {
  // About asks the server for the newest version when it is shown.
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', async () => new Response('{}', { status: 200 }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    app?.unmount();
    root?.remove();
    document.body.innerHTML = '';
  });

  it('shows one category at a time, Appearance first', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' });
    const titles = ['Appearance', 'Board', 'Project', 'This board', 'About'];
    expect([...document.querySelectorAll('[role="tab"]')].map((t) => t.textContent.trim())).toEqual(titles);
    expect(heading()).toBe('Appearance');
    for (const title of titles) {
      tab(title).click();
      await nextTick();
      expect(document.querySelectorAll('section[data-component="SettingsSection"]')).toHaveLength(1);
      expect(heading()).toBe(title);
      expect(tab(title).getAttribute('aria-selected')).toBe('true');
    }
  });

  it('opens on a named category', async () => {
    await mount(undefined, 'board');
    expect(heading()).toBe('Board');
    expect(tab('Board').getAttribute('aria-selected')).toBe('true');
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
    await mount(undefined, 'board');
    const cards = section().querySelectorAll('[data-component="SettingsCard"]');
    expect(cards).toHaveLength(1);
    expect(section().querySelector('fieldset')).toBeNull();
    expect(cards[0].querySelector('.card-header-title').textContent).toBe('Epics');
    expect(text(cards[0].querySelector('label.control-selection'))).toContain('Show epics on the board');
    expect(cards[0].querySelector('input[role="switch"]')).not.toBeNull();
  });

  it('describes the switch with its hint', async () => {
    await mount(undefined, 'board');
    const hint = document.getElementById(switchInput().getAttribute('aria-describedby'));
    expect(text(hint)).toBe("Epics show while no sprint is active. The Planning page's Epics card lists every epic.");
  });

  it('names the Tickets page in the hint while sprints are off', async () => {
    await mount({ dir: '/work/a', sprints: false }, 'board');
    const hint = document.getElementById(switchInput().getAttribute('aria-describedby'));
    expect(text(hint)).toBe('The Tickets page lists every epic.');
  });

  it('keeps the Planning page in the hint with sprints on', async () => {
    await mount({ dir: '/work/a', sprints: true }, 'board');
    const hint = document.getElementById(switchInput().getAttribute('aria-describedby'));
    expect(text(hint)).toBe("Epics show while no sprint is active. The Planning page's Epics card lists every epic.");
  });

  it('reads one set of section texts', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' });
    const texts = [];
    for (const title of ['Appearance', 'Board', 'Project', 'This board']) {
      tab(title).click();
      await nextTick();
      texts.push(text(document.querySelector('.settings-section-text')));
    }
    expect(texts).toEqual([
      "Choose the board's colors. System follows your computer's light or dark setting. Retro Light and Retro Dark take their colors from the diskette logo.",
      'Choose which tickets the lanes show.',
      'Kept in .diskette/config.yml with the project.',
      'The board reads these from the project and git while diskette serve runs.',
    ]);
    texts.forEach((t) => expect(t).not.toContain('browser'));
  });

  it('says who you are not yet', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' }, 'details');
    const term = [...document.querySelectorAll('dt')].find((t) => text(t) === 'You are');
    expect(text(term.nextElementSibling)).toBe('Nobody yet, set with diskette whoami');
  });

  const projectLine = () => {
    const term = [...document.querySelectorAll('dt')].find((t) => text(t) === 'Project');
    return text(term.nextElementSibling);
  };

  it('names every key and marks the default', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'DEV', keys: ['DEV', 'ABC'] }, 'details');
    expect(projectLine()).toBe('A, keys DEV (default) and ABC');
  });

  it('names three keys in a list', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'DEV', keys: ['DEV', 'ABC', 'XYZ'] }, 'details');
    expect(projectLine()).toBe('A, keys DEV (default), ABC, and XYZ');
  });

  it('names one key with no default mark', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'DEV', keys: ['DEV'] }, 'details');
    expect(projectLine()).toBe('A, key DEV');
  });

  it('reads the key alone when the meta lists no keys', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' }, 'details');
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
    await mount(undefined, 'board');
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
    await mount({ can_write: false }, 'board');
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

  it('has no Ticket drawer category and no fields radios', async () => {
    await mount(undefined, 'board');
    expect(tab('Ticket drawer')).toBeUndefined();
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

  const sprintsSwitch = () => section().querySelector('input[role="switch"]');

  it('pads the top of a card with no title from its body', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' }, 'details');
    const untitled = section().querySelector('.card-body');
    expect(untitled).toBe(untitled.parentElement.firstElementChild);
    tab('Appearance').click();
    await nextTick();
    const titled = section().querySelector('.card-body');
    expect(titled).not.toBe(titled.parentElement.firstElementChild);
  });

  it('shows the copy', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A' }, 'project');
    expect(text(section().querySelector('.settings-section-text'))).toBe(
      'Kept in .diskette/config.yml with the project.',
    );
    expect(section().querySelector('.card-header-title').textContent).toBe('Sprints');
    expect(text(section().querySelector('label.control-selection'))).toContain('Use sprints');
    const hint = document.getElementById(sprintsSwitch().getAttribute('aria-describedby'));
    expect(text(hint)).toBe('View and manage the sprints for the tickets.');
  });

  it("shows the project's state", async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A', sprints: false, can_write: true }, 'project');
    expect(sprintsSwitch().checked).toBe(false);
    expect(sprintsSwitch().disabled).toBe(false);
  });

  it('is disabled on a read-only board', async () => {
    await mount({ dir: '/work/a', name: 'A', key: 'A', sprints: false, can_write: false }, 'project');
    expect(sprintsSwitch().disabled).toBe(true);
    expect(sprintsSwitch().checked).toBe(false);
  });

  it('saves the choice when the switch is toggled', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ sprints: false }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await mount({ dir: '/work/a', name: 'A', key: 'A', sprints: true, can_write: true }, 'project');
    sprintsSwitch().click();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/settings');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toEqual({ sprints: false });
    expect(sprintsSwitch().checked).toBe(false);
  });
});
