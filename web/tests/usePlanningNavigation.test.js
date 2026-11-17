// @vitest-environment happy-dom
import { effectScope, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const route = await vi.hoisted(async () => {
  const { reactive } = await import('vue');
  return reactive({ path: '/planning', params: { code: '' }, query: {} });
});
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push: () => {} }) }));

const columns = [{ name: 'backlog' }];
const ticket = (code, sprint) => ({ code, title: code, column: 'backlog', type: 'task', priority: 'Medium', sprint });

let scope;

async function load() {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns };
  useSprints().sprints.value = [{ code: 'SPRINT-0002', state: 'active' }];
  useSprints().isLoaded.value = true;
  useBoard().tickets.value = [ticket('DEV-0009', 'SPRINT-0002'), ticket('DEV-0010', 'SPRINT-0002')];
  await nextTick();
  document.body.innerHTML = `
    <div data-planning-row><button data-row="DEV-0009" data-list="main" tabindex="-1"></button><button data-actions="DEV-0009"></button></div>
    <div data-planning-row><button data-row="DEV-0010" data-list="main" tabindex="0"></button><button data-actions="DEV-0010"></button></div>`;
  const { usePlanningNavigation } = await import('@/composables/usePlanningNavigation.js');
  scope = effectScope();
  return scope.run(() => usePlanningNavigation());
}

const row = (code) => document.querySelector(`[data-row="${code}"]`);
const key = (target, name, extra = {}) => ({ target, key: name, preventDefault: vi.fn(), ...extra });

const showTickets = async (...codes) => {
  for (const c of codes) {
    route.params = { code: c };
    await nextTick();
  }
  route.params = { code: '' };
  await nextTick();
  await nextTick();
};

describe('Planning navigation', () => {
  beforeEach(() => {
    route.params = { code: '' };
  });

  afterEach(() => {
    scope?.stop();
  });

  it('moves focus to the next row with the arrow keys', async () => {
    const { onKeydown } = await load();
    const e = key(row('DEV-0009'), 'ArrowDown');
    onKeydown(e);
    expect(document.activeElement).toBe(row('DEV-0010'));
    expect(e.preventDefault).toHaveBeenCalled();
  });

  it('leaves a key alone outside a row or with a modifier held', async () => {
    const { onKeydown } = await load();
    const outside = key(document.body, 'ArrowDown');
    onKeydown(outside);
    expect(outside.preventDefault).not.toHaveBeenCalled();
    const held = key(row('DEV-0009'), 'ArrowDown', { altKey: true });
    onKeydown(held);
    expect(held.preventDefault).not.toHaveBeenCalled();
  });

  it('remembers the focused row as the Tab stop of its list', async () => {
    const { onFocusin } = await load();
    onFocusin({ target: row('DEV-0010') });
    const { usePlanningRows } = await import('@/composables/usePlanningRows.js');
    expect(usePlanningRows().isTabbable('main', 'DEV-0010')).toBe(true);
  });

  it('remembers the row whose actions button has focus', async () => {
    const { onFocusin } = await load();
    onFocusin({ target: document.querySelector('[data-actions="DEV-0010"]') });
    const { usePlanningRows } = await import('@/composables/usePlanningRows.js');
    expect(usePlanningRows().isTabbable('main', 'DEV-0010')).toBe(true);
  });

  it('leaves the arrow keys alone on an actions button', async () => {
    const { onKeydown } = await load();
    const e = key(document.querySelector('[data-actions="DEV-0009"]'), 'ArrowDown');
    onKeydown(e);
    expect(e.preventDefault).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(row('DEV-0010'));
  });

  it('returns focus to the row of a ticket whose drawer closes', async () => {
    await load();
    route.params = { code: 'DEV-0010' };
    await nextTick();
    route.params = { code: '' };
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(row('DEV-0010'));
  });

  it('returns focus to the row the drawer opened on when it closes on a ticket with no row', async () => {
    await load();
    await showTickets('DEV-0009', 'DEV-0099');
    expect(document.activeElement).toBe(row('DEV-0009'));
  });

  it('returns focus to the row that takes Tab when neither the shown nor the opened ticket has a row', async () => {
    await load();
    await showTickets('DEV-0098', 'DEV-0099');
    expect(document.activeElement).toBe(row('DEV-0010'));
  });

  it('returns focus to the row of a ticket that was already open when the page mounted', async () => {
    route.params = { code: 'DEV-0009' };
    await load();
    await showTickets('DEV-0099');
    expect(document.activeElement).toBe(row('DEV-0009'));
  });
});

