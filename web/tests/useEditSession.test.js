import { afterEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { useEditSession } from '@/composables/useEditSession.js';

const ticket = ref({ code: 'ABC-0001', hash: 'h1', title: 'Cache the config' });

// The store's side of a title edit: every save is refused because the file changed on disk, unless saved is set.
function store(saved = null) {
  return {
    saveEdit: vi.fn(async () => (saved ? { saved } : { conflict: { hash: 'h2' } })),
    isOwn: async () => false,
  };
}

function sourceOf(writes) {
  return {
    name: 'title',
    read: () => ({ hash: ticket.value.hash, value: ticket.value.title }),
    save: (title, hash, said) => writes.saveEdit(ticket.value.code, { title }, hash, said),
    code: ticket.value.code,
    isOwn: writes.isOwn,
  };
}

function clipboard(works) {
  const writeText = vi.fn(() => (works ? Promise.resolve() : Promise.reject(new Error('not a secure context'))));
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  return writeText;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useEditSession', () => {
  it('keeps a refused edit open when Copy mine cannot reach the clipboard', async () => {
    clipboard(false);
    const session = useEditSession(sourceOf(store()));
    session.start();
    await session.save('Cache it once');
    expect(session.state.value).toBe('conflict');

    expect(await session.copyMine('Cache it once')).toBe(false);
    expect(session.state.value).toBe('conflict');
  });

  it('ends a refused edit once Copy mine has put it on the clipboard', async () => {
    const writeText = clipboard(true);
    const session = useEditSession(sourceOf(store()));
    session.start();
    await session.save('Cache it once');

    expect(await session.copyMine('Cache it once')).toBe(true);
    expect(writeText).toHaveBeenCalledWith('Cache it once');
    expect(session.state.value).toBe('idle');
  });

  it('sends one write when a save is asked for again while the first is in flight', async () => {
    const writes = store({ code: 'ABC-0001', hash: 'h2' });
    const session = useEditSession(sourceOf(writes));
    session.start();
    const results = await Promise.all([session.save('Cache it once'), session.save('Cache it once')]);

    expect(results).toEqual([true, true]);
    expect(writes.saveEdit).toHaveBeenCalledTimes(1);
  });
});
