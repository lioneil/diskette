// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { route, push } = await vi.hoisted(async () => {
  const { reactive } = await import('vue');
  const route = reactive({ path: '/board', params: {}, query: {} });
  return { route, push: vi.fn() };
});
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

import { useColumnNavigation } from '@/composables/useColumnNavigation.js';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprints } from '@/composables/useSprints.js';

describe('jumping to a column', () => {
  beforeEach(() => {
    push.mockReset();
    push.mockImplementation(async (path) => {
      route.path = path;
    });
    useMeta().meta.value = { dir: '/w', columns: [{ name: 'todo' }, { name: 'done' }] };
    useBoardView().collapsed.clear();
  });

  it('goes to the board first from the Planning page', async () => {
    route.path = '/planning';
    await useColumnNavigation().goTo('todo');
    expect(push).toHaveBeenCalledWith('/board');
  });

  it('stays on the board when it is already there', async () => {
    route.path = '/board';
    await useColumnNavigation().goTo('todo');
    expect(push).not.toHaveBeenCalled();
  });

  it('keeps an isolated column isolated when picked from the Planning page', async () => {
    useBoardView().isolateColumn('todo');
    route.path = '/planning';
    const { goTo, isolated } = useColumnNavigation();
    await goTo('todo');
    expect(isolated('todo')).toBe(true);
    expect(useBoardView().collapsed.has('done')).toBe(true);
  });

  it('isolates a column picked from the Planning page', async () => {
    route.path = '/planning';
    const { goTo, isolated } = useColumnNavigation();
    await goTo('todo');
    expect(isolated('todo')).toBe(true);
  });

  it('opens every column when the isolated one is picked on the board', async () => {
    useBoardView().isolateColumn('todo');
    route.path = '/board';
    await useColumnNavigation().goTo('todo');
    expect(useBoardView().collapsed.size).toBe(0);
  });

  it('tells whether picking a column opens every lane', () => {
    useBoardView().isolateColumn('todo');
    route.path = '/board';
    const { isOpeningAll } = useColumnNavigation();
    expect(isOpeningAll('todo')).toBe(true);
    expect(isOpeningAll('done')).toBe(false);
    route.path = '/planning';
    expect(useColumnNavigation().isOpeningAll('todo')).toBe(false);
  });
});

describe('counting a column', () => {
  beforeEach(() => {
    useMeta().meta.value = { dir: '/w', columns: [{ name: 'backlog' }, { name: 'in-progress' }] };
    useBoard().tickets.value = [
      { code: 'A-1', column: 'in-progress', type: 'feature' },
      { code: 'A-2', column: 'in-progress', type: 'feature' },
      { code: 'A-3', column: 'in-progress', type: 'epic' },
      { code: 'A-4', column: 'backlog', type: 'epic' },
    ];
    useBoardEpics().isShowingEpics.value = false;
  });

  it('counts a column without its epics while off', () => {
    const { countOf, total } = useColumnNavigation();
    expect(countOf('in-progress')).toBe(2);
    expect(countOf('backlog')).toBe(0);
    expect(total.value).toBe(2);
  });

  it('counts epics while on', () => {
    useBoardEpics().isShowingEpics.value = true;
    const { countOf, total } = useColumnNavigation();
    expect(countOf('in-progress')).toBe(3);
    expect(countOf('backlog')).toBe(1);
    expect(total.value).toBe(4);
  });

  it('counts only the active sprint tickets while a sprint is active', () => {
    useSprints().sprints.value = [{ code: 'SPRINT-0001', state: 'active' }];
    useBoard().tickets.value = [
      { code: 'A-1', column: 'in-progress', type: 'feature' },
      { code: 'A-2', column: 'in-progress', type: 'feature', sprint: 'SPRINT-0001' },
      { code: 'A-3', column: 'backlog', type: 'feature', sprint: 'SPRINT-0001' },
      { code: 'A-4', column: 'backlog', type: 'feature', sprint: 'SPRINT-0002' },
    ];
    const { countOf, total } = useColumnNavigation();
    expect(countOf('in-progress')).toBe(1);
    expect(countOf('backlog')).toBe(1);
    expect(total.value).toBe(2);
    useSprints().sprints.value = [];
  });
});
