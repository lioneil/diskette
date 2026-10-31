// @vitest-environment happy-dom
import { ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/composables/useTicketRoute.js', () => ({
  useTicketRoute: () => ({ code: ref(''), isOpen: ref(false) }),
}));

const KEY = 'diskette.sidebar';

let listeners = [];

// Changes the window between phone and desktop width, as the media query reports it.
function resize(phone) {
  for (const fn of listeners) fn({ matches: phone });
}

// A fresh copy of the module each time, since the sidebar state is created when it loads.
async function load(phone) {
  vi.resetModules();
  listeners = [];
  window.matchMedia = () => ({
    matches: phone,
    addEventListener: (_, fn) => listeners.push(fn),
    removeEventListener() {},
  });
  return (await import('@/composables/useSidebar.js')).useSidebar();
}

describe('the sidebar', () => {
  beforeEach(() => localStorage.clear());

  it('is shown on a desktop with nothing saved', async () => {
    const { shown } = await load(false);
    expect(shown.value).toBe(true);
  });

  it('comes back hidden on a desktop', async () => {
    localStorage.setItem(KEY, 'hidden');
    const { shown } = await load(false);
    expect(shown.value).toBe(false);
  });

  it('saves a desktop toggle', async () => {
    const { toggle } = await load(false);
    toggle();
    await Promise.resolve();
    expect(localStorage.getItem(KEY)).toBe('hidden');
  });

  it('starts closed on a phone and does not save a toggle', async () => {
    const { shown, toggle } = await load(true);
    expect(shown.value).toBe(false);
    toggle();
    await Promise.resolve();
    expect(shown.value).toBe(true);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('takes the saved desktop state when the window grows from a phone', async () => {
    localStorage.setItem(KEY, 'hidden');
    const { shown, toggle } = await load(true);
    toggle();
    await Promise.resolve();
    resize(false);
    await Promise.resolve();
    expect(shown.value).toBe(false);
    expect(localStorage.getItem(KEY)).toBe('hidden');
  });

  it('does not save when the window shrinks to a phone', async () => {
    const { shown } = await load(false);
    resize(true);
    await Promise.resolve();
    expect(shown.value).toBe(false);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('is shown when the saved value is malformed', async () => {
    localStorage.setItem(KEY, 'not json');
    const { shown } = await load(false);
    expect(shown.value).toBe(true);
  });
});
