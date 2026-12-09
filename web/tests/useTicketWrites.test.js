import { nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTicket, editTicket, moveTicket } from '@/api/tickets.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useToast } from '@/composables/useToast.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

vi.mock('@/api/tickets.js', () => ({ createTicket: vi.fn(), editTicket: vi.fn(), moveTicket: vi.fn() }));

const card = (code, column, rank) => ({
  code,
  column,
  ...(rank !== undefined && { rank }),
  title: code,
  hash: `${code}-h`,
});

describe('useTicketWrites', () => {
  it('sends a second write on a ticket only once the first has been answered', async () => {
    const { tickets } = useBoard();
    tickets.value = [card('ABC-0001', 'todo', 1), card('ABC-0002', 'todo', 2), card('ABC-0003', 'todo', 3)];
    const answers = [];
    moveTicket.mockImplementation(
      (code, column, position) =>
        new Promise((resolve) => answers.push(() => resolve({ ...card(code, column, position), hash: 'saved' }))),
    );
    const { move } = useTicketWrites();

    const first = move('ABC-0001', 'todo', 1);
    const second = move('ABC-0001', 'todo', 2);
    await Promise.resolve();
    expect(moveTicket).toHaveBeenCalledTimes(1);

    answers[0]();
    await first;
    await vi.waitFor(() => expect(moveTicket).toHaveBeenCalledTimes(2));
    expect(moveTicket.mock.calls.map((c) => c[2])).toEqual([1, 2]);
    answers[1]();
    await second;
  });

  describe('the toast of a create', () => {
    const saved = card('ABC-0101', 'todo', 1);

    beforeEach(() => {
      useBoard().tickets.value = [];
      useToast().toasts.value = [];
      createTicket.mockResolvedValue(saved);
    });

    it('toasts "Created" with the new code by default', async () => {
      await useTicketWrites().create({ title: 'New' });
      expect(useToast().toasts.value.at(-1).message).toBe('Created ABC-0101');
    });

    it('toasts the message the caller builds', async () => {
      await useTicketWrites().create({ title: 'New' }, (s) => `${s.code} added to ABC-0094`);
      expect(useToast().toasts.value.at(-1).message).toBe('ABC-0101 added to ABC-0094');
      expect(useBoard().tickets.value.map((t) => t.code)).toEqual(['ABC-0101']);
    });

    describe('when the server could not reserve the code', () => {
      const copy = "Created ABC-0101, but its code isn't reserved on the remote, so a teammate's ticket may share it.";

      beforeEach(() => createTicket.mockResolvedValue({ ...saved, warning: 'could not reach the remote' }));

      it('shows one warning toast in place of the success toast', async () => {
        await useTicketWrites().create({ title: 'New' });
        expect(useToast().toasts.value.map((t) => [t.kind, t.message])).toEqual([['warning', copy]]);
      });

      it('keeps the warning on screen for 8 seconds', async () => {
        vi.useFakeTimers();
        try {
          useToast().toasts.value = [];
          await useTicketWrites().create({ title: 'New' });
          vi.advanceTimersByTime(7999);
          expect(useToast().toasts.value.map((t) => t.leaving)).toEqual([false]);
          vi.advanceTimersByTime(1);
          expect(useToast().toasts.value.map((t) => t.leaving)).toEqual([true]);
        } finally {
          vi.runAllTimers();
          vi.useRealTimers();
        }
      });

      it('shows it even when the caller builds a message', async () => {
        await useTicketWrites().create({ title: 'New' }, (s) => `${s.code} added to ABC-0094`);
        expect(useToast().toasts.value.map((t) => [t.kind, t.message])).toEqual([['warning', copy]]);
      });

      it('keeps the warning off the card', async () => {
        await useTicketWrites().create({ title: 'New' });
        expect(useBoard().tickets.value[0]).not.toHaveProperty('warning');
      });
    });
  });

  describe('the toast of a move', () => {
    async function moved(...said) {
      const { tickets } = useBoard();
      tickets.value = [card('ABC-0001', 'todo', 1), card('ABC-0002', 'todo', 2)];
      moveTicket.mockImplementation(async (code, column, position) => card(code, column, position));
      const { toasts } = useToast();
      toasts.value = [];
      await useTicketWrites().move('ABC-0001', 'todo', 1, false, ...said);
      return toasts.value.map((t) => t.message);
    }

    it('keeps the usual wording when no text is given', async () => {
      expect(await moved()).toEqual(['Moved ABC-0001 within todo']);
    });

    it('makes no toast for an empty text', async () => {
      expect(await moved('')).toEqual([]);
    });

    it('shows the text it is given', async () => {
      expect(await moved('Shuffled')).toEqual(['Shuffled']);
    });
  });

  it("replaces a card's rank with the saved ticket's rank and clears it when the saved ticket has none", async () => {
    const { tickets } = useBoard();
    tickets.value = [card('ABC-0001', 'todo', 1024)];
    editTicket.mockResolvedValueOnce({ ...card('ABC-0001', 'todo', 2048), hash: 'saved' });
    const { saveEdit } = useTicketWrites();
    await saveEdit('ABC-0001', { title: 'One' }, 'ABC-0001-h', 'Saved');
    expect(tickets.value[0].rank).toBe(2048);
    editTicket.mockResolvedValueOnce({ ...card('ABC-0001', 'todo'), hash: 'saved-again' });
    await saveEdit('ABC-0001', { title: 'Two' }, 'saved', 'Saved');
    expect(tickets.value[0].rank).toBeUndefined();
  });

  describe('the toast of a saved edit', () => {
    async function saved(...extra) {
      useBoard().tickets.value = [{ ...card('ABC-0001', 'todo'), sprint: 'SPRINT-0001' }];
      editTicket.mockResolvedValue({ ...card('ABC-0001', 'todo'), sprint: '', hash: 'saved' });
      const { toasts } = useToast();
      toasts.value = [];
      await useTicketWrites().saveEdit('ABC-0001', { sprint: '' }, 'ABC-0001-h', 'Moved', ...extra);
      return toasts.value[0];
    }

    it('hands the action to the toast', async () => {
      const action = { label: 'Undo', run: vi.fn() };
      expect(await saved(action)).toMatchObject({ message: 'Moved', action });
    });

    it('leaves a toast with no action as it was', async () => {
      expect(await saved()).toMatchObject({ message: 'Moved', action: null });
    });
  });

  describe('an edit saved with an empty text', () => {
    const refused = () => Object.assign(new Error('Could not save.'), { status: 500 });

    beforeEach(() => {
      useBoard().tickets.value = [{ ...card('ABC-0001', 'todo'), title: 'Old' }];
      useToast().toasts.value = [];
    });

    it('makes no toast, applies the preview and resolves the saved ticket', async () => {
      editTicket.mockResolvedValue({ ...card('ABC-0001', 'todo'), title: 'x', hash: 'saved' });
      const result = await useTicketWrites().saveEdit('ABC-0001', { title: 'x' }, 'ABC-0001-h', '');
      expect(useToast().toasts.value).toEqual([]);
      expect(result.saved.hash).toBe('saved');
      expect(useBoard().tickets.value[0].title).toBe('x');
    });

    it('toasts once for a text', async () => {
      editTicket.mockResolvedValue({ ...card('ABC-0001', 'todo'), title: 'x', hash: 'saved' });
      await useTicketWrites().saveEdit('ABC-0001', { title: 'x' }, 'ABC-0001-h', 'Saved');
      expect(useToast().toasts.value.map((t) => t.message)).toEqual(['Saved']);
    });

    it('makes no warning on a refused write, puts the card back and resolves the error', async () => {
      const error = refused();
      editTicket.mockRejectedValue(error);
      const result = await useTicketWrites().saveEdit('ABC-0001', { title: 'x' }, 'ABC-0001-h', '');
      expect(useToast().toasts.value).toEqual([]);
      expect(useBoard().tickets.value[0].title).toBe('Old');
      expect(result).toEqual({ error });
    });

    it('warns with the reason on a refused write for a text', async () => {
      editTicket.mockRejectedValue(refused());
      await useTicketWrites().saveEdit('ABC-0001', { title: 'x' }, 'ABC-0001-h', 'Saved');
      expect(useToast().toasts.value.map((t) => [t.message, t.kind])).toEqual([['Could not save.', 'warning']]);
    });
  });
});

