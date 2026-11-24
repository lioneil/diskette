import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

const { route, push, create, close, announce, sprints, board, metaRef } = vi.hoisted(() => ({
  // A ref the tests set, so the composable's computeds track it; the useMeta mock creates the ref.
  metaRef: {
    state: null,
    get value() {
      return this.state.value;
    },
    set value(v) {
      this.state.value = v;
    },
  },
  sprints: { value: [] },
  board: {
    tickets: [
      { code: 'E-1', title: 'Checkout', type: 'epic' },
      { code: 'E-2', title: 'Search', type: 'epic' },
      { code: 'T-1', title: 'A task', type: 'task' },
    ],
  },
  route: { path: '/board', params: {}, query: {} },
  push: vi.fn(),
  close: vi.fn(),
  announce: vi.fn(),
  create: vi.fn().mockResolvedValue({ code: 'DEV-0137' }),
}));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));
vi.mock('@/composables/useTicketWrites.js', () => ({ useTicketWrites: () => ({ create }) }));
vi.mock('@/composables/useOverlay.js', () => ({
  useOverlay: () => ({ active: ref(''), open: vi.fn(), close }),
}));
vi.mock('@/composables/useAnnounce.js', () => ({ useAnnounce: () => ({ announce }) }));
vi.mock('@/composables/useMeta.js', () => {
  metaRef.state = ref(null);
  return { useMeta: () => ({ meta: metaRef.state }) };
});
vi.mock('@/composables/useSprints.js', () => ({
  useSprints: () => ({ sprints: ref(sprints.value), loadSprints: vi.fn() }),
}));
vi.mock('@/composables/useBoard.js', () => ({ useBoard: () => ({ columns: ref([]), tickets: ref(board.tickets) }) }));

import { useNewTicketModal } from '@/composables/useNewTicketModal.js';

