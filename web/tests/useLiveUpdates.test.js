import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const handlers = {};
vi.mock('@/api/events.js', () => ({
  openEvents: vi.fn((onEvent, onOpen, onError) => {
    Object.assign(handlers, { onEvent, onOpen, onError });
    return { close: vi.fn() };
  }),
}));
const listSprints = vi.fn();
vi.mock('@/api/sprints.js', () => ({ listSprints: (...args) => listSprints(...args) }));
const load = vi.fn();
vi.mock('@/composables/useBoard.js', () => ({ useBoard: () => ({ load }) }));

// A fresh copy of the module each time, since the stream starts once per module.
async function start() {
  vi.resetModules();
  const { useLiveUpdates } = await import('@/composables/useLiveUpdates.js');
  const live = useLiveUpdates();
  vi.stubGlobal('document', { addEventListener: vi.fn(), visibilityState: 'visible' });
  vi.stubGlobal('window', { addEventListener: vi.fn() });
  live.start();
  return live;
}

describe('useLiveUpdates', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    listSprints.mockReset().mockResolvedValue([]);
    load.mockReset();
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
});