describe('an edit with a position', () => {
  const columns = [{ name: 'todo' }, { name: 'in-progress' }, { name: 'done', resolved: true }];
  const row = (code, extra = {}) => ({
    code,
    column: 'todo',
    title: code,
    sprint: 'SPRINT-0003',
    hash: `${code}-h`,
    ...extra,
  });
  const ranks = () => Object.fromEntries(useBoard().tickets.value.map((t) => [t.code, t.rank]));

  let answer = {};

  // Answers the edit later, so the cards show what was previewed in between.
  function hold() {
    answer = {};
    editTicket.mockImplementation(
      () =>
        new Promise((resolve, reject) => {
          answer.resolve = resolve;
          answer.reject = reject;
        }),
    );
    return answer;
  }

  // An edit still waiting would hold back the next write on its ticket.
  afterEach(async () => {
    answer.resolve?.({ code: 'DEV-0000' });
    await Promise.resolve();
  });

  beforeEach(() => {
    vi.resetAllMocks();
    answer = {};
    useMeta().meta.value = { columns };
    useBoard().tickets.value = [
      row('DEV-0001', { rank: 1024 }),
      row('DEV-0002', { rank: 2048 }),
      row('DEV-0003', { rank: 3072 }),
      row('DEV-0004', { sprint: '' }),
    ];
  });

  it('sends the position in the body and keeps it off the card', async () => {
    editTicket.mockResolvedValue(row('DEV-0004', { hash: 'saved' }));
    await useTicketWrites().saveEdit('DEV-0004', { position: 1 }, 'h');
    expect(editTicket).toHaveBeenCalledWith('DEV-0004', { position: 1 }, 'h');
    expect(useBoard().tickets.value.find((t) => t.code === 'DEV-0004')).not.toHaveProperty('position');
  });

  it('a Planning edit with a position previews through the one order', () => {
    hold();
    useTicketWrites().saveEdit('DEV-0003', { position: 1 }, 'DEV-0003-h');
    expect(useBoard().ordered.value.map((t) => t.code)).toEqual(['DEV-0001', 'DEV-0003', 'DEV-0002', 'DEV-0004']);
    expect(ranks()).toEqual({ 'DEV-0001': 1024, 'DEV-0002': 2048, 'DEV-0003': 1536, 'DEV-0004': undefined });
  });

  it('ranks the unranked rows above a drop into an unranked group', () => {
    useBoard().tickets.value = [row('DEV-0001'), row('DEV-0002'), row('DEV-0003'), row('DEV-0004')];
    hold();
    useTicketWrites().saveEdit('DEV-0004', { sprint: 'SPRINT-0003', position: 2 }, 'h');
    expect(ranks()).toEqual({ 'DEV-0001': 1024, 'DEV-0002': 2048, 'DEV-0003': undefined, 'DEV-0004': 3072 });
  });

  it('puts every previewed rank back on a refusal', async () => {
    const answer = hold();
    const before = ranks();
    const result = useTicketWrites().saveEdit('DEV-0003', { position: 0 }, 'h');
    expect(ranks()).not.toEqual(before);
    answer.reject(Object.assign(new Error('refused'), { status: 422 }));
    expect(await result).toHaveProperty('error');
    expect(ranks()).toEqual(before);
  });

  it('puts every previewed rank back on a conflict and returns it', async () => {
    const answer = hold();
    const before = ranks();
    const result = useTicketWrites().saveEdit('DEV-0003', { position: 0 }, 'h');
    expect(ranks()).not.toEqual(before);
    const conflict = Object.assign(new Error('changed'), { status: 409 });
    answer.reject(conflict);
    expect(await result).toEqual({ conflict });
    expect(ranks()).toEqual(before);
  });

  it('a sprint change with no position keeps the rank', () => {
    hold();
    useTicketWrites().saveEdit('DEV-0001', { sprint: 'SPRINT-0004' }, 'h');
    expect(ranks()['DEV-0001']).toBe(1024);
    expect(ranks()['DEV-0002']).toBe(2048);
  });

  it("previews the ticket and the new sprint's ranks for a sprint change with a position", () => {
    hold();
    useTicketWrites().saveEdit('DEV-0004', { sprint: 'SPRINT-0003', position: 1 }, 'h');
    expect(ranks()).toEqual({ 'DEV-0001': 1024, 'DEV-0002': 2048, 'DEV-0003': 3072, 'DEV-0004': 1536 });
    expect(useBoard().tickets.value[3].sprint).toBe('SPRINT-0003');
  });

  it('keeps the rank of a done ticket sent to the Backlog with a position', () => {
    useBoard().tickets.value = [row('DEV-0001', { column: 'done', rank: 1024 }), row('DEV-0002', { sprint: '' })];
    hold();
    useTicketWrites().saveEdit('DEV-0001', { sprint: '', position: 0 }, 'h');
    expect(ranks()['DEV-0001']).toBe(1024);
  });
});

