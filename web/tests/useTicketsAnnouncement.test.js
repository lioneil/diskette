// @vitest-environment happy-dom
import { createApp, nextTick, reactive, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const apps = [];

// Mounts a page that runs the announcement, over a view the test drives.
async function load() {
  vi.resetModules();
  vi.useFakeTimers();
  const view = {
    text: ref(''),
    filters: reactive({ type: [], priority: [], assignee: [], label: [], sprint: [], column: [] }),
    archived: ref(false),
    isFetchingArchive: ref(false),
    sortBy: ref([{ key: 'updated', order: 'desc' }]),
    count: ref('182 tickets'),
    sortSaid: ref('Sorted by Updated, descending'),
  };
  vi.doMock('@/composables/useTicketsView.js', () => ({ useTicketsView: () => view }));
  const { useAnnounce } = await import('@/composables/useAnnounce.js');
  const { useTicketsAnnouncement } = await import('@/composables/useTicketsAnnouncement.js');
  const app = createApp({ setup: () => void useTicketsAnnouncement(), render: () => null });
  app.mount(document.createElement('div'));
  apps.push(app);
  const announce = useAnnounce();
  const said = [];
  const { watch } = await import('vue');
  watch(announce.message, (m) => m && said.push(m), { flush: 'sync' });
  await nextTick();
  return { view, said, app };
}

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  vi.useRealTimers();
  vi.doUnmock('@/composables/useTicketsView.js');
});

describe('the Tickets page announcement', () => {
  it('announces the count once after typing pauses', async () => {
    const { view, said } = await load();
    for (const q of ['p', 'pl', 'pla']) {
      view.text.value = q;
      view.count.value = `${q.length} of 182 tickets`;
      await vi.advanceTimersByTimeAsync(100);
    }
    await vi.advanceTimersByTimeAsync(399);
    expect(said).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(said).toEqual(['3 of 182 tickets']);
    await vi.advanceTimersByTimeAsync(1000);
    expect(said).toEqual(['3 of 182 tickets']);
  });

  it('announces the count after a menu or the switch changes', async () => {
    const { view, said } = await load();
    view.filters.type.push('bug');
    view.count.value = '9 of 182 tickets';
    await vi.advanceTimersByTimeAsync(500);
    expect(said).toEqual(['9 of 182 tickets']);
    view.archived.value = true;
    view.count.value = '9 of 240 tickets';
    await vi.advanceTimersByTimeAsync(500);
    expect(said).toEqual(['9 of 182 tickets', '9 of 240 tickets']);
  });

  it('waits for the archived fetch before announcing the count after the switch changes', async () => {
    const { view, said } = await load();
    view.archived.value = true;
    view.isFetchingArchive.value = true;
    await vi.advanceTimersByTimeAsync(2000);
    expect(said).toEqual([]);
    view.count.value = '240 tickets';
    view.isFetchingArchive.value = false;
    await vi.advanceTimersByTimeAsync(0);
    expect(said).toEqual(['240 tickets']);
  });

  it('announces the sort after it changes', async () => {
    const { view, said } = await load();
    view.sortBy.value = [{ key: 'title', order: 'asc' }];
    view.sortSaid.value = 'Sorted by Title, ascending';
    await vi.advanceTimersByTimeAsync(499);
    expect(said).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(said).toEqual(['Sorted by Title, ascending']);
  });

  it("stops waiting when the page's scope ends", async () => {
    const { view, said, app } = await load();
    view.text.value = 'pla';
    await vi.advanceTimersByTimeAsync(200);
    app.unmount();
    await vi.advanceTimersByTimeAsync(1000);
    expect(said).toEqual([]);
  });
});
