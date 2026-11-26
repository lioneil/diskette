import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const handlers = {};
const sources = [];
vi.mock('@/api/events.js', () => ({
  openEvents: vi.fn((onEvent, onOpen, onError) => {
    Object.assign(handlers, { onEvent, onOpen, onError });
    const source = { close: vi.fn() };
    sources.push(source);
    return source;
  }),
}));
const listSprints = vi.fn();
vi.mock('@/api/sprints.js', () => ({ listSprints: (...args) => listSprints(...args) }));
const load = vi.fn();
vi.mock('@/composables/useBoard.js', () => ({ useBoard: () => ({ load }) }));

// A fresh copy of the module each time, since the stream starts once per module.
const listeners = {};
const fire = (type, event) => listeners[type]?.(event);

async function start(openCodeFn) {
  vi.resetModules();
  const { useLiveUpdates } = await import('@/composables/useLiveUpdates.js');
  const live = useLiveUpdates();
  vi.stubGlobal('document', { addEventListener: vi.fn(), visibilityState: 'visible' });
  vi.stubGlobal('window', {
    addEventListener: (type, fn) => {
      listeners[type] = fn;
    },
  });
  live.start(openCodeFn);
  return live;
}

describe('useLiveUpdates', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    listSprints.mockReset().mockResolvedValue([]);
    load.mockReset();
    sources.length = 0;
    for (const type of Object.keys(listeners)) delete listeners[type];
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('reloads the sprints after a live event, once the burst settles', async () => {
    await start();
    handlers.onEvent({ kind: 'updated', code: 'SPRINT-0001', hash: '' });
    handlers.onEvent({ kind: 'updated', code: 'SPRINT-0001', hash: '' });
    expect(listSprints).not.toHaveBeenCalled();
    vi.advanceTimersByTime(150);
    expect(listSprints).toHaveBeenCalledTimes(1);
  });

  it('reloads the sprints and the board when the stream reconnects after a drop', async () => {
    await start();
    handlers.onError();
    expect(listSprints).not.toHaveBeenCalled();
    handlers.onOpen();
    expect(listSprints).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledWith({ fresh: true });
  });

  it('raises reloaded on a reconnect after a drop, and pulse only on an event', async () => {
    const live = await start();
    handlers.onError();
    handlers.onOpen();
    expect(live.reloaded.value).toBe(1);
    expect(live.pulse.value).toBe(0);
    handlers.onEvent({ kind: 'updated', code: 'A-1', hash: '' });
    expect(live.pulse.value).toBe(1);
    expect(live.reloaded.value).toBe(1);
  });

  it('closes the stream when the browser hides the page', async () => {
    await start();
    expect(sources[0].close).not.toHaveBeenCalled();
    fire('pagehide', { persisted: true });
    expect(sources[0].close).toHaveBeenCalledTimes(1);
  });

  it('opens a fresh stream and reloads when the page comes back from the back-forward cache', async () => {
    const live = await start(() => 'ABC-0001');
    fire('pagehide', { persisted: true });
    fire('pageshow', { persisted: true });
    expect(sources).toHaveLength(2);
    expect(sources[1].close).not.toHaveBeenCalled();
    handlers.onOpen();
    expect(load).toHaveBeenCalledWith({ fresh: true });
    expect(listSprints).toHaveBeenCalledTimes(1);
    expect(live.reloaded.value).toBe(1);
    expect(live.refreshed.value).toBe(1);
  });

  it('keeps the stream on a page show that is not from the back-forward cache', async () => {
    await start();
    fire('pageshow', { persisted: false });
    expect(sources).toHaveLength(1);
    expect(sources[0].close).not.toHaveBeenCalled();
  });
});