describe('a lane move', () => {
  const columns = [{ name: 'todo' }, { name: 'done', resolved: true }];
  const row = (code, rank) => ({ code, column: 'todo', title: code, sprint: 'SPRINT-0003', hash: `${code}-h`, rank });
  const codes = () => useBoard().ordered.value.map((t) => t.code);
  const state = () => useBoard().tickets.value.map((t) => [t.code, t.column, t.rank]);
  let answer;

  beforeEach(() => {
    vi.resetAllMocks();
    answer = {};
    useMeta().meta.value = { columns };
    useBoard().tickets.value = [row('A', 1024), row('B', 2048)];
    moveTicket.mockImplementation(() => new Promise((resolve, reject) => Object.assign(answer, { resolve, reject })));
  });

  afterEach(async () => {
    answer.resolve?.({ code: 'Z' });
    await Promise.resolve();
  });

  it('a lane move previews the ranks and the new column', () => {
    useTicketWrites().move('B', 'todo', 0);
    const [a, b] = [useBoard().tickets.value[0], useBoard().tickets.value[1]];
    expect(codes()).toEqual(['B', 'A']);
    expect(b.rank).toBeGreaterThan(0);
    expect(b.rank).toBeLessThan(1024);
    expect(a.rank).toBe(1024);
  });

  it('a lane move shows on the Planning group', () => {
    useTicketWrites().move('B', 'todo', 0);
    expect(
      usePlanningGroups()
        .rowsFor({ code: 'SPRINT-0003' })
        .map((t) => t.code),
    ).toEqual(['B', 'A']);
  });

  it('a refused move puts the order back', async () => {
    const before = state();
    const moving = useTicketWrites().move('B', 'done', 0);
    expect(state()).not.toEqual(before);
    answer.reject(new Error('refused'));
    await moving;
    expect(state()).toEqual(before);
  });

  it('a refused move puts the neighbors ranks back', async () => {
    useBoard().tickets.value = [row('A', 1), row('B', 2), row('C', 3)];
    const before = state();
    const moving = useTicketWrites().move('C', 'todo', 1);
    expect(state()).not.toEqual(before);
    answer.reject(new Error('refused'));
    await moving;
    expect(state()).toEqual(before);
  });

  it('a column change with no position keeps the rank', () => {
    useTicketWrites().move('A', 'done', null);
    expect(state()[0]).toEqual(['A', 'done', 1024]);
  });
});

