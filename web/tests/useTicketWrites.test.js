import { describe, expect, it, vi } from 'vitest';
import { moveTicket } from '@/api/tickets.js';
import { useBoard } from '@/composables/useBoard.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

vi.mock('@/api/tickets.js', () => ({ moveTicket: vi.fn() }));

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
});
