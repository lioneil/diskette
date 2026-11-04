// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  listSprints: vi.fn(),
  createSprint: vi.fn(),
  editSprint: vi.fn(),
  startSprint: vi.fn(),
  completeSprint: vi.fn(),
}));
vi.mock('@/api/sprints.js', () => api);
vi.mock('@/api/tickets.js', () => ({ listTickets: () => Promise.resolve([]) }));
vi.mock('@/api/meta.js', () => ({
  getMeta: () => Promise.resolve({ name: 'Demo', dir: '/w', columns: [], team: [], can_write: true }),
}));

const columns = [{ name: 'backlog' }, { name: 'done', resolved: true }];
const ticket = (code, extra = {}) => ({
  code,
  title: `Title ${code}`,
  column: 'backlog',
  type: 'task',
  priority: 'Medium',
  ...extra,
});
const now = { code: 'SPRINT-0002', name: 'Now', state: 'active' };
const next = { code: 'SPRINT-0003', name: 'Cart fixes', state: 'planned' };
const tickets = [
  ticket('DEV-0009', { sprint: 'SPRINT-0002', column: 'done', points: 2 }),
  ticket('DEV-0010', { sprint: 'SPRINT-0002', points: 5 }),
  ticket('DEV-0011', { sprint: 'SPRINT-0002', points: 3 }),
];

async function load(sprints, board = tickets) {
  vi.resetModules();
  api.listSprints.mockResolvedValue(sprints);
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns, team: [], can_write: true };
  useSprints().sprints.value = sprints;
  useBoard().tickets.value = board;
  const { useConfirmDialog } = await import('@/composables/useConfirmDialog.js');
  const { useSprintActions } = await import('@/composables/useSprintActions.js');
  return { confirm: useConfirmDialog(), actions: (sprint) => useSprintActions(() => sprint) };
}

describe('starting a sprint', () => {
  beforeEach(() => Object.values(api).forEach((fn) => fn.mockReset()));

  it('sends one start for a double press, and is busy until the server answers', async () => {
    const { confirm, actions } = await load([next]);
    let answer;
    api.startSprint.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const first = actions(next);
    const second = actions(next);
    const pressed = first.start();
    confirm.confirm();
    await Promise.resolve();
    await Promise.resolve();
    expect(first.busy.value).toBe(true);
    expect(second.busy.value).toBe(true);
    await second.start();
    expect(confirm.request.value).toBeNull();
    expect(api.startSprint).toHaveBeenCalledTimes(1);
    answer({ ...next, state: 'active' });
    await pressed;
    expect(first.busy.value).toBe(false);
  });

  it('is no longer busy when the start fails', async () => {
    const { confirm, actions } = await load([next]);
    api.startSprint.mockRejectedValue(new Error('refused'));
    const { busy, start } = actions(next);
    const pressed = start();
    confirm.confirm();
    await pressed;
    expect(busy.value).toBe(false);
  });

  it('sends nothing when another sprint became active while it asked', async () => {
    const { confirm, actions } = await load([next]);
    const pressed = actions(next).start();
    const { useSprints } = await import('@/composables/useSprints.js');
    useSprints().sprints.value = [now, next];
    confirm.confirm();
    await pressed;
    expect(api.startSprint).not.toHaveBeenCalled();
  });

  it('is blocked by the active sprint, and a press does nothing', async () => {
    const { actions } = await load([now, next]);
    const { startReason, start } = actions(next);
    expect(startReason.value).toBe('Complete SPRINT-0002 first');
    await start();
    expect(api.startSprint).not.toHaveBeenCalled();
  });

  it('starts a planned sprint when none is active, and focuses its chevron', async () => {
    document.body.innerHTML = '<article data-group="SPRINT-0003"><button data-chevron></button></article>';
    api.startSprint.mockResolvedValue({ code: 'SPRINT-0003', scope_points: 1 });
    const { confirm, actions } = await load([next], []);
    const { startReason, start } = actions(next);
    expect(startReason.value).toBe('');
    const pressed = start();
    confirm.confirm();
    await pressed;
    expect(api.startSprint).toHaveBeenCalledWith('SPRINT-0003');
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(document.querySelector('[data-chevron]'));
  });
});