describe('the resolved time of a moved card', () => {
  const lanes = [
    { name: 'todo', resolved: false },
    { name: 'done', resolved: true },
    { name: 'closed', resolved: true },
  ];
  const doneLane = () => useBoardView().viewColumns.value.find((c) => c.name === 'done');
  const find = (code) => useBoard().tickets.value.find((t) => t.code === code);
  let answer;

  beforeEach(() => {
    vi.resetAllMocks();
    answer = {};
    useMeta().meta.value = { columns: lanes };
    useBoard().tickets.value = [
      card('ABC-0001', 'todo', 1),
      { ...card('ABC-0002', 'done', 1), resolved: '2020-01-01T00:00:00.000Z' },
      { ...card('ABC-0003', 'closed', 1), resolved: '2020-01-01T00:00:00.000Z' },
    ];
    moveTicket.mockImplementation(() => new Promise((resolve, reject) => Object.assign(answer, { resolve, reject })));
  });

  afterEach(async () => {
    answer.resolve?.({ code: 'ABC-0000' });
    await Promise.resolve();
  });

  it('shows a card moved into a resolved lane before the server answers', async () => {
    useTicketWrites().move('ABC-0001', 'done', null);
    expect(doneLane().tickets.map((t) => t.code)).toContain('ABC-0001');
  });

  it('puts the old column back and no resolved time when the move is refused', async () => {
    const moving = useTicketWrites().move('ABC-0001', 'done', null);
    answer.reject(new Error('refused'));
    await moving;
    expect(find('ABC-0001').column).toBe('todo');
    expect(find('ABC-0001')).not.toHaveProperty('resolved');
  });

  it('clears the resolved time of a card moved out of a resolved lane, and restores it when refused', async () => {
    const moving = useTicketWrites().move('ABC-0002', 'todo', null);
    expect(find('ABC-0002')).not.toHaveProperty('resolved');
    answer.reject(new Error('refused'));
    await moving;
    expect(find('ABC-0002').column).toBe('done');
    expect(find('ABC-0002').resolved).toBe('2020-01-01T00:00:00.000Z');
  });

  it('keeps the resolved time of a card moved between resolved lanes', () => {
    useTicketWrites().move('ABC-0003', 'done', null);
    expect(find('ABC-0003').resolved).toBe('2020-01-01T00:00:00.000Z');
  });
});

