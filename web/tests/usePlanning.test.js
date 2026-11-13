// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const listSprints = vi.fn();
const listTickets = vi.fn();
const getMeta = vi.fn();
vi.mock('@/api/sprints.js', () => ({ listSprints: (...args) => listSprints(...args) }));
vi.mock('@/api/tickets.js', () => ({ listTickets: (...args) => listTickets(...args) }));
vi.mock('@/api/meta.js', () => ({ getMeta: (...args) => getMeta(...args) }));

// Runs usePlanning inside a mounted component, since it loads on mount.
async function mount() {
  vi.resetModules();
  const { usePlanning } = await import('@/composables/usePlanning.js');
  let result;
  createApp({
    setup() {
      result = usePlanning();
      return () => h('div');
    },
  }).mount(document.createElement('div'));
  return result;
}

// Lets every pending promise settle, then the page redraw.
const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve));
  await nextTick();
};

describe('the Planning page state', () => {
  beforeEach(() => {
    listSprints.mockReset();
    listTickets.mockReset();
    getMeta.mockReset();
    getMeta.mockResolvedValue({ name: 'Demo', dir: '/w', columns: [], team: [], can_write: true });
    listTickets.mockResolvedValue([]);
  });

  it('is loading until the sprints and the tickets have arrived, then ready', async () => {
    listSprints.mockResolvedValue([{ code: 'SPRINT-0001', state: 'active' }]);
    const page = await mount();
    expect(page.state.value).toBe('loading');
    await settle();
    expect(page.state.value).toBe('ready');
  });

  it('is empty when the project has no sprint', async () => {
    listSprints.mockResolvedValue([]);
    const page = await mount();
    await settle();
    expect(page.state.value).toBe('empty');
  });

  it('is an error when the sprints cannot be loaded, and recovers when a reload works', async () => {
    listSprints.mockRejectedValue(new Error('down'));
    const page = await mount();
    await settle();
    expect(page.state.value).toBe('error');
    listSprints.mockResolvedValue([{ code: 'SPRINT-0001', state: 'planned' }]);
    await page.reload();
    await settle();
    expect(page.state.value).toBe('ready');
  });

  it('recovers on Retry after a live reload overtook the first load and failed', async () => {
    let slow;
    listSprints.mockReturnValueOnce(new Promise((resolve) => (slow = resolve)));
    const page = await mount();
    const { useSprints } = await import('@/composables/useSprints.js');
    listSprints.mockRejectedValueOnce(new Error('down'));
    await useSprints().reloadSprints();
    slow([{ code: 'SPRINT-0001', state: 'planned' }]);
    await settle();
    expect(page.state.value).toBe('error');
    listSprints.mockResolvedValueOnce([{ code: 'SPRINT-0001', state: 'planned' }]);
    await page.reload();
    await settle();
    expect(page.state.value).toBe('ready');
  });

  it('is an error when the tickets cannot be loaded and there are none to show', async () => {
    listSprints.mockResolvedValue([{ code: 'SPRINT-0001', state: 'planned' }]);
    listTickets.mockRejectedValue(new Error('down'));
    const page = await mount();
    await settle();
    expect(page.state.value).toBe('error');
  });
});
