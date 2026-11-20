// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'diskette.planning.epics';
const COLUMNS = [
  { name: 'backlog' },
  { name: 'todo' },
  { name: 'done', resolved: true },
  { name: 'archived', resolved: true, hidden: true },
];
const SPRINTS = [{ code: 'SPRINT-0005', name: 'Fifth', state: 'active' }];

const epic = (code, extra = {}) => ({ code, title: code, column: 'todo', type: 'epic', ...extra });
const codes = (rows) => rows.map((t) => t.code);

// A fresh copy of the modules each time, since the state is created when they load.
async function load(tickets = [], dir = '/work/a') {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir, columns: COLUMNS };
  useSprints().sprints.value = SPRINTS;
  useSprints().isLoaded.value = true;
  useBoard().tickets.value = tickets;
  await nextTick();
  const { usePlanningEpics } = await import('@/composables/usePlanningEpics.js');
  return usePlanningEpics();
}

const five = () => [
  epic('E-1', { rank: 1024, column: 'done', title: 'Sprint archive' }),
  epic('E-2', { rank: 2048, title: 'Plan sprints' }),
  epic('E-3', { rank: 3072 }),
  epic('E-4'),
  epic('E-5', { column: 'done', rank: 4096 }),
];
const saved = () => JSON.parse(localStorage.getItem(KEY));

describe('the epics of the Planning page', () => {
  beforeEach(() => localStorage.clear());

  it('lists open epics in planning order and done epics apart', async () => {
    const { open, done, epics } = await load([
      epic('E-3', { rank: 3072 }),
      epic('E-1', { rank: 1024, column: 'done' }),
      epic('E-2', { rank: 2048 }),
      epic('E-4'),
    ]);
    expect(codes(open.value)).toEqual(['E-2', 'E-3', 'E-4']);
    expect(codes(done.value)).toEqual(['E-1']);
    expect(codes(epics.value)).toEqual(['E-2', 'E-3', 'E-4', 'E-1']);
  });

  it('leaves an epic in a hidden column out', async () => {
    const { open, done } = await load([epic('E-1'), epic('E-9', { column: 'archived' })]);
    expect(codes(open.value)).toEqual(['E-1']);
    expect(done.value).toEqual([]);
  });

  it('says none for a project with no epic', async () => {
    const empty = await load([]);
    expect(empty.none.value).toBe(true);
    const { none, epics } = await load(five());
    expect(none.value).toBe(false);
    expect(epics.value).toHaveLength(5);
  });

  it('lists the visible codes, done ones only while the Done heading is open', async () => {
    const { visibleCodes, toggleDone } = await load(five());
    expect(visibleCodes.value).toEqual(['E-2', 'E-3', 'E-4']);
    toggleDone();
    expect(visibleCodes.value).toEqual(['E-2', 'E-3', 'E-4', 'E-1', 'E-5']);
  });

  it('narrows the open and the done epics by code or title, trimmed and ignoring case', async () => {
    const { open, done, query } = await load(five());
    query.value = 'PLAN SPR';
    expect(codes(open.value)).toEqual(['E-2']);
    expect(codes(done.value)).toEqual([]);
    query.value = 'SPRINT ARCHIVE';
    expect(codes(open.value)).toEqual([]);
    expect(codes(done.value)).toEqual(['E-1']);
    query.value = '  e-5 ';
    expect(codes(open.value)).toEqual([]);
    expect(codes(done.value)).toEqual(['E-5']);
  });

  it('keeps every epic in epics and none while a query narrows the lists', async () => {
    const { epics, none, query } = await load(five());
    query.value = 'zzz';
    expect(epics.value).toHaveLength(5);
    expect(none.value).toBe(false);
  });

  it('says hasNoMatch only when the project has epics and none matches', async () => {
    const { hasNoMatch, query } = await load(five());
    expect(hasNoMatch.value).toBe(false);
    query.value = 'zzz';
    expect(hasNoMatch.value).toBe(true);
    query.value = 'archive';
    expect(hasNoMatch.value).toBe(false);
    const empty = await load([]);
    empty.query.value = 'zzz';
    expect(empty.hasNoMatch.value).toBe(false);
  });

  it('lists only the matching visible codes', async () => {
    const { visibleCodes, toggleDone, query } = await load(five());
    toggleDone();
    query.value = 'e-';
    expect(visibleCodes.value).toEqual(['E-2', 'E-3', 'E-4', 'E-1', 'E-5']);
    query.value = 'e-5';
    expect(visibleCodes.value).toEqual(['E-5']);
    query.value = 'plan';
    expect(visibleCodes.value).toEqual(['E-2']);
  });

  it("shows the Done heading only by the viewer's choice", async () => {
    const { done, doneShown, toggleDone } = await load(five());
    expect(done.value).toHaveLength(2);
    expect(doneShown.value).toBe(false);
    toggleDone();
    expect(doneShown.value).toBe(true);
  });
});

describe('what the Epics card keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the Done heading for the folder', async () => {
    const { toggleDone } = await load(five());
    toggleDone();
    await nextTick();
    expect(saved()).toEqual({ '/work/a': { done: true } });
    expect(localStorage.length).toBe(1);
  });

  it('ignores a saved expanded value', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': { expanded: ['E-1'], done: true } }));
    const { doneShown, toggleDone } = await load(five());
    expect(doneShown.value).toBe(true);
    toggleDone();
    await nextTick();
    expect(saved()).toEqual({ '/work/a': { done: false } });
  });

  it('restores for the same folder and not for another', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': { done: true }, '/work/b': { done: false } }));
    const { doneShown } = await load(five(), '/work/a');
    expect(doneShown.value).toBe(true);
    const other = await load(five(), '/work/c');
    expect(other.doneShown.value).toBe(false);
  });

  it('keeps the defaults for what it cannot read', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': { expanded: 'E-2', done: 'yes' } }));
    const first = await load(five());
    expect(first.doneShown.value).toBe(false);

    localStorage.setItem(KEY, 'not json');
    const second = await load(five());
    expect(second.doneShown.value).toBe(false);

    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const third = await load(five());
    get.mockRestore();
    expect(third.doneShown.value).toBe(false);
  });
});
