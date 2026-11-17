import { beforeEach, describe, expect, it, vi } from 'vitest';

const { open } = vi.hoisted(() => ({ open: vi.fn() }));
vi.mock('@/composables/useNewTicketModal.js', () => ({ useNewTicketModal: () => ({ open }) }));

import { usePlanningNewTicket } from '@/composables/usePlanningNewTicket.js';

describe('opening the New ticket modal from the Planning page', () => {
  beforeEach(() => open.mockReset());

  it('newEpic opens the modal with the type fixed to epic', () => {
    usePlanningNewTicket().newEpic();
    expect(open).toHaveBeenCalledWith('', { type: 'epic' });
  });

  it('newTicketIn opens it with the sprint fixed', () => {
    usePlanningNewTicket().newTicketIn('SPRINT-0002');
    expect(open).toHaveBeenCalledWith('', { sprint: 'SPRINT-0002' });
  });

  it('newTicketIn fixes no sprint name for the Backlog', () => {
    usePlanningNewTicket().newTicketIn('');
    expect(open).toHaveBeenCalledWith('', { sprint: '' });
  });
});
