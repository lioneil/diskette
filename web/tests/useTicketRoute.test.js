// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { route, push, guards } = vi.hoisted(() => ({
  route: { path: '/board', hash: '', params: {}, query: {} },
  push: vi.fn(),
  guards: { update: undefined },
}));
vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ push }),
  onBeforeRouteLeave: () => {},
  onBeforeRouteUpdate: (guard) => {
    guards.update = guard;
  },
}));

import { effectScope } from 'vue';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useEditGuard } from '@/composables/useEditGuard.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

describe('the current view', () => {
  it.each([
    ['/board', 'board'],
    ['/board/DEV-0001', 'board'],
    ['/planning', 'planning'],
    ['/planning/DEV-0001', 'planning'],
    ['/planningx', 'board'],
    ['/tickets', 'tickets'],
    ['/tickets/DEV-0001', 'tickets'],
    ['/ticketsx', 'board'],
    ['/wiki', 'wiki'],
    ['/wiki/work/releases', 'wiki'],
    ['/wikis', 'board'],
  ])('reads %s as the %s', (path, view) => {
    route.path = path;
    expect(useCurrentView().view.value).toBe(view);
  });
});

describe('the ticket route', () => {
  beforeEach(() => {
    push.mockReset();
    route.path = '/board';
    route.hash = '';
    route.params = {};
    route.query = {};
  });

  it('opens and closes a ticket on the board', () => {
    const { open, close } = useTicketRoute();
    open('DEV-0001');
    expect(push).toHaveBeenLastCalledWith(expect.objectContaining({ path: '/board/DEV-0001' }));
    close();
    expect(push).toHaveBeenLastCalledWith(expect.objectContaining({ path: '/board' }));
  });

  it('opens and closes a ticket on the Planning page, with no board filters in the address', () => {
    route.path = '/planning';
    route.query = { sprint: 'SPRINT-0001' };
    const { open, close } = useTicketRoute();
    open('DEV-0001');
    expect(push).toHaveBeenLastCalledWith({ path: '/planning/DEV-0001', query: {} });
    close();
    expect(push).toHaveBeenLastCalledWith({ path: '/planning', query: {} });
  });

  it('opens a ticket under /tickets on the Tickets page', () => {
    route.path = '/tickets';
    const { open } = useTicketRoute();
    open('DEV-0042');
    expect(push).toHaveBeenLastCalledWith({ path: '/tickets/DEV-0042', query: {} });
  });

  it('closes to /tickets', () => {
    route.path = '/tickets/DEV-0042';
    route.params = { code: 'DEV-0042' };
    const { close } = useTicketRoute();
    close();
    expect(push).toHaveBeenLastCalledWith({ path: '/tickets', query: {} });
  });

  it("drops the board's filter query on the Tickets page", () => {
    route.path = '/tickets';
    route.query = { 'type[0]': 'bug' };
    const { open } = useTicketRoute();
    open('DEV-0042');
    expect(push).toHaveBeenLastCalledWith({ path: '/tickets/DEV-0042', query: {} });
  });

  it('keeps the page when a ticket opens and closes on the Tickets page', () => {
    route.path = '/tickets';
    route.query = { page: '3' };
    const { open, close } = useTicketRoute();
    open('DEV-0042');
    expect(push).toHaveBeenLastCalledWith({ path: '/tickets/DEV-0042', query: { page: '3' } });
    close();
    expect(push).toHaveBeenLastCalledWith({ path: '/tickets', query: { page: '3' } });
  });

  it('keeps the filters and the page on the board', () => {
    route.path = '/board';
    route.query = { 'type[0]': 'bug', page: '2', other: 'x' };
    const { open } = useTicketRoute();
    open('DEV-0042');
    expect(push).toHaveBeenLastCalledWith({
      path: '/board/DEV-0042',
      query: { 'type[0]': 'bug', page: '2' },
    });
  });

  it('keeps /ticketsx on the board', () => {
    route.path = '/ticketsx';
    const { open } = useTicketRoute();
    open('DEV-0042');
    expect(push).toHaveBeenLastCalledWith(expect.objectContaining({ path: '/board/DEV-0042' }));
  });

  it('reads the open ticket from the route on both views', () => {
    route.path = '/planning/DEV-0002';
    route.params = { code: 'DEV-0002' };
    const { code, isOpen } = useTicketRoute();
    expect(code.value).toBe('DEV-0002');
    expect(isOpen.value).toBe(true);
  });

  it('opens a ticket over a wiki page, keeping the path and the anchor', () => {
    route.path = '/wiki/work/releases';
    route.hash = '#tagging';
    route.query = { page: '2' };
    const { open } = useTicketRoute();
    open('DEV-0001');
    expect(push).toHaveBeenLastCalledWith({
      path: '/wiki/work/releases',
      hash: '#tagging',
      query: { ticket: 'DEV-0001' },
    });
  });

  it('closes a ticket back to the wiki page it opened over', () => {
    route.path = '/wiki/work/releases';
    route.hash = '#tagging';
    route.query = { ticket: 'DEV-0001' };
    const { close } = useTicketRoute();
    close();
    expect(push).toHaveBeenLastCalledWith({ path: '/wiki/work/releases', hash: '#tagging', query: {} });
  });

  it('reads the open ticket from the query on the wiki', () => {
    route.path = '/wiki/a';
    route.query = { ticket: 'DEV-0001' };
    const { code, isOpen } = useTicketRoute();
    expect(code.value).toBe('DEV-0001');
    expect(isOpen.value).toBe(true);
  });

  it('reads a repeated ticket query as no ticket', () => {
    route.path = '/wiki/a';
    route.query = { ticket: ['DEV-0001', 'DEV-0002'] };
    const { code, isOpen } = useTicketRoute();
    expect(code.value).toBe('');
    expect(isOpen.value).toBe(false);
  });

  it('ignores a ticket query on the board', () => {
    route.query = { ticket: 'DEV-0001' };
    const { code, isOpen } = useTicketRoute();
    expect(code.value).toBe('');
    expect(isOpen.value).toBe(false);
  });
});

describe('the edit guard on the wiki', () => {
  const at = (path, query) => ({ path, params: {}, query });
  const open = at('/wiki/a', { ticket: 'DEV-0001' });

  // Runs the update guard for one navigation away from the open ticket, and tells whether it asked.
  const asks = async (to) => {
    const session = { settled: () => Promise.resolve(), confirmDiscard: vi.fn(() => false) };
    const scope = effectScope();
    scope.run(() => useEditGuard(session, () => true));
    await guards.update(to, open);
    scope.stop();
    return session.confirmDiscard.mock.calls.length > 0;
  };

  it.each([
    ['the ticket is closed', at('/wiki/a', {}), true],
    ['the ticket is replaced', at('/wiki/a', { ticket: 'DEV-0002' }), true],
    ['the page changes under the same ticket', at('/wiki/b', { ticket: 'DEV-0001' }), true],
    ['only the document changes', at('/wiki/a', { ticket: 'DEV-0001', doc: 'spec' }), false],
  ])('asks as expected when %s', async (_, to, expected) => {
    expect(await asks(to)).toBe(expected);
  });
});
