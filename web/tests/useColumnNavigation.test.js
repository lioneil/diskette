// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';

import { useColumnNavigation } from '@/composables/useColumnNavigation.js';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardEpics } from '@/composables/useBoardEpics.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprints } from '@/composables/useSprints.js';

describe('counting the board', () => {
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

  it('counts the board without its epics while off', () => {
    const { total } = useColumnNavigation();
    expect(total.value).toBe(2);
  });

  it('counts epics while on', () => {
    useBoardEpics().isShowingEpics.value = true;
    const { total } = useColumnNavigation();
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
    const { total } = useColumnNavigation();
    expect(total.value).toBe(2);
    useSprints().sprints.value = [];
  });
});
