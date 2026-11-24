// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('vue-router', () => ({
  useRoute: () => ({ path: '/planning', params: {}, query: {} }),
  useRouter: () => ({ push }),
}));
const api = vi.hoisted(() => ({
  listSprints: vi.fn(),
  createSprint: vi.fn(),
  editSprint: vi.fn(),
  startSprint: vi.fn(),
  completeSprint: vi.fn(),
}));
vi.mock('@/api/sprints.js', () => api);
vi.mock('@/api/tickets.js', () => ({ listTickets: () => Promise.resolve([]) }));
vi.mock('@/api/meta.js', () => ({
  getMeta: () => Promise.resolve({ name: 'D', dir: '/w', columns: [], team: [], can_write: true }),
}));

const now = { code: 'SPRINT-0002', name: 'Now', state: 'active', hash: 'h' };
const next = { code: 'SPRINT-0003', name: 'Next', state: 'planned', hash: 'h' };
const old = { code: 'SPRINT-0001', name: 'Old', state: 'closed', hash: 'h' };

async function load({ canWrite = true, sprints = [now, next, old], today } = {}) {
  vi.resetModules();
  push.mockReset();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  useMeta().meta.value = { dir: '/w', columns: [], team: [], can_write: canWrite, today };
  useSprints().sprints.value = sprints;
  const { useSprintMenu } = await import('@/composables/useSprintMenu.js');
  return { menu: (sprint) => useSprintMenu(() => sprint) };
}

const keys = (menu) => menu.items.value.map((i) => i.key);

describe('the sprint menu', () => {
  beforeEach(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue() },
      configurable: true,
    }),
  );

  it('offers a writer Edit, Start on a planned sprint and Copy code', async () => {
    const { menu } = await load({ sprints: [next] });
    expect(keys(menu(next))).toEqual(['edit', 'start', 'copy']);
    expect(menu(next).items.value.map((i) => i.label)).toEqual(['Edit', 'Start', 'Copy code']);
  });

  it('offers Show its tickets on the board only on the active card', async () => {
    const { menu } = await load();
    expect(keys(menu(now))).toContain('filter');
    expect(menu(now).items.value.find((i) => i.key === 'filter').label).toBe('Show its tickets on the board');
    expect(keys(menu(next))).not.toContain('filter');
    expect(keys(menu(old))).not.toContain('filter');
  });

  it('disables Start, with its reason, for a sprint with no start that ends before today', async () => {
    const past = { ...next, end: '2026-10-30' };
    const { menu } = await load({ sprints: [past], today: '2026-11-02' });
    const start = menu(past).items.value.find((i) => i.key === 'start');
    expect(start).toMatchObject({ disabled: true, hint: 'Ends before it starts' });
  });

  it('leaves Start off an active and a closed sprint, and Complete off every sprint', async () => {
    const { menu } = await load();
    expect(keys(menu(now))).toEqual(['edit', 'filter', 'copy']);
    expect(keys(menu(old))).toEqual(['edit', 'copy']);
  });

  it('disables Start, with its reason, while another sprint is active', async () => {
    const { menu } = await load();
    const start = menu(next).items.value.find((i) => i.key === 'start');
    expect(start).toMatchObject({ disabled: true, hint: 'Complete SPRINT-0002 first' });
  });

  it('offers a reader only Copy code, and Show its tickets on the active card', async () => {
    const { menu } = await load({ canWrite: false });
    expect(keys(menu(next))).toEqual(['copy']);
    expect(keys(menu(now))).toEqual(['filter', 'copy']);
  });

  it('copies the code', async () => {
    const { menu } = await load();
    menu(next).pick('copy');
    await nextTick();
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('SPRINT-0003');
  });

  it('goes to the board for Show', async () => {
    const { menu } = await load();
    menu(now).pick('filter');
    expect(push).toHaveBeenCalledWith('/board');
  });

  it('asks to start a tick after the menu has closed, so focus can return to its button', async () => {
    const { menu } = await load({ sprints: [next] });
    const { useConfirmDialog } = await import('@/composables/useConfirmDialog.js');
    menu(next).pick('start');
    expect(useConfirmDialog().request.value).toBe(null);
    await nextTick();
    await vi.waitFor(() => expect(useConfirmDialog().request.value).not.toBeNull());
    expect(useConfirmDialog().request.value.title).toBe('Start SPRINT-0003?');
    useConfirmDialog().cancel();
  });

  it('opens the edit dialog after the menu has closed', async () => {
    const { menu } = await load();
    menu(next).pick('edit');
    await nextTick();
    const { useSprintDialog } = await import('@/composables/useSprintDialog.js');
    expect(useSprintDialog().isOpen.value).toBe(true);
    expect(useSprintDialog().title.value).toBe('Edit SPRINT-0003');
  });
});
