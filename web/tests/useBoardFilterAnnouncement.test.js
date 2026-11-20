// @vitest-environment happy-dom
import { createApp, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const apps = [];

// Mounts a page that runs the announcement, with the number of shown tickets set by the test.
async function load(shownCount) {
  vi.resetModules();
  vi.useFakeTimers();
  const shown = ref(shownCount);
  vi.doMock('@/composables/useBoardFilters.js', () => ({ useBoardFilters: () => ({ shown }) }));
  const { useBoardView } = await import('@/composables/useBoardView.js');
  const { useAnnounce } = await import('@/composables/useAnnounce.js');
  const { useBoardFilterAnnouncement } = await import('@/composables/useBoardFilterAnnouncement.js');
  const app = createApp({ setup: () => void useBoardFilterAnnouncement(), render: () => null });
  app.mount(document.createElement('div'));
  apps.push(app);
  const view = useBoardView();
  view.text.value = '';
  await nextTick();
  return { text: view.text, shown, announce: useAnnounce() };
}

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  vi.useRealTimers();
  vi.doUnmock('@/composables/useBoardFilters.js');
});

describe('the Board search announcement', () => {
  it('announces the matches 500 ms after the query changes', async () => {
    const { text, announce } = await load(12);
    text.value = 'pla';
    await vi.advanceTimersByTimeAsync(499);
    expect(announce.message.value).toBe('');
    await vi.advanceTimersByTimeAsync(1);
    expect(announce.message.value).toBe('12 tickets match');
  });

  it('announces once for a burst of typing', async () => {
    const { text, announce } = await load(12);
    const said = [];
    const { watch } = await import('vue');
    watch(announce.message, (m) => m && said.push(m), { flush: 'sync' });
    for (const q of ['p', 'pl', 'pla']) {
      text.value = q;
      await vi.advanceTimersByTimeAsync(100);
    }
    await vi.advanceTimersByTimeAsync(600);
    expect(said).toEqual(['12 tickets match']);
  });

  it('announces nothing when the query is emptied within 500 ms', async () => {
    const { text, announce } = await load(12);
    text.value = 'pla';
    await vi.advanceTimersByTimeAsync(200);
    text.value = '';
    await vi.advanceTimersByTimeAsync(1000);
    expect(announce.message.value).toBe('');
  });

  it('says No tickets match and 1 ticket matches', async () => {
    const { text, shown, announce } = await load(0);
    text.value = 'zzz';
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('No tickets match');
    shown.value = 1;
    text.value = 'zz';
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('1 ticket matches');
  });
});
