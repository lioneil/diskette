// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'diskette.planning.epics';
const COLUMNS = [
  { name: 'backlog' },
  { name: 'todo' },
  { name: 'done', resolved: true },
  { name: 'archived', resolved: true, hidden: true },
];
const SPRINTS = [
  { code: 'SPRINT-0003', name: 'Third', state: 'closed' },
  { code: 'SPRINT-0004', name: 'Fourth', state: 'closed' },
  { code: 'SPRINT-0005', name: 'Fifth', state: 'active' },
  { code: 'SPRINT-0006', name: 'Sixth', state: 'planned' },
];

const epic = (code, extra = {}) => ({ code, title: code, column: 'todo', type: 'epic', ...extra });
const task = (code, extra = {}) => ({ code, title: code, column: 'todo', type: 'task', parent: 'E-2', ...extra });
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
  const { useAnnounce } = await import('@/composables/useAnnounce.js');
  return { ...usePlanningEpics(), announced: useAnnounce().message };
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

  it('filters by code or title, ignoring case and spaces, done epics included', async () => {
    const { text, shownOpen, shownDone } = await load(five());
    text.value = 'e-2';
    expect(codes(shownOpen.value)).toEqual(['E-2']);
    text.value = ' SPRINT ';
    expect(codes(shownOpen.value)).toEqual(['E-2']);
    expect(codes(shownDone.value)).toEqual(['E-1']);
  });

  it('opens the Done heading while a done epic matches', async () => {
    const first = await load(five());
    first.text.value = 'archive';
    expect(first.doneShown.value).toBe(true);
    expect(first.countText.value).toBe('1 of 5');
    first.text.value = '';
    expect(first.doneShown.value).toBe(false);

    const second = await load(five());
    second.toggleDone();
    second.text.value = 'archive';
    second.text.value = '';
    expect(second.doneShown.value).toBe(true);
  });

  it('ignores a press on the Done heading while a match holds it open', async () => {
    const { text, toggleDone, doneShown } = await load(five());
    text.value = 'archive';
    toggleDone();
    await nextTick();
    expect(doneShown.value).toBe(true);
    text.value = '';
    await nextTick();
    expect(doneShown.value).toBe(false);
    expect(saved()['/work/a'].done).toBe(false);
  });

  it('says none and noMatch', async () => {
    const empty = await load([]);
    expect(empty.none.value).toBe(true);
    const { text, noMatch, countText, none } = await load(five());
    expect(none.value).toBe(false);
    expect(noMatch.value).toBe(false);
    expect(countText.value).toBe('5');
    text.value = 'zzz';
    expect(noMatch.value).toBe(true);
    expect(countText.value).toBe('0 of 5');
  });

  it('lists the visible codes, done ones only while the Done heading is open', async () => {
    const { visibleCodes, toggleDone } = await load(five());
    expect(visibleCodes.value).toEqual(['E-2', 'E-3', 'E-4']);
    toggleDone();
    expect(visibleCodes.value).toEqual(['E-2', 'E-3', 'E-4', 'E-1', 'E-5']);
  });

  it('marks the matching text', async () => {
    const { text, marked } = await load(five());
    text.value = ' PLAN ';
    expect(marked('Plan sprints')).toEqual([{ text: 'Plan', mark: true }, { text: ' sprints' }]);
  });
});

