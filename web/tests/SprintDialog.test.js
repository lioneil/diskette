// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
  getMeta: () => Promise.resolve({ name: 'Demo', dir: '/w', columns: [], team: [], can_write: true }),
}));

const cart = {
  code: 'SPRINT-0003',
  name: 'Cart',
  state: 'planned',
  start: '2026-11-15',
  end: '2026-11-28',
  goal: 'Fewer bugs.',
  hash: 'h1',
};

let app;
let root;

const settle = async () => {
  for (let i = 0; i < 4; i++) await nextTick();
};

// Mounts the dialog open on the sprint, with fresh module state.
async function mountOpen(sprint) {
  vi.resetModules();
  api.listSprints.mockResolvedValue([sprint]);
  const { default: SprintDialog } = await import('@/components/planning/SprintDialog.vue');
  const { useSprintDialog } = await import('@/composables/useSprintDialog.js');
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(SprintDialog) });
  app.mount(root);
  useSprintDialog().open(sprint);
  await settle();
}

const field = (label) => {
  const el = [...document.body.querySelectorAll('.text-field')].find((f) =>
    f.querySelector('.control-label')?.textContent.startsWith(label),
  );
  return {
    input: el.querySelector('input'),
    isMarked: el.querySelector('.control-label-required') !== null,
    text: el.textContent,
  };
};

describe('SprintDialog', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
    document.body.innerHTML = '';
  });

  afterEach(() => app?.unmount());

  it('enables Start and marks it required, as End is, on the active sprint', async () => {
    await mountOpen({ ...cart, state: 'active' });
    const start = field('Start');
    expect(start.input.disabled).toBe(false);
    expect(start.isMarked).toBe(true);
    expect(field('End').isMarked).toBe(true);
  });

  it('shows the message under Start after a cleared Start is saved', async () => {
    await mountOpen({ ...cart, state: 'active' });
    const input = field('Start').input;
    input.value = '';
    input.dispatchEvent(new Event('input'));
    await settle();
    [...document.body.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Save').click();
    await settle();
    expect(field('Start').text).toContain('Start date is required');
    expect(field('End').text).not.toContain('End date is required');
    expect(api.editSprint).not.toHaveBeenCalled();
  });

  it('disables Start and End on a closed sprint', async () => {
    await mountOpen({ ...cart, state: 'closed' });
    expect(field('Start').input.disabled).toBe(true);
    expect(field('End').input.disabled).toBe(true);
  });

  it('marks neither date required on a planned sprint', async () => {
    await mountOpen(cart);
    expect(field('Start').isMarked).toBe(false);
    expect(field('End').isMarked).toBe(false);
    expect(field('Start').input.disabled).toBe(false);
  });
});
