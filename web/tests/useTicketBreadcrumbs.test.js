// @vitest-environment happy-dom
import { effectScope } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const calls = vi.hoisted(() => ({
  open: vi.fn(),
  push: vi.fn(),
  pick: vi.fn(),
  step: vi.fn(),
  flushStep: vi.fn(),
  active: {
    value: { code: 'SPRINT-0004', name: 'Epics, Planning filters and the last of the migration', state: 'active' },
  },
}));
vi.mock('@/composables/useBoard.js', () => ({
  useBoard: () => ({
    tickets: {
      value: [
        { code: 'DEV-0017', type: 'epic', title: 'Plan and track sprints on the web board' },
        { code: 'DEV-0094', type: 'epic', title: 'Migrate the web frontend to the coding style guide' },
        { code: 'DEV-0063', type: 'feature', title: 'Show the sprint' },
      ],
    },
    columnTitle: (c) => c,
    columnDot: () => '',
  }),
}));
vi.mock('@/composables/useSprints.js', () => ({
  useSprints: () => ({
    sprints: {
      value: [
        { code: 'SPRINT-0004', name: 'Epics, Planning filters and the last of the migration', state: 'active' },
        { code: 'SPRINT-0005', name: 'Sprint reports', state: 'planned' },
        { code: 'SPRINT-0003', name: 'Style guide migration', state: 'closed' },
      ],
    },
    active: calls.active,
    loadSprints: () => {},
  }),
}));
vi.mock('@/composables/useTicketRoute.js', () => ({ useTicketRoute: () => ({ open: calls.open }) }));
vi.mock('vue-router', () => ({ useRouter: () => ({ push: calls.push }) }));
vi.mock('@/composables/useFieldSave.js', () => ({
  useFieldSave: () => ({ pick: calls.pick, step: calls.step, flushStep: calls.flushStep }),
}));

import { useTicketBreadcrumbs } from '@/composables/useTicketBreadcrumbs.js';

let scope;

// The breadcrumbs of a ticket with the given fields.
const setup = (fields = {}) => {
  const ticket = { code: 'DEV-0063', type: 'feature', ...fields };
  return scope.run(() => useTicketBreadcrumbs(() => ticket, {}));
};

