// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ ask: null }));
vi.mock('@/composables/useConfirmDialog.js', () => ({ useConfirmDialog: () => ({ ask: (o) => fake.ask(o) }) }));

import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRemoval } from '@/composables/useTicketRemoval.js';

const writes = { archive: vi.fn(), remove: vi.fn() };

beforeEach(() => {
  fake.ask = vi.fn(async () => true);
  writes.archive = vi.fn(async () => true);
  writes.remove = vi.fn(async () => true);
  useMeta().meta.value = {
    dir: '/work/a',
    columns: [{ name: 'todo' }, { name: 'done', resolved: true }, { name: 'archived', resolved: true, hidden: true }],
  };
  useBoard().tickets.value = [];
});

const child = (code, column) => ({ code, title: code, column, type: 'task', priority: 'Medium', parent: 'DEV-0094' });
const epicWith = (columns) => {
  useBoard().tickets.value = [
    { code: 'DEV-0094', title: 'Epic', column: 'todo', type: 'epic', priority: 'Medium' },
    ...columns.map((column, i) => child(`T-${i}`, column)),
  ];
};

describe('confirming an archive', () => {
  it('asks with the archive wording, then archives and resolves true', async () => {
    expect(await useTicketRemoval(writes).confirmArchive('DEV-0042')).toBe(true);
    expect(fake.ask).toHaveBeenCalledWith({
      title: 'Archive DEV-0042?',
      message: 'It moves to the archived column, hidden from the board.',
      action: 'Archive',
    });
    expect(writes.archive).toHaveBeenCalledWith('DEV-0042');
  });

  it('asks with the epic wording for an epic with tickets', async () => {
    epicWith([...Array(26).fill('todo'), 'archived', 'archived']);
    await useTicketRemoval(writes).confirmArchive('DEV-0094');
    expect(fake.ask).toHaveBeenCalledWith({
      title: 'Archive DEV-0094?',
      message: 'Its 26 tickets keep it as their epic.',
      action: 'Archive',
    });
  });

  it('uses the singular for an epic with one ticket', async () => {
    epicWith(['done']);
    await useTicketRemoval(writes).confirmArchive('DEV-0094');
    expect(fake.ask).toHaveBeenCalledWith(expect.objectContaining({ message: 'Its ticket keeps it as its epic.' }));
  });

  it('keeps the plain wording for an epic with no tickets and for any other type', async () => {
    const plain = expect.objectContaining({ message: 'It moves to the archived column, hidden from the board.' });
    epicWith([]);
    await useTicketRemoval(writes).confirmArchive('DEV-0094');
    expect(fake.ask).toHaveBeenLastCalledWith(plain);
    useBoard().tickets.value = [
      { code: 'DEV-0094', title: 'Feature', column: 'todo', type: 'feature', priority: 'Medium' },
      child('T-1', 'todo'),
    ];
    await useTicketRemoval(writes).confirmArchive('DEV-0094');
    expect(fake.ask).toHaveBeenLastCalledWith(plain);
  });

  it('writes nothing and resolves false on a cancel', async () => {
    fake.ask = vi.fn(async () => false);
    expect(await useTicketRemoval(writes).confirmArchive('DEV-0042')).toBe(false);
    expect(writes.archive).not.toHaveBeenCalled();
  });

  it('resolves false when the write is refused', async () => {
    writes.archive = vi.fn(async () => false);
    expect(await useTicketRemoval(writes).confirmArchive('DEV-0042')).toBe(false);
  });
});

describe('confirming a delete', () => {
  it('asks with the delete wording and the code to type, then removes and resolves true', async () => {
    expect(await useTicketRemoval(writes).confirmDelete('DEV-0042')).toBe(true);
    expect(fake.ask).toHaveBeenCalledWith({
      title: 'Delete DEV-0042 permanently?',
      message: "This removes the ticket's folder with its documents and comments.",
      action: 'Delete',
      actionColor: 'error',
      typed: 'DEV-0042',
    });
    expect(writes.remove).toHaveBeenCalledWith('DEV-0042');
  });

  it('writes nothing and resolves false on a cancel', async () => {
    fake.ask = vi.fn(async () => false);
    expect(await useTicketRemoval(writes).confirmDelete('DEV-0042')).toBe(false);
    expect(writes.remove).not.toHaveBeenCalled();
  });

  it('resolves false when the write is refused', async () => {
    writes.remove = vi.fn(async () => false);
    expect(await useTicketRemoval(writes).confirmDelete('DEV-0042')).toBe(false);
  });
});