describe('the tickets of an epic', () => {
  beforeEach(() => localStorage.clear());

  const mine = () => [
    epic('E-2'),
    task('t1', { sprint: 'SPRINT-0005', rank: 2048 }),
    task('t2', { sprint: 'SPRINT-0005', rank: 1024 }),
    task('t3', { sprint: 'SPRINT-0006' }),
    task('t4', { column: 'done' }),
    task('t5', { sprint: 'SPRINT-0003' }),
  ];

  it("groups an epic's tickets", async () => {
    const { groupsFor, closedFor } = await load(mine());
    const groups = groupsFor('E-2');
    expect(groups.map((g) => g.title)).toEqual(['Fifth', 'Sixth', 'Backlog']);
    expect(groups[0].state).toBe('Active');
    expect(codes(groups[0].tickets)).toEqual(['t2', 't1']);
    expect(codes(groups[2].tickets)).toEqual(['t4']);
    const closed = closedFor('E-2');
    expect(closed.count).toBe(1);
    expect(closed.groups.map((g) => g.key)).toEqual(['SPRINT-0003']);
  });

  it('leaves out a group with no ticket of the epic', async () => {
    const { groupsFor, closedFor } = await load([epic('E-2'), epic('E-3'), task('t1')]);
    expect(groupsFor('E-2').map((g) => g.key)).toEqual(['backlog']);
    expect(groupsFor('E-3')).toEqual([]);
    expect(closedFor('E-3').count).toBe(0);
  });

  it('lists the closed sprints newest first', async () => {
    const { closedFor } = await load([
      epic('E-2'),
      task('t1', { sprint: 'SPRINT-0003' }),
      task('t2', { sprint: 'SPRINT-0004' }),
    ]);
    expect(closedFor('E-2').groups.map((g) => g.key)).toEqual(['SPRINT-0004', 'SPRINT-0003']);
  });
});

describe('what the Epics card keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the expanded epics and the Done heading for the folder', async () => {
    const { toggle, toggleDone, text } = await load(five());
    toggle('E-2');
    toggleDone();
    text.value = 'plan';
    await nextTick();
    expect(saved()).toEqual({ '/work/a': { expanded: ['E-2'], done: true } });
    expect(localStorage.length).toBe(1);
  });

  it('restores for the same folder and not for another', async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ '/work/a': { expanded: ['E-2'] }, '/work/b': { expanded: ['E-3'], done: true } }),
    );
    const { isExpanded, doneShown } = await load(five(), '/work/a');
    expect(isExpanded('E-2')).toBe(true);
    expect(isExpanded('E-3')).toBe(false);
    expect(doneShown.value).toBe(false);
  });

  it('keeps the defaults for what it cannot read', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': { expanded: 'E-2', done: 'yes' } }));
    const first = await load(five());
    expect(first.isExpanded('E-2')).toBe(false);
    expect(first.doneShown.value).toBe(false);

    localStorage.setItem(KEY, 'not json');
    const second = await load(five());
    expect(second.isExpanded('E-2')).toBe(false);
    expect(second.doneShown.value).toBe(false);

    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const third = await load(five());
    get.mockRestore();
    expect(third.isExpanded('E-2')).toBe(false);
    expect(third.doneShown.value).toBe(false);
  });

  it('drops an epic the project no longer has', async () => {
    localStorage.setItem(KEY, JSON.stringify({ '/work/a': { expanded: ['E-2', 'E-9'] } }));
    await load(five());
    expect(saved()['/work/a'].expanded).toEqual(['E-2']);
  });

  it('expands and collapses an epic', async () => {
    const { expand, collapse, isExpanded, toggle } = await load(five());
    expand('E-2');
    expand('E-2');
    expect(isExpanded('E-2')).toBe(true);
    collapse('E-2');
    expect(isExpanded('E-2')).toBe(false);
    toggle('E-3');
    expect(isExpanded('E-3')).toBe(true);
  });
});

describe('announcing the matching epics', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  const said = async (ms = 500) => {
    await vi.advanceTimersByTimeAsync(ms);
    await nextTick();
  };

  it('announces the matching epics after a pause', async () => {
    const { text, announced } = await load(five());
    text.value = 'e-2';
    await said();
    expect(announced.value).toBe('1 epic matches');
    text.value = 'e-';
    await said();
    expect(announced.value).toBe('5 epics match');
    text.value = 'zzz';
    await said();
    expect(announced.value).toBe('No epics match');
    text.value = '';
    await said();
    expect(announced.value).toBe('No epics match');
  });

  it('announces once for two edits within the pause', async () => {
    const { text, announced } = await load(five());
    text.value = 'e';
    await said(300);
    text.value = 'e-3';
    await said(300);
    expect(announced.value).toBe('');
    await said(200);
    expect(announced.value).toBe('1 epic matches');
  });
});
