// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { archiveTicket, deleteTicket, editTicket, getTicket } from '@/api/tickets.js';
import { useBoard } from '@/composables/useBoard.js';
import { useBoardBatchEdits } from '@/composables/useBoardBatchEdits.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useToast } from '@/composables/useToast.js';

vi.mock('@/api/tickets.js', () => ({
  editTicket: vi.fn(),
  getTicket: vi.fn(),
  moveTicket: vi.fn(),
  archiveTicket: vi.fn(),
  deleteTicket: vi.fn(),
}));

const confirm = vi.hoisted(() => ({ ask: vi.fn() }));
vi.mock('@/composables/useConfirmDialog.js', () => ({ useConfirmDialog: () => confirm }));

const live = vi.hoisted(() => ({ hold: vi.fn(), release: vi.fn() }));
vi.mock('@/composables/useLiveUpdates.js', () => ({ useLiveUpdates: () => live }));

const columns = [{ name: 'backlog' }, { name: 'todo' }, { name: 'in-progress' }, { name: 'done', resolved: true }];
const ticket = (code, column, rank, extra = {}) => ({
  code,
  title: code,
  column,
  type: 'task',
  priority: 'Medium',
  rank,
  hash: `${code}-h`,
  ...extra,
});

function seed() {
  useMeta().meta.value = { columns, can_write: true };
  const resolved = new Date().toISOString();
  useBoard().tickets.value = [
    ticket('DEV-0001', 'backlog', 1024),
    ticket('DEV-0002', 'todo', 1024),
    ticket('DEV-0003', 'todo', 2048),
    ticket('DEV-0004', 'in-progress', 1024, { priority: 'High' }),
    ticket('DEV-0005', 'done', 1024, { resolved }),
    ticket('DEV-0006', 'done', 2048, { resolved }),
  ];
}

const toasts = () => useToast().toasts.value.map((t) => [t.message, t.kind]);
const card = (code) => useBoard().tickets.value.find((t) => t.code === code);
const select = (...codes) => codes.forEach((c) => useBoardSelection().toggle(c));
const selected = () => useBoardSelection().selected.value;
const refuse = (status, message) => Object.assign(new Error(message), { status });

beforeEach(() => {
  vi.resetAllMocks();
  seed();
  useBoardSelection().clear();
  useBoardView().collapsed.clear();
  useToast().toasts.value = [];
  confirm.ask.mockResolvedValue(true);
  editTicket.mockImplementation(async (code, fields) => ({ ...card(code), ...fields, hash: 'saved' }));
  getTicket.mockImplementation(async (code) => ({ ...card(code) }));
  archiveTicket.mockImplementation(async (code) => {
    useBoard().tickets.value = useBoard().tickets.value.filter((t) => t.code !== code);
    return {};
  });
  deleteTicket.mockResolvedValue({});
});

afterEach(() => {
  useBoardSelection().clear();
  useBoardView().collapsed.clear();
  document.body.innerHTML = '';
});

describe('editing the selected cards', () => {
  it('writes a priority in board order across lanes and skips a card that has it', async () => {
    select('DEV-0004', 'DEV-0002', 'DEV-0001');
    await useBoardBatchEdits().setField('priority', 'High');
    expect(editTicket.mock.calls.map(([code, fields, hash]) => [code, fields, hash])).toEqual([
      ['DEV-0001', { priority: 'High' }, 'DEV-0001-h'],
      ['DEV-0002', { priority: 'High' }, 'DEV-0002-h'],
    ]);
    expect(toasts()).toEqual([['Set priority High on 2 tickets', 'success']]);
  });

  it('keeps a card changed elsewhere selected, shows its new values and names it', async () => {
    select('DEV-0001', 'DEV-0002', 'DEV-0003');
    editTicket.mockImplementation(async (code, fields) => {
      if (code === 'DEV-0002') throw refuse(409, 'changed');
      return { ...card(code), ...fields, hash: 'saved' };
    });
    getTicket.mockImplementation(async (code) => ({
      ...card(code),
      ...(code === 'DEV-0002' ? { title: 'Changed elsewhere' } : {}),
    }));
    await useBoardBatchEdits().setField('priority', 'Low');
    expect(toasts()).toEqual([['Set priority Low on 2 of 3 tickets. DEV-0002 changed elsewhere.', 'warning']]);
    expect(selected()).toContain('DEV-0002');
    expect(card('DEV-0002').title).toBe('Changed elsewhere');
  });
});

describe('removing the selected cards', () => {
  const draw = () => {
    document.body.innerHTML = columns
      .map(
        (c) =>
          `<section data-kanban-column><ul data-column="${c.name}">${useBoard()
            .tickets.value.filter((t) => t.column === c.name)
            .map((t) => `<li><a data-card="${t.code}" tabindex="0"></a></li>`)
            .join('')}</ul><button data-column-toggle></button></section>`,
      )
      .join('');
  };

  it('archives in board order, keeps a refused card selected and focuses the card below the last archived one', async () => {
    draw();
    archiveTicket.mockImplementation(async (code) => {
      if (code === 'DEV-0005') throw refuse(404, 'no ticket DEV-0005');
      useBoard().tickets.value = useBoard().tickets.value.filter((t) => t.code !== code);
      document.querySelector(`[data-card="${code}"]`)?.remove();
      return {};
    });
    select('DEV-0001', 'DEV-0002', 'DEV-0005');
    await useBoardBatchEdits().archive();
    expect(archiveTicket.mock.calls.map(([code]) => code)).toEqual(['DEV-0001', 'DEV-0002', 'DEV-0005']);
    expect(toasts()).toEqual([['Archived 2 of 3 tickets. No ticket DEV-0005.', 'warning']]);
    expect(selected()).toEqual(['DEV-0005']);
    expect(card('DEV-0001')).toBeUndefined();
    expect(card('DEV-0002')).toBeUndefined();
    expect(document.activeElement).toBe(document.querySelector('[data-card="DEV-0003"]'));
  });

  it('sends nothing and keeps the selection when the user cancels', async () => {
    confirm.ask.mockResolvedValue(false);
    select('DEV-0002', 'DEV-0003');
    await useBoardBatchEdits().remove();
    expect(deleteTicket).not.toHaveBeenCalled();
    expect(selected()).toEqual(['DEV-0002', 'DEV-0003']);
    expect(confirm.ask).toHaveBeenCalledWith(expect.objectContaining({ typed: '2' }));
  });
});
