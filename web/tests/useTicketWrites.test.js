import { describe, expect, it, vi } from 'vitest';
import { editTicket, moveTicket } from '@/api/tickets.js';
import { useBoard } from '@/composables/useBoard.js';
import { useToast } from '@/composables/useToast.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

vi.mock('@/api/tickets.js', () => ({ editTicket: vi.fn(), moveTicket: vi.fn() }));

const card = (code, column, order) => ({ code, column, order, title: code, hash: `${code}-h` });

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
    tickets.value = [{ ...card('ABC-0001', 'todo', 1), rank: 1024 }];
    editTicket.mockResolvedValueOnce({ ...card('ABC-0001', 'todo', 1), rank: 2048, hash: 'saved' });
    const { saveEdit } = useTicketWrites();
    await saveEdit('ABC-0001', { title: 'One' }, 'ABC-0001-h', 'Saved');
    expect(tickets.value[0].rank).toBe(2048);
    editTicket.mockResolvedValueOnce({ ...card('ABC-0001', 'todo', 1), hash: 'saved-again' });
    await saveEdit('ABC-0001', { title: 'Two' }, 'saved', 'Saved');
    expect(tickets.value[0].rank).toBeUndefined();
  });

  describe('the toast of a saved edit', () => {
    async function saved(...extra) {
      useBoard().tickets.value = [{ ...card('ABC-0001', 'todo', 1), sprint: 'SPRINT-0001' }];
      editTicket.mockResolvedValue({ ...card('ABC-0001', 'todo', 1), sprint: '', hash: 'saved' });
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
});