describe('the epic of a moved card', () => {
  const lanes = [
    { name: 'backlog' },
    { name: 'todo' },
    { name: 'in-progress', started: true },
    { name: 'review', started: true },
    { name: 'done', resolved: true },
    { name: 'archived', resolved: true, hidden: true },
  ];
  const find = (code) => useBoard().tickets.value.find((t) => t.code === code);
  let answer;

  // Sets the board to an epic E in epicColumn, with a child A in review and a child B in done.
  const setup = (epicColumn = 'in-progress') => {
    answer = {};
    vi.resetAllMocks();
    useMeta().meta.value = { columns: lanes };
    useBoard().tickets.value = [
      { ...card('E', epicColumn, 1), type: 'epic' },
      { ...card('A', 'review', 2), parent: 'E' },
      { ...card('B', 'done', 3), parent: 'E', resolved: '2020-01-01T00:00:00.000Z' },
      card('F', 'todo', 4),
    ];
    useAnnounce().message.value = '';
    moveTicket.mockImplementation(() => new Promise((resolve, reject) => Object.assign(answer, { resolve, reject })));
  };

  afterEach(async () => {
    answer.resolve?.({ code: 'ABC-0000' });
    await Promise.resolve();
  });

  it('moves with the last ticket that finishes, and says so once the server accepts', async () => {
    setup();
    const moving = useTicketWrites().move('A', 'done', null);
    expect(find('E').column).toBe('done');
    expect(find('E').resolved).toBeTypeOf('string');
    await nextTick();
    expect(useAnnounce().message.value).not.toBe('E moved to Done');
    answer.resolve(card('A', 'done', 2));
    await moving;
    await vi.waitFor(() => expect(useAnnounce().message.value).toBe('E moved to Done'));
  });

  it('goes back to its column and says nothing when the server refuses', async () => {
    setup();
    const moving = useTicketWrites().move('A', 'done', null);
    answer.reject(new Error('refused'));
    await moving;
    expect(find('E').column).toBe('in-progress');
    expect(find('E')).not.toHaveProperty('resolved');
    expect(useAnnounce().message.value).not.toBe('E moved to Done');
  });

  it('moves the open epic with its card, and puts it back when the server refuses', async () => {
    setup();
    const open = ref({ ...find('E') });
    const moving = useTicketWrites(open).move('A', 'done', null);
    expect(open.value.column).toBe('done');
    answer.reject(new Error('refused'));
    await moving;
    expect(open.value.column).toBe('in-progress');
  });

  it('leaves an archived epic alone', () => {
    setup('archived');
    useTicketWrites().move('A', 'done', null);
    expect(find('E').column).toBe('archived');
  });

  it('patches no other card for a ticket with no parent', () => {
    setup();
    useTicketWrites().move('F', 'done', null);
    expect(find('E').column).toBe('in-progress');
  });
});
