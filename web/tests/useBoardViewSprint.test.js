// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const columns = [
  { name: 'todo', resolved: false },
  { name: 'done', resolved: true },
];

const ticket = (code, extra = {}) => ({ code, column: 'todo', type: 'feature', ...extra });
const TICKETS = [
  ticket('DEV-0001', { sprint: 'SPRINT-0002' }),
  ticket('DEV-0002', { sprint: 'SPRINT-0001' }),
  ticket('DEV-0003'),
  ticket('DEV-0004', { sprint: 'SPRINT-0002', type: 'epic' }),
];

const ACTIVE = [
  { code: 'SPRINT-0001', state: 'closed' },
  { code: 'SPRINT-0002', state: 'active' },
];

// A fresh copy of the modules each time, since the view's state is created when they load.
async function load(sprints = ACTIVE) {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoardView } = await import('@/composables/useBoardView.js');
  useMeta().meta.value = { dir: '/work/a', columns };
  useBoard().tickets.value = TICKETS;
  useSprints().sprints.value = sprints;
  await nextTick();
  return { view: useBoardView(), sprints: useSprints().sprints };
}

const shown = (view) => view.viewColumns.value.flatMap((c) => c.tickets.map((t) => t.code));

describe('the board scoped to the active sprint', () => {
  beforeEach(() => localStorage.clear());

  it("shows only the active sprint's tickets", async () => {
    const { view } = await load();
    expect(shown(view)).toEqual(['DEV-0001']);
  });

  it('shows every ticket with no active sprint', async () => {
    const { view } = await load([ACTIVE[0]]);
    expect(shown(view)).toEqual(['DEV-0001', 'DEV-0002', 'DEV-0003']);
  });

  it('widens when the sprint completes and narrows when one starts', async () => {
    const { view, sprints } = await load();
    sprints.value = [ACTIVE[0], { ...ACTIVE[1], state: 'closed' }];
    await nextTick();
    expect(shown(view)).toEqual(['DEV-0001', 'DEV-0002', 'DEV-0003']);
    sprints.value = [{ ...ACTIVE[0], state: 'active' }, ACTIVE[1]];
    await nextTick();
    expect(shown(view)).toEqual(['DEV-0002']);
  });
});
