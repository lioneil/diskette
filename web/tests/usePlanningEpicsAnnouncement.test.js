// @vitest-environment happy-dom
import { createApp, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const apps = [];

// Mounts a page that runs the announcement, with the open and done epics set by the test.
async function load(openCount = 0, doneCount = 0) {
  vi.resetModules();
  vi.useFakeTimers();
  const query = ref('');
  const rows = (n) => Array.from({ length: n }, (_, i) => ({ code: `E-${i}` }));
  const open = ref(rows(openCount));
  const done = ref(rows(doneCount));
  vi.doMock('@/composables/usePlanningEpics.js', () => ({ usePlanningEpics: () => ({ query, open, done }) }));
  const { useAnnounce } = await import('@/composables/useAnnounce.js');
  const { usePlanningEpicsAnnouncement } = await import('@/composables/usePlanningEpicsAnnouncement.js');
  const app = createApp({ setup: () => void usePlanningEpicsAnnouncement(), render: () => null });
  app.mount(document.createElement('div'));
  apps.push(app);
  await nextTick();
  return { query, open, done, rows, announce: useAnnounce() };
}

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  vi.useRealTimers();
  vi.doUnmock('@/composables/usePlanningEpics.js');
});

describe('the Planning epics search announcement', () => {
  it('announces the matches 500 ms after the query changes', async () => {
    const { query, announce } = await load(2, 1);
    query.value = 'pla';
    await vi.advanceTimersByTimeAsync(499);
    expect(announce.message.value).toBe('');
    await vi.advanceTimersByTimeAsync(1);
    expect(announce.message.value).toBe('3 epics match');
  });

  it('says 1 epic matches and No epics match', async () => {
    const { query, open, rows, announce } = await load(0, 0);
    query.value = 'zzz';
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('No epics match');
    open.value = rows(1);
    query.value = 'zz';
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('1 epic matches');
  });

  it('announces once after a burst of typing', async () => {
    const { query, announce } = await load(2, 1);
    const said = [];
    const { watch } = await import('vue');
    watch(announce.message, (m) => m && said.push(m), { flush: 'sync' });
    for (const q of ['p', 'pl', 'pla']) {
      query.value = q;
      await vi.advanceTimersByTimeAsync(200);
    }
    await vi.advanceTimersByTimeAsync(600);
    expect(said).toEqual(['3 epics match']);
  });

  it('announces nothing for an emptied query', async () => {
    const { query, announce } = await load(2, 1);
    query.value = 'pla';
    await vi.advanceTimersByTimeAsync(200);
    query.value = '';
    await vi.advanceTimersByTimeAsync(1000);
    expect(announce.message.value).toBe('');
  });
});
