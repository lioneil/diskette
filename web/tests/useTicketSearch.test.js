import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { useTicketSearch } from '@/composables/useTicketSearch.js';

const board = ref([
  { code: 'ABC-0001', title: 'First' },
  { code: 'ABC-0002', title: 'Second' },
  { code: 'XYZ-0003', title: 'Third' },
]);
const commands = ref([
  { label: 'Duplicate ticket', icon: {}, run: () => {} },
  { label: 'Open board', icon: {}, run: () => {} },
]);
const recent = ref(['XYZ-0003', 'GONE-0009', 'ABC-0001']);

vi.mock('@/api/tickets.js', () => ({ listTickets: vi.fn(() => Promise.resolve([])) }));
vi.mock('@/composables/useBoard.js', () => ({ useBoard: () => ({ tickets: board }) }));
vi.mock('@/composables/useCommands.js', () => ({ useCommands: () => ({ commands }) }));
vi.mock('@/composables/useRecent.js', () => ({ useRecent: () => ({ recent }) }));
vi.mock('@/composables/useDebounce.js', () => ({ useDebounce: (fn) => fn }));

describe('useTicketSearch', () => {
  it('lists the recently opened tickets that the board holds when the text is empty', () => {
    const { items } = useTicketSearch(ref(''), ref(false));
    expect(items.value.map((t) => t.code)).toEqual(['XYZ-0003', 'ABC-0001']);
  });

  it('lists the board tickets whose code contains the text', () => {
    const { items } = useTicketSearch(ref('abc'), ref(false));
    expect(items.value.map((t) => t.code)).toEqual(['ABC-0001', 'ABC-0002']);
  });

  it('lists the commands whose label contains the text, ignoring case, in command mode', () => {
    const { items } = useTicketSearch(ref('dup'), ref(true));
    expect(items.value.map((c) => c.label)).toEqual(['Duplicate ticket']);
  });

  it('exposes the tickets and the commands apart, and reads the list of the current mode', () => {
    const tickets = useTicketSearch(ref('abc'), ref(false));
    expect(tickets.ticketItems.value.map((t) => t.code)).toEqual(['ABC-0001', 'ABC-0002']);
    expect(tickets.items.value).toEqual(tickets.ticketItems.value);

    const palette = useTicketSearch(ref('dup'), ref(true));
    expect(palette.commandItems.value.map((c) => c.label)).toEqual(['Duplicate ticket']);
    expect(palette.items.value).toEqual(palette.commandItems.value);
  });
});
