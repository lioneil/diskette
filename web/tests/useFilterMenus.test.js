import { describe, expect, it } from 'vitest';
import { useFilterMenus } from '@/composables/useFilterMenus.js';
import { useTicketView } from '@/composables/useTicketView.js';

const { NONE } = useTicketView();
const { buildMenus } = useFilterMenus();
const empty = { type: [], priority: [], assignee: [], label: [], sprint: [], column: [] };
const tickets = [
  { type: 'bug', priority: 'Low', assignee: 'bo', labels: ['b'], sprint: 'S2' },
  { type: 'feature', priority: 'Urgent', assignee: 'al', labels: ['a'], sprint: 'S1' },
  { type: 'task', priority: 'Critical' },
];

describe('useFilterMenus', () => {
  it('builds the menus in the order of the keys', () => {
    const menus = buildMenus(tickets, empty, ['label', 'type', 'sprint']);
    expect(menus.map((m) => m.key)).toEqual(['label', 'type', 'sprint']);
    expect(menus.map((m) => m.label)).toEqual(['Label', 'Type', 'Sprint']);
    expect(menus[1].options).toEqual([
      { value: 'bug', label: 'Bug', type: 'bug' },
      { value: 'feature', label: 'Feature', type: 'feature' },
      { value: 'task', label: 'Task', type: 'task' },
    ]);
  });

  it('sorts priorities by rank with an unknown one last', () => {
    const [menu] = buildMenus(tickets, empty, ['priority']);
    expect(menu.options.map((o) => o.value)).toEqual(['Critical', 'Low', 'Urgent']);
    expect(menu.options[0].prio).toBe('critical');
  });

  it('adds Unassigned and No sprint after the names', () => {
    const [assignee, sprint] = buildMenus(tickets, empty, ['assignee', 'sprint']);
    expect(assignee.options.map((o) => o.value)).toEqual(['al', 'bo', NONE]);
    expect(assignee.options.at(-1)).toEqual({ value: NONE, label: 'Unassigned', nobody: true, pinned: true });
    expect(sprint.options.map((o) => o.value)).toEqual(['S1', 'S2', NONE]);
    expect(sprint.options.at(-1).label).toBe('No sprint');
  });

  it('makes the Assignee, Label and Sprint menus searchable with their names', () => {
    const menus = buildMenus(tickets, empty, ['assignee', 'label', 'sprint', 'type', 'priority', 'column']);
    const [assignee, label, sprint, ...others] = menus;
    expect([assignee, label, sprint].map((m) => m.searchable)).toEqual([true, true, true]);
    expect([assignee, label, sprint].map((m) => m.searchAriaLabel)).toEqual([
      'Search assignees',
      'Search labels',
      'Search sprints',
    ]);
    for (const m of others) {
      expect(m.searchable).toBeUndefined();
      expect(m.searchAriaLabel).toBeUndefined();
    }
  });

  it('pins Unassigned and No sprint', () => {
    const [assignee, label, sprint] = buildMenus(tickets, empty, ['assignee', 'label', 'sprint']);
    expect(assignee.options.filter((o) => o.pinned).map((o) => o.value)).toEqual([NONE]);
    expect(sprint.options.filter((o) => o.pinned).map((o) => o.value)).toEqual([NONE]);
    expect(label.options.some((o) => o.pinned)).toBe(false);
  });

  it('offers a chosen value that no ticket has any more', () => {
    const [menu] = buildMenus(tickets, { ...empty, label: ['zzz'] }, ['label']);
    expect(menu.options.map((o) => o.value)).toEqual(['a', 'b', 'zzz']);
  });

  it('offers the given columns, then a chosen column the project no longer has', () => {
    const [menu] = buildMenus(tickets, { ...empty, column: ['gone'] }, ['column'], { columns: ['backlog', 'done'] });
    expect(menu.options.map((o) => o.value)).toEqual(['backlog', 'done', 'gone']);
    expect(menu.options.map((o) => o.label)).toEqual(['Backlog', 'Done', 'Gone']);
  });

  it('leaves noDataText off the Assignee, Sprint and Column menus', () => {
    const menus = buildMenus(tickets, empty, ['assignee', 'sprint', 'column', 'type'], { columns: [] });
    expect(menus.map((m) => m.noDataText)).toEqual([undefined, undefined, undefined, 'No types']);
    expect(menus.map((m) => 'noDataText' in m)).toEqual([false, false, false, true]);
  });
});
