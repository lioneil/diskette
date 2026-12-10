// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { route, push } = vi.hoisted(() => ({ route: { path: '/board', params: {}, query: {} }, push: vi.fn() }));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));
vi.mock('@/api/sprints.js', () => ({ listSprints: () => Promise.resolve([]) }));
vi.mock('@/api/tickets.js', () => ({ listTickets: () => Promise.resolve([]) }));
vi.mock('@/api/meta.js', () => ({ getMeta: () => Promise.resolve({}) }));

let app;

// Mounts the app-wide key handler, and returns the overlay state so a test can open a dialog.
async function mount({ canWrite = true, path = '/board', sprints = true } = {}) {
  vi.resetModules();
  route.path = path;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir: '/w', columns: [{ name: 'backlog' }], team: [], can_write: canWrite, sprints };
  const { useShortcuts } = await import('@/composables/useShortcuts.js');
  app = createApp({
    setup() {
      useShortcuts();
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
  const overlay = (await import('@/composables/useOverlay.js')).useOverlay();
  return Object.assign(overlay, { meta: useMeta().meta });
}

const press = (name, mods = {}, target = document.body) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...mods }));

describe('the go sequences', () => {
  beforeEach(() => {
    push.mockReset();
    vi.useFakeTimers();
    document.body.innerHTML = '';
  });
  afterEach(() => {
    app?.unmount();
    vi.useRealTimers();
  });

  it('opens Planning with G then P and the board with G then B', async () => {
    await mount();
    press('g');
    press('p');
    expect(push).toHaveBeenLastCalledWith('/planning');
    press('g');
    press('b');
    expect(push).toHaveBeenLastCalledWith('/board');
  });

  it('does not open Planning on G then P while sprints are off, and opens it again once they are on', async () => {
    const { meta } = await mount({ sprints: false });
    press('g');
    press('p');
    expect(push).not.toHaveBeenCalled();
    press('g');
    press('b');
    expect(push).toHaveBeenLastCalledWith('/board');
    push.mockReset();
    meta.value.sprints = true;
    press('g');
    press('p');
    expect(push).toHaveBeenCalledWith('/planning');
  });

  it('prevents the P after G while sprints are off, so no other listener acts on it, and leaves it free with sprints on', async () => {
    const { meta } = await mount({ sprints: false });
    const seen = [];
    const record = (e) => seen.push(e.defaultPrevented);
    document.addEventListener('keydown', record);
    press('g');
    press('p');
    expect(seen.at(-1)).toBe(true);
    press('p');
    expect(seen.at(-1)).toBe(false);
    meta.value.sprints = true;
    press('g');
    press('p');
    expect(seen.at(-1)).toBe(true);
    expect(push).toHaveBeenCalledWith('/planning');
    document.removeEventListener('keydown', record);
  });

  it('opens Tickets on G then T', async () => {
    await mount();
    press('g');
    press('t');
    expect(push).toHaveBeenLastCalledWith('/tickets');
  });

  it('stops reacting to keys after the component unmounts', async () => {
    await mount();
    press('g');
    press('p');
    expect(push).toHaveBeenCalledTimes(1);
    app.unmount();
    press('g');
    press('b');
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('does nothing for G S, G L, a lone P, or a second key after 1500 ms', async () => {
    await mount();
    press('g');
    press('s');
    press('g');
    press('l');
    press('p');
    press('g');
    vi.advanceTimersByTime(1600);
    press('p');
    expect(push).not.toHaveBeenCalled();
  });

  it('does nothing while typing, with a modifier held or with a dialog open', async () => {
    const overlay = await mount();
    const field = document.body.appendChild(document.createElement('input'));
    press('g', {}, field);
    press('p', {}, field);
    press('g', { ctrlKey: true });
    press('p', { ctrlKey: true });
    document.body.innerHTML = '';
    overlay.open('settings');
    press('g');
    press('p');
    expect(push).not.toHaveBeenCalled();
  });
});

describe('the go sequences with a popover open', () => {
  afterEach(() => {
    app?.unmount();
    document.body.innerHTML = '';
  });

  it('does nothing for G P while only a menu is open', async () => {
    push.mockReset();
    await mount();
    const menu = document.body.appendChild(document.createElement('div'));
    menu.dataset.popover = 'menu';
    press('g');
    press('p');
    expect(push).not.toHaveBeenCalled();
  });
});

describe('N on the Planning page', () => {
  afterEach(() => app?.unmount());

  it('opens the plan dialog for a writer', async () => {
    const overlay = await mount({ path: '/planning' });
    press('n');
    expect(overlay.active.value).toBe('sprint');
  });

  it('does not plan a sprint on N while sprints are off', async () => {
    const overlay = await mount({ path: '/planning', sprints: false });
    press('n');
    expect(overlay.active.value).toBeNull();
  });

  it('does nothing on the board, or for a viewer without write access', async () => {
    const board = await mount({ path: '/board' });
    press('n');
    expect(board.active.value).toBeNull();
    app.unmount();
    const reader = await mount({ path: '/planning', canWrite: false });
    press('n');
    expect(reader.active.value).toBeNull();
  });
});

describe('Shift+N on the Planning page', () => {
  afterEach(() => {
    app?.unmount();
    document.body.innerHTML = '';
  });

  it('opens New epic with Shift+N on the Planning page', async () => {
    const overlay = await mount({ path: '/planning' });
    press('N', { shiftKey: true });
    expect(overlay.active.value).toBe('new-ticket');
    const { useNewTicketModal } = await import('@/composables/useNewTicketModal.js');
    expect(useNewTicketModal().title.value).toBe('New epic');
  });

  it('leaves Shift+N alone while a menu, a dialog or a field takes keys', async () => {
    const overlay = await mount({ path: '/planning' });
    const menu = document.body.appendChild(document.createElement('div'));
    menu.dataset.popover = 'menu';
    press('N', { shiftKey: true });
    expect(overlay.active.value).toBeNull();
    menu.remove();
    const field = document.body.appendChild(document.createElement('input'));
    press('N', { shiftKey: true }, field);
    expect(overlay.active.value).toBeNull();
    field.remove();
    overlay.open('settings');
    press('N', { shiftKey: true });
    expect(overlay.active.value).toBe('settings');
  });

  it('leaves N, Shift+N, C and the chords alone while the Epics sheet is open, and works again once it closes', async () => {
    const overlay = await mount({ path: '/planning' });
    const { sheetOpen } = (await import('@/composables/useEpicsSheetState.js')).useEpicsSheetState();
    sheetOpen.value = true;
    press('N', { shiftKey: true });
    press('n');
    press('c');
    press('k', { ctrlKey: true });
    expect(overlay.active.value).toBeNull();
    sheetOpen.value = false;
    press('N', { shiftKey: true });
    expect(overlay.active.value).toBe('new-ticket');
  });

  it('leaves Shift+N alone off the Planning page and for a viewer', async () => {
    const board = await mount({ path: '/board' });
    press('N', { shiftKey: true });
    expect(board.active.value).toBeNull();
    app.unmount();
    const reader = await mount({ path: '/planning', canWrite: false });
    press('N', { shiftKey: true });
    expect(reader.active.value).toBeNull();
  });

  it('still plans a sprint with N, and N does not open New epic', async () => {
    const overlay = await mount({ path: '/planning' });
    press('n');
    expect(overlay.active.value).toBe('sprint');
  });
});

const request = vi.fn(() => true);

describe('Shift+F on the Planning page', () => {
  beforeEach(() => {
    request.mockReset();
    request.mockReturnValue(true);
    vi.doMock('@/composables/useEpicsSearch.js', () => ({ useEpicsSearch: () => ({ request }) }));
  });
  afterEach(() => {
    app?.unmount();
    document.body.innerHTML = '';
    vi.doUnmock('@/composables/useEpicsSearch.js');
  });

  it('asks for the search with Shift+F and prevents the default', async () => {
    await mount({ path: '/planning' });
    const event = new KeyboardEvent('keydown', { key: 'F', shiftKey: true, bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(request).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('leaves the key alone off the Planning page', async () => {
    await mount({ path: '/board' });
    press('F', { shiftKey: true });
    expect(request).not.toHaveBeenCalled();
  });

  it('leaves the key alone while a menu, a dialog or a field takes keys', async () => {
    const overlay = await mount({ path: '/planning' });
    const menu = document.body.appendChild(document.createElement('div'));
    menu.dataset.popover = 'menu';
    press('F', { shiftKey: true });
    menu.remove();
    const field = document.body.appendChild(document.createElement('input'));
    press('F', { shiftKey: true }, field);
    field.remove();
    overlay.open('settings');
    press('F', { shiftKey: true });
    expect(request).not.toHaveBeenCalled();
  });

  it('is left alone while the Epics sheet is open', async () => {
    await mount({ path: '/planning' });
    const { sheetOpen } = (await import('@/composables/useEpicsSheetState.js')).useEpicsSheetState();
    sheetOpen.value = true;
    press('F', { shiftKey: true });
    expect(request).not.toHaveBeenCalled();
  });

  it('works for a viewer', async () => {
    await mount({ path: '/planning', canWrite: false });
    press('F', { shiftKey: true });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('ignores plain f and Shift+F10', async () => {
    await mount({ path: '/planning' });
    press('f');
    press('F10', { shiftKey: true });
    expect(request).not.toHaveBeenCalled();
  });

  it('does not prevent the default when no card can search', async () => {
    await mount({ path: '/planning' });
    request.mockReturnValue(false);
    const event = new KeyboardEvent('keydown', { key: 'F', shiftKey: true, bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(request).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('C on the Tickets page', () => {
  afterEach(() => {
    app?.unmount();
    document.body.innerHTML = '';
  });

  it('opens New ticket with C on the Tickets page', async () => {
    const overlay = await mount({ path: '/tickets' });
    press('c');
    expect(overlay.active.value).toBe('new-ticket');
  });

  it('opens it in the first shown lane', async () => {
    const overlay = await mount({ path: '/tickets' });
    overlay.meta.value = { ...overlay.meta.value, columns: [{ name: 'idea', hidden: true }, { name: 'todo' }] };
    press('c');
    const { useNewTicketModal } = await import('@/composables/useNewTicketModal.js');
    expect(useNewTicketModal().column.value).toBe('todo');
  });
});

describe('single keys on the board while a popover is open', () => {
  afterEach(() => {
    app?.unmount();
    document.body.innerHTML = '';
  });

  it('opens New ticket with C when nothing floats over the board', async () => {
    const overlay = await mount();
    press('c');
    expect(overlay.active.value).toBe('new-ticket');
  });

  it('ignores C while a popover is open', async () => {
    const overlay = await mount();
    const popover = document.body.appendChild(document.createElement('div'));
    popover.dataset.popover = 'popover';
    press('c');
    expect(overlay.active.value).toBeNull();
  });
});
