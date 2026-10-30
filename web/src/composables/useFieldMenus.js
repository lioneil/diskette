import { useFormat } from '@/composables/useFormat.js';

const TYPES = ['feature', 'task', 'bug', 'epic'];
const PRIORITIES = ['Highest', 'High', 'Medium', 'Low', 'Lowest'];

// Marks the item whose key is current as the chosen one.
const mark = (items, current) => items.map((it) => ({ ...it, checked: it.key === current }));

// The menus a ticket's type, priority, assignee and sprint are picked from, the same in the New ticket modal and in
// the drawer. Each takes the value chosen now; the empty choice, Unassigned or No sprint, comes last.
export function useFieldMenus() {
  const { cap } = useFormat();

  const typeItems = (current) =>
    mark(
      TYPES.map((key) => ({ key, label: cap(key), type: key })),
      current,
    );

  const priorityItems = (current) =>
    mark(
      PRIORITIES.map((key) => ({ key, label: key, prio: key.toLowerCase() })),
      current,
    );

  // team is the project's team; a member without a handle cannot be assigned.
  const assigneeItems = (team, current) =>
    mark(
      [
        ...team.filter((m) => m.handle).map((m) => ({ key: m.handle, label: m.handle, handle: m.handle })),
        { key: '', label: 'Unassigned', nobody: true },
      ],
      current,
    );

  // Only a planned or an active sprint takes tickets.
  const sprintItems = (sprints, current) =>
    mark(
      [
        ...sprints
          .filter((s) => s.state === 'planned' || s.state === 'active')
          .map((s) => ({ key: s.code, label: `${s.code} ${s.name}` })),
        { key: '', label: 'No sprint' },
      ],
      current,
    );

  return { mark, typeItems, priorityItems, assigneeItems, sprintItems };
}