describe('Planning navigation focus after a ticket opened from the Epics card', () => {
  beforeEach(() => {
    route.params = { code: '' };
  });

  afterEach(() => {
    scope?.stop();
  });

  const addEpic = (code) => {
    document.body.insertAdjacentHTML('beforeend', `<div data-epic="${code}" tabindex="-1"></div>`);
  };
  const addEpicsButton = () => {
    document.body.insertAdjacentHTML('beforeend', '<button data-epics-button></button>');
  };
  const opener = async () => (await import('@/composables/usePlanningEpicsNavigation.js')).usePlanningEpicsNavigation();
  const epicButton = (code) => document.querySelector(`[data-epic="${code}"]`);

  it("returns focus to the epic's button when the drawer opened from the card closes", async () => {
    await load();
    addEpic('DEV-0010');
    (await opener()).rememberOpener('DEV-0010', 'card');
    await showTickets('DEV-0010');
    expect(document.activeElement).toBe(epicButton('DEV-0010'));
  });

  it('returns focus to the row when the drawer opened from a row closes', async () => {
    await load();
    addEpic('DEV-0010');
    await showTickets('DEV-0010');
    expect(document.activeElement).toBe(row('DEV-0010'));
  });

  it("falls back to the row when the opener's button is gone", async () => {
    await load();
    (await opener()).rememberOpener('DEV-0010', 'card');
    await showTickets('DEV-0010');
    expect(document.activeElement).toBe(row('DEV-0010'));
  });

  it('forgets the opener after one close', async () => {
    await load();
    addEpic('DEV-0010');
    (await opener()).rememberOpener('DEV-0010', 'card');
    await showTickets('DEV-0010');
    await showTickets('DEV-0010');
    expect(document.activeElement).toBe(row('DEV-0010'));
  });

  it("returns focus to the Epics button when the drawer opened from a sheet's line closes", async () => {
    await load();
    addEpicsButton();
    (await opener()).rememberOpener('DEV-0010', 'sheet');
    await showTickets('DEV-0010');
    expect(document.activeElement).toBe(document.querySelector('[data-epics-button]'));
  });

  it("returns focus to the epic's button when a drawer with no opener closes on an epic that has no row", async () => {
    await load();
    addEpic('DEV-0050');
    Object.defineProperty(epicButton('DEV-0050'), 'offsetParent', { value: document.body });
    await showTickets('DEV-0050');
    expect(document.activeElement).toBe(epicButton('DEV-0050'));
  });

  it('ignores an opener remembered for another ticket', async () => {
    await load();
    addEpic('DEV-0009');
    (await opener()).rememberOpener('DEV-0009', 'card');
    await showTickets('DEV-0010');
    expect(document.activeElement).toBe(row('DEV-0010'));
  });

  it('falls back to the row when the Epics button cannot take focus', async () => {
    await load();
    addEpicsButton();
    document.querySelector('[data-epics-button]').focus = () => {};
    (await opener()).rememberOpener('DEV-0010', 'sheet');
    await showTickets('DEV-0010');
    expect(document.activeElement).toBe(row('DEV-0010'));
  });

  it('skips an epic button that is not laid out', async () => {
    await load();
    addEpic('DEV-0010');
    addEpic('DEV-0010');
    const [hidden, shown] = document.querySelectorAll('[data-epic="DEV-0010"]');
    Object.defineProperty(hidden, 'offsetParent', { value: null });
    Object.defineProperty(shown, 'offsetParent', { value: document.body });
    (await opener()).rememberOpener('DEV-0010', 'card');
    await showTickets('DEV-0010');
    expect(document.activeElement).toBe(shown);
  });
});
