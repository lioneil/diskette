import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ ask: null }));
vi.mock('@/composables/useConfirmDialog.js', () => ({ useConfirmDialog: () => ({ ask: (o) => fake.ask(o) }) }));

import { useTicketRemoval } from '@/composables/useTicketRemoval.js';

const writes = { archive: vi.fn(), remove: vi.fn() };

beforeEach(() => {
  fake.ask = vi.fn(async () => true);
  writes.archive = vi.fn(async () => true);
  writes.remove = vi.fn(async () => true);
});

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