describe('creating a ticket from the New ticket modal', () => {
  beforeEach(() => {
    push.mockReset();
    close.mockReset();
    announce.mockReset();
    create.mockClear();
    route.path = '/board';
    route.params = {};
    route.query = {};
    sprints.value = [];
    metaRef.value = null;
    useNewTicketModal().form.value = {
      title: '',
      type: 'feature',
      priority: 'Medium',
      assignee: '',
      points: '',
      sprint: '',
      parent: '',
      key: '',
    };
  });

  it('opens the created ticket over the Planning page', async () => {
    route.path = '/planning';
    route.query = { 'type[0]': 'bug' };
    const { form, submit } = useNewTicketModal();
    form.value.title = 'Plan the retro';
    await submit();
    expect(push).toHaveBeenLastCalledWith({ path: '/planning/DEV-0137', query: {} });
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

  it('starts from the blank form when opened with no preset', () => {
    const { form, open } = useNewTicketModal();
    form.value.title = 'Leftover';
    open('');
    expect(form.value).toEqual({
      title: '',
      type: 'feature',
      priority: 'Medium',
      assignee: '',
      points: '',
      sprint: '',
      parent: '',
      key: '',
    });
  });

  it('starts from the preset over the blank form', () => {
    const { form, open } = useNewTicketModal();
    open('', { type: 'epic' });
    expect(form.value.type).toBe('epic');
    expect(form.value.priority).toBe('Medium');
  });

  it('fixes the fields the preset names until the next open', () => {
    const { isDisabled, open } = useNewTicketModal();
    open('', { type: 'epic' });
    expect(isDisabled('type')).toBe(true);
    expect(isDisabled('priority')).toBe(false);
    open('');
    expect(isDisabled('type')).toBe(false);
  });

  it('fixes the sprint to No sprint for an empty preset sprint', () => {
    const { isDisabled, chosen, open } = useNewTicketModal();
    open('', { sprint: '' });
    expect(isDisabled('sprint')).toBe(true);
    expect(chosen('sprint')).toBe('No sprint');
  });

  it('reads New epic while the type is fixed to epic, else New ticket', () => {
    const { title, open, pick } = useNewTicketModal();
    open('', { type: 'epic' });
    expect(title.value).toBe('New epic');
    open('', { sprint: 'S-1' });
    expect(title.value).toBe('New ticket');
    open('');
    expect(title.value).toBe('New ticket');
    pick('type', 'epic');
    expect(title.value).toBe('New ticket');
  });

  it('disables the Epic item of the Type menu while the sprint is fixed', () => {
    const { menus, open } = useNewTicketModal();
    const epic = () => menus.value.type.find((i) => i.key === 'epic');
    open('', { sprint: 'S-1' });
    expect(epic().disabled).toBe(true);
    open('');
    expect(epic().disabled).toBeFalsy();
  });

  it('files a ticket in the fixed sprint', async () => {
    const { form, open, submit } = useNewTicketModal();
    open('', { sprint: 'S-1' });
    form.value.title = 'In a sprint';
    await submit();
    expect(create.mock.lastCall[0].sprint).toBe('S-1');
  });

  it('starts the Epic field at No epic', () => {
    const { form, chosen, open } = useNewTicketModal();
    open('');
    expect(form.value.parent).toBe('');
    expect(chosen('parent')).toBe('No epic');
  });

  it("lists the board's epics and then No epic", () => {
    const { menus } = useNewTicketModal();
    expect(menus.value.parent.map((i) => i.key)).toEqual(['E-1', 'E-2', '']);
  });

  it('fixes the Epic field to the preset epic until the next open', () => {
    const { isDisabled, chosen, open } = useNewTicketModal();
    open('', { parent: 'E-1' });
    expect(isDisabled('parent')).toBe(true);
    expect(chosen('parent')).toBe('E-1 Checkout');
    open('');
    expect(isDisabled('parent')).toBe(false);
    expect(chosen('parent')).toBe('No epic');
  });

  it('disables the Epic field while the type is Epic and clears the parent when Epic is picked', () => {
    const { form, isDisabled, pick } = useNewTicketModal();
    pick('parent', 'E-1');
    pick('type', 'epic');
    expect(form.value.parent).toBe('');
    expect(isDisabled('parent')).toBe(true);
  });

  it('reads a fixed epic that the menu does not list', () => {
    const { chosen, open } = useNewTicketModal();
    open('', { parent: 'E-9' });
    expect(chosen('parent')).toBe('E-9');
  });

  it('disables the Epic item of the Type menu while the Epic field is fixed', () => {
    const { menus, open } = useNewTicketModal();
    const epic = () => menus.value.type.find((i) => i.key === 'epic');
    open('', { parent: 'E-1' });
    expect(epic().disabled).toBe(true);
    expect(epic().hint).toBe('An epic cannot be filed under an epic');
    open('');
    expect(epic().disabled).toBeUndefined();
  });

  it('gives the disabled Epic item no hint while only the sprint is fixed', () => {
    const { menus, open } = useNewTicketModal();
    open('', { sprint: 'S-1' });
    expect(menus.value.type.find((i) => i.key === 'epic').hint).toBeUndefined();
  });

  it('sends the chosen epic as parent', async () => {
    const { form, submit } = useNewTicketModal();
    form.value.parent = 'E-2';
    form.value.title = 'Under an epic';
    await submit();
    expect(create.mock.lastCall[0]).toMatchObject({ parent: 'E-2' });
  });

  it('sends no parent key when no epic is chosen', async () => {
    const { form, submit } = useNewTicketModal();
    form.value.title = 'Loose';
    await submit();
    expect('parent' in create.mock.lastCall[0]).toBe(false);
  });

  describe('with several keys', () => {
    beforeEach(() => {
      metaRef.value = { key: 'DEV', keys: ['DEV', 'ABC'] };
    });

    it('starts the Key field at the default key on every open', () => {
      const { form, open, pick, close: shut } = useNewTicketModal();
      open('todo');
      expect(form.value.key).toBe('DEV');
      pick('key', 'ABC');
      shut();
      open('todo');
      expect(form.value.key).toBe('DEV');
    });

    it('lists every key in the Key menu', () => {
      const { menus, open } = useNewTicketModal();
      open('todo');
      expect(menus.value.key.map((i) => i.label)).toEqual(['DEV', 'ABC']);
      expect(menus.value.key.find((i) => i.checked).label).toBe('DEV');
    });

    it('files the ticket under the picked key', async () => {
      const { form, open, pick, submit } = useNewTicketModal();
      open('todo');
      pick('key', 'ABC');
      form.value.title = 'Under ABC';
      await submit();
      expect(create.mock.lastCall[0]).toMatchObject({ key: 'ABC' });
    });

    it('reports several keys', () => {
      expect(useNewTicketModal().hasSeveralKeys.value).toBe(true);
    });

    it('starts the Key field at the default key when it is listed last', () => {
      metaRef.value = { key: 'DEV', keys: ['ABC', 'DEV'] };
      const { form, open } = useNewTicketModal();
      open('todo');
      expect(form.value.key).toBe('DEV');
    });

    it('follows a meta that changes after the composable is created', () => {
      metaRef.value = { key: 'DEV', keys: ['DEV'] };
      const { hasSeveralKeys, menus } = useNewTicketModal();
      expect(hasSeveralKeys.value).toBe(false);
      expect(menus.value.key.map((i) => i.label)).toEqual(['DEV']);
      metaRef.value = { key: 'DEV', keys: ['DEV', 'ABC'] };
      expect(hasSeveralKeys.value).toBe(true);
      expect(menus.value.key.map((i) => i.label)).toEqual(['DEV', 'ABC']);
    });
  });

  it('sends no key with one key', async () => {
    metaRef.value = { key: 'DEV', keys: ['DEV'] };
    const { form, hasSeveralKeys, open, submit } = useNewTicketModal();
    open('todo');
    form.value.title = 'One key';
    await submit();
    expect(hasSeveralKeys.value).toBe(false);
    expect('key' in create.mock.lastCall[0]).toBe(false);
  });

  describe('after a create', () => {
    const preset = async (open, params) => {
      route.params = params;
      const { form, submit } = useNewTicketModal();
      open();
      form.value.title = 'From the epic';
      await submit();
    };

    it('stays on the epic after a create from its drawer', async () => {
      const { open } = useNewTicketModal();
      await preset(() => open('', { parent: 'E-1' }), { code: 'E-1' });
      expect(push).not.toHaveBeenCalled();
      expect(close).toHaveBeenCalled();
      expect(announce).toHaveBeenCalledWith('DEV-0137 added to E-1');
      expect(create.mock.lastCall[1]({ code: 'DEV-0137' })).toBe('DEV-0137 added to E-1');
    });

    it('opens the new ticket when the preset epic is not the open ticket', async () => {
      const { open } = useNewTicketModal();
      await preset(() => open('', { parent: 'E-1' }), { code: 'E-2' });
      expect(push).toHaveBeenCalledWith({ path: '/board/DEV-0137', query: {} });
      expect(announce).not.toHaveBeenCalled();
      expect(create.mock.lastCall[1]).toBeUndefined();
    });

    it('opens the new ticket when the epic was chosen by hand', async () => {
      const { open, form } = useNewTicketModal();
      await preset(
        () => {
          open('');
          form.value.parent = 'E-1';
        },
        { code: 'E-1' },
      );
      expect(push).toHaveBeenCalledWith({ path: '/board/DEV-0137', query: {} });
      expect(announce).not.toHaveBeenCalled();
    });

    it('shows nothing and stays open when the create is refused', async () => {
      create.mockResolvedValueOnce(null);
      const { open } = useNewTicketModal();
      await preset(() => open('', { parent: 'E-1' }), { code: 'E-1' });
      expect(close).not.toHaveBeenCalled();
      expect(push).not.toHaveBeenCalled();
      expect(announce).not.toHaveBeenCalled();
    });
  });
});
