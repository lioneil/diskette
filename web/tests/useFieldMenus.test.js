import { describe, expect, it } from 'vitest';
import { useFieldMenus } from '@/composables/useFieldMenus.js';

const { typeItems, priorityItems, laneItems, assigneeItems, sprintItems } = useFieldMenus();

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

  it('lists the team with a handle, then Unassigned', () => {
    const team = [{ handle: 'ada' }, { name: 'No handle' }, { handle: 'grace' }];
    expect(keys(assigneeItems(team, ''))).toEqual(['ada', 'grace', '']);
    expect(checked(assigneeItems(team, ''))).toEqual(['']);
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
});
