import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

const { route, push, create } = vi.hoisted(() => ({
  route: { path: '/board', params: {}, query: {} },
  push: vi.fn(),
  create: vi.fn().mockResolvedValue({ code: 'DEV-0137' }),
}));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));
vi.mock('@/composables/useTicketWrites.js', () => ({ useTicketWrites: () => ({ create }) }));
vi.mock('@/composables/useOverlay.js', () => ({
  useOverlay: () => ({ active: ref(''), open: vi.fn(), close: vi.fn() }),
}));
vi.mock('@/composables/useMeta.js', () => ({ useMeta: () => ({ meta: ref(null) }) }));
vi.mock('@/composables/useSprints.js', () => ({ useSprints: () => ({ sprints: ref([]), loadSprints: vi.fn() }) }));
vi.mock('@/composables/useBoard.js', () => ({ useBoard: () => ({ columns: ref([]) }) }));

import { useNewTicketModal } from '@/composables/useNewTicketModal.js';

describe('creating a ticket from the New ticket modal', () => {
  beforeEach(() => {
    push.mockReset();
    route.path = '/board';
    route.params = {};
    route.query = {};
    useNewTicketModal().form.value = {
      title: '',
      type: 'feature',
      priority: 'Medium',
      assignee: '',
      points: '',
      sprint: '',
    };
  });

  it('opens the created ticket over the Planning page', async () => {
    route.path = '/planning';
    route.query = { 'type[0]': 'bug' };
    const { form, submit } = useNewTicketModal();
    form.value.title = 'Plan the retro';
    await submit();
    expect(push).toHaveBeenLastCalledWith({ path: '/planning/DEV-0137' });
  });

  it("opens the created ticket on the board with the board's filters kept", async () => {
    route.path = '/board';
    route.query = { 'type[0]': 'bug' };
    const { form, submit } = useNewTicketModal();
    form.value.title = 'Board check';
    await submit();
    expect(push).toHaveBeenLastCalledWith({ path: '/board/DEV-0137', query: { 'type[0]': 'bug' } });
  });

  it('pushes nothing when the create is refused', async () => {
    create.mockResolvedValueOnce(null);
    const { form, submit } = useNewTicketModal();
    form.value.title = 'Refused';
    await submit();
    expect(push).not.toHaveBeenCalled();
  });
});
