// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { route, push } = vi.hoisted(() => ({ route: { path: '/board', params: {}, query: {} }, push: vi.fn() }));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

import { useColumnNavigation } from '@/composables/useColumnNavigation.js';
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
