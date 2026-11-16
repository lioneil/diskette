import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

const { route, push, create, sprints } = vi.hoisted(() => ({
  sprints: { value: [] },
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
vi.mock('@/composables/useSprints.js', () => ({
  useSprints: () => ({ sprints: ref(sprints.value), loadSprints: vi.fn() }),
}));
vi.mock('@/composables/useBoard.js', () => ({ useBoard: () => ({ columns: ref([]) }) }));

import { useNewTicketModal } from '@/composables/useNewTicketModal.js';

describe('creating a ticket from the New ticket modal', () => {
  beforeEach(() => {
    push.mockReset();
    route.path = '/board';
    route.params = {};
    route.query = {};
    sprints.value = [];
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

  it('clears the sprint when the type becomes epic', () => {
    sprints.value = [{ code: 'SPRINT-0002', name: 'Second', state: 'planned' }];
    const { form, chosen, pick } = useNewTicketModal();
    pick('sprint', 'SPRINT-0002');
    pick('type', 'epic');
    expect(form.value.sprint).toBe('');
    expect(chosen('sprint')).toBe('No sprint');
    pick('type', 'feature');
    expect(form.value.sprint).toBe('');
    expect(chosen('sprint')).toBe('No sprint');
  });

  it('disables Sprint only while the type is epic', () => {
    const { isDisabled, pick } = useNewTicketModal();
    expect(isDisabled('sprint')).toBe(false);
    pick('type', 'epic');
    expect(isDisabled('sprint')).toBe(true);
    expect(isDisabled('type')).toBe(false);
    pick('type', 'task');
    expect(isDisabled('sprint')).toBe(false);
    expect(isDisabled('type')).toBe(false);
  });

  it('files an epic with no sprint', async () => {
    sprints.value = [{ code: 'SPRINT-0002', name: 'Second', state: 'planned' }];
    const { form, pick, submit } = useNewTicketModal();
    pick('sprint', 'SPRINT-0002');
    pick('type', 'epic');
    form.value.title = 'An epic';
    await submit();
    expect(create.mock.lastCall[0]).not.toHaveProperty('sprint');
  });
});
