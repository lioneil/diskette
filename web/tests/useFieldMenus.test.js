import { describe, expect, it } from 'vitest';
import { useFieldMenus } from '@/composables/useFieldMenus.js';

const { typeItems, priorityItems, laneItems, assigneeItems, sprintItems, epicItems } = useFieldMenus();

const keys = (items) => items.map((it) => it.key);
const checked = (items) => items.filter((it) => it.checked).map((it) => it.key);

describe('useFieldMenus', () => {
  it('offers every type and priority and marks the current one', () => {
    expect(keys(typeItems('bug'))).toEqual(['feature', 'task', 'bug', 'epic']);
    expect(typeItems('bug').find((it) => it.key === 'bug').label).toBe('Bug');
    expect(checked(priorityItems('High'))).toEqual(['High']);
    expect(keys(priorityItems('High'))).toEqual(['Critical', 'High', 'Medium', 'Low', 'Trivial']);
  });

  it('lists the shown lanes with their titles and dots and marks the current one', () => {
    const columns = [{ name: 'backlog' }, { name: 'in-progress' }, { name: 'archive', hidden: true }];
    const items = laneItems(columns, 'in-progress');
    expect(keys(items)).toEqual(['backlog', 'in-progress']);
    expect(items.map((it) => it.label)).toEqual(['Backlog', 'In progress']);
    expect(items.every((it) => it.dot)).toBe(true);
    expect(checked(items)).toEqual(['in-progress']);
  });

  it('disables every lane but the one a ticket follows, and none without it', () => {
    const columns = [{ name: 'backlog' }, { name: 'in-progress' }, { name: 'done' }];
    const items = laneItems(columns, 'in-progress', 'in-progress');
    expect(checked(items)).toEqual(['in-progress']);
    expect(items.filter((it) => it.disabled).map((it) => it.key)).toEqual(['backlog', 'done']);
    expect(items.filter((it) => it.disabled).every((it) => it.hint === 'Follows its tickets')).toBe(true);
    expect(laneItems(columns, 'in-progress').some((it) => it.disabled)).toBe(false);
  });

  it('lists the team with a handle, then Unassigned', () => {
    const team = [{ handle: 'ada' }, { name: 'No handle' }, { handle: 'grace' }];
    expect(keys(assigneeItems(team, ''))).toEqual(['ada', 'grace', '']);
    expect(checked(assigneeItems(team, ''))).toEqual(['']);
  });

  it('pins Unassigned', () => {
    const items = assigneeItems([{ handle: 'ada' }, { handle: 'grace' }], 'ada');
    expect(items.filter((it) => it.pinned).map((it) => it.key)).toEqual(['']);
    expect(items.at(-1).pinned).toBe(true);
  });

  it('keeps the pin when the checked item changes', () => {
    const team = [{ handle: 'ada' }];
    expect(assigneeItems(team, '').at(-1).pinned).toBe(true);
    expect(assigneeItems(team, 'ada').at(-1).pinned).toBe(true);
    expect(epicItems([], 'E-1').at(-1).pinned).toBe(true);
  });

  it('offers the planned and active sprints, then No sprint', () => {
    const sprints = [
      { code: 'S-1', name: 'Done one', state: 'closed' },
      { code: 'S-2', name: 'Now', state: 'active' },
      { code: 'S-3', name: 'Next', state: 'planned' },
    ];
    const items = sprintItems(sprints, 'S-2');
    expect(items.map((it) => it.label)).toEqual(['S-2 Now', 'S-3 Next', 'No sprint']);
    expect(checked(items)).toEqual(['S-2']);
  });

  describe('epicItems', () => {
    const tickets = [
      { code: 'E-1', type: 'epic', title: 'Checkout' },
      { code: 'T-1', type: 'task', title: 'Pay' },
      { code: 'E-2', type: 'epic', title: 'Search' },
    ];

    it('lists the epics, then No epic, and marks the current one', () => {
      const items = epicItems(tickets, 'E-2');
      expect(keys(items)).toEqual(['E-1', 'E-2', '']);
      expect(items.map((it) => it.label)).toEqual(['E-1 Checkout', 'E-2 Search', 'No epic']);
      expect(checked(items)).toEqual(['E-2']);
    });

    it('pins No epic', () => {
      const items = epicItems(tickets, 'E-2');
      expect(items.filter((it) => it.pinned).map((it) => it.key)).toEqual(['']);
    });

    it('leaves out the ticket named by except', () => {
      expect(keys(epicItems(tickets, '', 'E-1'))).toEqual(['E-2', '']);
    });

    it('marks No epic when there is no current epic', () => {
      expect(checked(epicItems(tickets, ''))).toEqual(['']);
    });

    it('lists only No epic for a project with no epic', () => {
      expect(keys(epicItems([tickets[1]], ''))).toEqual(['']);
    });

    it('marks nothing for a current epic it does not list', () => {
      expect(checked(epicItems(tickets, 'E-9'))).toEqual([]);
    });
  });
});