describe('the start confirmation', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 2, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  const cart = { ...next, start: '2026-11-15', end: '2026-11-28', goal: 'Fix the cart.' };
  const cartTickets = [
    ticket('DEV-0021', { sprint: 'SPRINT-0003', points: 5 }),
    ticket('DEV-0022', { sprint: 'SPRINT-0003', points: 9 }),
    ticket('DEV-0023', { sprint: 'SPRINT-0003' }),
  ];

  it('sends nothing on Cancel', async () => {
    const { confirm, actions } = await load([next]);
    const pressed = actions(next).start();
    confirm.cancel();
    await pressed;
    expect(api.startSprint).not.toHaveBeenCalled();
  });

  it('asks with the sprint, its tickets and its dates, length and scope', async () => {
    const { confirm, actions } = await load([cart], cartTickets);
    const pressed = actions(cart).start();
    const ask = confirm.request.value;
    expect(ask.title).toBe('Start SPRINT-0003?');
    expect(ask.action).toBe('Start sprint');
    expect(ask.message).toBe('It becomes the active sprint, committed to 3 tickets, 14 points.');
    expect(ask.items).toEqual([
      { code: 'DEV-0021', title: 'Title DEV-0021', points: 5 },
      { code: 'DEV-0022', title: 'Title DEV-0022', points: 9 },
      { code: 'DEV-0023', title: 'Title DEV-0023', points: null },
    ]);
    expect(ask.subject.name).toBe('Cart fixes');
    expect(ask.subject.badges).toEqual(['SPRINT-0003', 'Planned']);
    expect(ask.subject.text).toBe('Fix the cart.');
    expect(ask.subject.facts.map((f) => [f.label, f.value, f.note])).toEqual([
      ['Dates', 'Nov 15 to Nov 28', 'Begins in 13 days'],
      ['Length', '14 days', undefined],
      ['Scope', '3 tickets, 14 points', undefined],
    ]);
    confirm.cancel();
    await pressed;
  });

  it('shows today and two weeks on for an undated sprint with no tickets', async () => {
    const { confirm, actions } = await load([next], []);
    const pressed = actions(next).start();
    const ask = confirm.request.value;
    expect(ask.message).toBe('It becomes the active sprint, committed to no tickets.');
    expect(ask.subject.text).toBe('');
    expect(ask.subject.facts).toEqual([
      { label: 'Dates', value: 'Nov 2 to Nov 15', note: 'Set when it starts' },
      { label: 'Length', value: '14 days' },
      { label: 'Scope', value: '0 tickets, 0 points' },
    ]);
    confirm.cancel();
    await pressed;
  });

  it('says one day in the singular, and gives no note for a sprint that began', async () => {
    const tomorrow = { ...next, start: '2026-11-03', end: '2026-11-03' };
    const began = { ...next, start: '2026-11-01', end: '2026-11-14' };
    const { confirm, actions } = await load([tomorrow]);
    const pressed = actions(tomorrow).start();
    expect(confirm.request.value.subject.facts[0].note).toBe('Begins in 1 day');
    expect(confirm.request.value.subject.facts[1].value).toBe('1 day');
    confirm.cancel();
    await pressed;
    const again = actions(began).start();
    expect(confirm.request.value.subject.facts[0]).toEqual({ label: 'Dates', value: 'Nov 1 to Nov 14' });
    confirm.cancel();
    await again;
  });
});

describe('completing a sprint', () => {
  beforeEach(() => Object.values(api).forEach((fn) => fn.mockReset()));

  it('asks with the open tickets and where they go, and completes on confirm', async () => {
    document.body.innerHTML = '<article data-group="SPRINT-0003"><button data-chevron></button></article>';
    api.completeSprint.mockResolvedValue({
      code: 'SPRINT-0002',
      done_points: 2,
      moved: [{ code: 'DEV-0010', to: 'SPRINT-0003' }],
    });
    const { confirm, actions } = await load([now, next]);
    const finished = actions(now).complete();
    expect(confirm.request.value.title).toBe('Complete SPRINT-0002?');
    expect(confirm.request.value.action).toBe('Complete sprint');
    expect(confirm.request.value.message).toBe('Move 2 open tickets (8 points) to SPRINT-0003 Cart fixes');
    expect(confirm.request.value.items).toEqual([
      { code: 'DEV-0010', title: 'Title DEV-0010', points: 5 },
      { code: 'DEV-0011', title: 'Title DEV-0011', points: 3 },
    ]);
    confirm.confirm();
    await finished;
    expect(api.completeSprint).toHaveBeenCalledWith('SPRINT-0002');
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(document.querySelector('[data-chevron]'));
  });

  it('changes nothing on Cancel', async () => {
    const { confirm, actions } = await load([now, next]);
    const finished = actions(now).complete();
    confirm.cancel();
    await finished;
    expect(api.completeSprint).not.toHaveBeenCalled();
  });

  it('names the backlog when no sprint is planned, and says one ticket in the singular', async () => {
    const { confirm, actions } = await load([now], [ticket('DEV-0010', { sprint: 'SPRINT-0002', points: 5 })]);
    const finished = actions(now).complete();
    expect(confirm.request.value.message).toBe('Move 1 open ticket (5 points) to the backlog');
    confirm.cancel();
    await finished;
  });

  it('says every ticket is done when none is open', async () => {
    const { confirm, actions } = await load([now, next], [tickets[0]]);
    const finished = actions(now).complete();
    expect(confirm.request.value.message).toBe('Every ticket is done.');
    expect(confirm.request.value.items).toEqual([]);
    confirm.cancel();
    await finished;
  });

  it('focuses the backlog when the open tickets went there', async () => {
    document.body.innerHTML = '<article data-group="backlog"><button data-chevron></button></article>';
    api.completeSprint.mockResolvedValue({ code: 'SPRINT-0002', done_points: 2, moved: [{ code: 'DEV-0010' }] });
    const { confirm, actions } = await load([now], [ticket('DEV-0010', { sprint: 'SPRINT-0002' })]);
    const finished = actions(now).complete();
    confirm.confirm();
    await finished;
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(document.querySelector('[data-chevron]'));
  });
});
