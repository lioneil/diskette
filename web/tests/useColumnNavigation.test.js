// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { route, push } = vi.hoisted(() => ({ route: { path: '/board', params: {}, query: {} }, push: vi.fn() }));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

import { useColumnNavigation } from '@/composables/useColumnNavigation.js';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useMeta } from '@/composables/useMeta.js';

describe('jumping to a column', () => {
  beforeEach(() => {
    push.mockReset();
    useMeta().meta.value = { dir: '/w', columns: [{ name: 'todo' }, { name: 'done' }] };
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
});