describe('the breadcrumbs', () => {
  beforeEach(() => {
    scope = effectScope();
  });

  afterEach(() => {
    scope.stop();
    vi.clearAllMocks();
  });

  it('names the epic and the sprint with their titles', () => {
    const { epic, sprint } = setup({ parent: 'DEV-0017', sprint: 'SPRINT-0005' });
    expect(epic.value.label).toBe('Epic: DEV-0017, Plan and track sprints on the web board');
    expect(epic.value.link).toBe('/board/DEV-0017');
    expect(sprint.value.label).toBe('Sprint: SPRINT-0005, Sprint reports');
  });

  it("links the active sprint's crumb to the board and another sprint's to Planning", () => {
    expect(setup({ sprint: 'SPRINT-0004' }).sprint.value.link).toBe('/board');
    expect(setup({ sprint: 'SPRINT-0005' }).sprint.value.link).toBe('/planning');
    expect(setup({ sprint: 'SPRINT-0003' }).sprint.value.link).toBe('/planning');
  });

  it('names an unset epic and sprint as none', () => {
    const { epic, sprint } = setup();
    expect(epic.value).toEqual({ code: '', label: 'Epic: none', link: null });
    expect(sprint.value).toEqual({ code: '', label: 'Sprint: none', link: null });
  });

  it('lists Open, the other epics and No epic, with the parent chosen', () => {
    const { menus } = setup({ parent: 'DEV-0017' });
    const items = menus.value.epic;
    expect(items.map((i) => i.key)).toEqual(['#open', 'DEV-0017', 'DEV-0094', '']);
    expect(items.map((i) => i.label)).toEqual([
      'Open DEV-0017',
      'DEV-0017 Plan and track sprints on the web board',
      'DEV-0094 Migrate the web frontend to the coding style guide',
      'No epic',
    ]);
    expect(items.filter((i) => i.checked).map((i) => i.key)).toEqual(['DEV-0017']);
  });

  it('pins the Open row', () => {
    const items = setup({ parent: 'DEV-0017' }).menus.value.epic;
    expect(items.find((i) => i.key === '#open').pinned).toBe(true);
  });

  it('lists no Open row without a parent', () => {
    const items = setup().menus.value.epic;
    expect(items.map((i) => i.key)).toEqual(['DEV-0017', 'DEV-0094', '']);
    expect(items.filter((i) => i.checked).map((i) => i.key)).toEqual(['']);
  });

  it('gives an epic no epic menu', () => {
    const { isEpic, menus } = setup({ code: 'DEV-0017', type: 'epic' });
    expect(isEpic.value).toBe(true);
    expect(menus.value.epic).toBeNull();
  });

  it('gives an epic no sprint menu', () => {
    expect(setup({ type: 'epic' }).menus.value.sprint).toBeNull();
  });

  it('gives an epic left in a sprint no sprint menu', () => {
    expect(setup({ type: 'epic', sprint: 'SPRINT-0005' }).menus.value.sprint).toBeNull();
  });

  it('lists Show on the board first for the active sprint', () => {
    const items = setup({ sprint: 'SPRINT-0004' }).menus.value.sprint;
    expect(items.map((i) => i.key)).toEqual(['#board', 'SPRINT-0004', 'SPRINT-0005', '']);
    expect(items[0].label).toBe('Show SPRINT-0004 on the board');
    expect(items.filter((i) => i.checked).map((i) => i.key)).toEqual(['SPRINT-0004']);
  });

  it('lists no Show item for a sprint that is not active or for no sprint', () => {
    for (const sprint of ['SPRINT-0005', 'SPRINT-0003', undefined]) {
      expect(setup({ sprint }).menus.value.sprint.every((i) => i.key !== '#board')).toBe(true);
    }
  });

  it('lists no Show item and links the crumb to Planning before the sprints load', () => {
    const loaded = calls.active.value;
    calls.active.value = null;
    try {
      const { menus, sprint } = setup({ sprint: 'SPRINT-0004' });
      expect(menus.value.sprint.every((i) => i.key !== '#board')).toBe(true);
      expect(sprint.value.link).toBe('/planning');
    } finally {
      calls.active.value = loaded;
    }
  });

  it('opens the epic for Open and the board for Show', () => {
    const { pick } = setup({ parent: 'DEV-0017', sprint: 'SPRINT-0004' });
    pick('epic', '#open');
    pick('sprint', '#board');
    expect(calls.open).toHaveBeenCalledWith('DEV-0017');
    expect(calls.push).toHaveBeenCalledWith('/board');
    expect(calls.pick).not.toHaveBeenCalled();
  });

  it('opens the menu of the chip that matches the crumb', () => {
    const epic = { value: { open: vi.fn() } };
    const sprint = { value: { open: vi.fn() } };
    const ticket = { code: 'DEV-0063', type: 'feature' };
    const { open } = scope.run(() => useTicketBreadcrumbs(() => ticket, {}, { epic, sprint }));
    open('sprint');
    expect(sprint.value.open).toHaveBeenCalledTimes(1);
    expect(epic.value.open).not.toHaveBeenCalled();
  });

  it('names an epic that is not on the board and a sprint that has not loaded by their codes', () => {
    const { epic, sprint } = setup({ parent: 'DEV-0099', sprint: 'SPRINT-0002' });
    expect(epic.value.label).toBe('Epic: DEV-0099');
    expect(sprint.value.label).toBe('Sprint: SPRINT-0002');
  });

  it('scrolls the chip into view before it opens the menu', () => {
    const order = [];
    const element = { scrollIntoView: vi.fn(() => order.push('scroll')) };
    const sprint = { value: { open: vi.fn(() => order.push('open')), element } };
    const ticket = { code: 'DEV-0063', type: 'feature' };
    const { open } = scope.run(() => useTicketBreadcrumbs(() => ticket, {}, { sprint }));
    open('sprint');
    expect(element.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
    expect(order).toEqual(['scroll', 'open']);
  });

  it('saves parent for the epic crumb and sprint for the sprint crumb', () => {
    const { pick } = setup({ parent: 'DEV-0017', sprint: 'SPRINT-0005' });
    pick('epic', 'DEV-0094');
    pick('sprint', '');
    expect(calls.pick.mock.calls).toEqual([
      ['parent', 'DEV-0094'],
      ['sprint', ''],
    ]);
  });

  it('names the type', () => {
    expect(setup({ type: 'bug' }).type.value.label).toBe('Type: Bug');
  });

  it('lists the four types with the current one chosen', () => {
    const items = setup({ type: 'bug' }).menus.value.type;
    expect(items.map((i) => i.key)).toEqual(['feature', 'task', 'bug', 'epic']);
    expect(items.filter((i) => i.checked).map((i) => i.key)).toEqual(['bug']);
  });

  it('gives an epic a type menu', () => {
    const { menus } = setup({ code: 'DEV-0017', type: 'epic' });
    expect(menus.value.type.map((i) => i.key)).toEqual(['feature', 'task', 'bug', 'epic']);
    expect(menus.value.type.filter((i) => i.checked).map((i) => i.key)).toEqual(['epic']);
    expect(menus.value.epic).toBeNull();
  });

  it('saves a type pick and a type step as the type', () => {
    const { pick, step, flushStep } = setup();
    pick('type', 'task');
    step('feature');
    flushStep();
    expect(calls.pick).toHaveBeenCalledWith('type', 'task');
    expect(calls.step).toHaveBeenCalledWith('type', 'feature');
    expect(calls.flushStep).toHaveBeenCalledTimes(1);
  });

  it('opens the type menu', () => {
    const element = { scrollIntoView: vi.fn() };
    const type = { value: { open: vi.fn(), element } };
    const ticket = { code: 'DEV-0063', type: 'feature' };
    const { open } = scope.run(() => useTicketBreadcrumbs(() => ticket, {}, { type }));
    open('type');
    expect(element.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(type.value.open).toHaveBeenCalledTimes(1);
  });
});
