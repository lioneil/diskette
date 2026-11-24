import { beforeEach, describe, expect, it, vi } from 'vitest';

const { route, push } = vi.hoisted(() => ({ route: { path: '/board', params: {}, query: {} }, push: vi.fn() }));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

import { useCommandPalette } from '@/composables/useCommandPalette.js';

describe('the command palette opening a ticket', () => {
  beforeEach(() => {
    push.mockReset();
    route.path = '/board';
    route.params = {};
    route.query = {};
  });

  it('opens the ticket over the Planning page when used there', () => {
    route.path = '/planning';
    useCommandPalette().openTicket('DEV-0001');
    expect(push).toHaveBeenLastCalledWith({ path: '/planning/DEV-0001', query: {} });
  });

  it('opens the ticket over the board with its filters when used there', () => {
    route.query = { 'assignee[0]': 'lioneil' };
    useCommandPalette().openTicket('DEV-0001');
    expect(push).toHaveBeenLastCalledWith({ path: '/board/DEV-0001', query: { 'assignee[0]': 'lioneil' } });
  });
});
