import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';

const TYPES = ['feature', 'task', 'bug', 'epic'];
const PRIORITIES = ['Critical', 'High', 'Medium', 'Low', 'Trivial'];
const FOLLOWS_HINT = 'Follows its tickets';

// Marks the item whose key is current as the chosen one.
const mark = (items, current) => items.map((it) => ({ ...it, checked: it.key === current }));

// Marks each item of a submenu as a radio row.
const radio = (items) => items.map((it) => ({ ...it, role: 'menuitemradio' }));

/**
 * Provides the menus a ticket's type, priority, lane, assignee, sprint and epic are picked from, the same in the New
 * ticket modal and in the drawer. Each takes the value chosen now; the empty choice, Unassigned, No sprint or No epic,
 * comes last.
 *
 * @returns {{
 *   mark: (items: import('@/composables/useDropMenu.js').MenuItem[], current: string) => import('@/composables/useDropMenu.js').MenuItem[],
 *   radio: (items: import('@/composables/useDropMenu.js').MenuItem[]) => import('@/composables/useDropMenu.js').MenuItem[],
 *   typeItems: (current: string) => import('@/composables/useDropMenu.js').MenuItem[],
 *   priorityItems: (current: string) => import('@/composables/useDropMenu.js').MenuItem[],
 *   laneItems: (columns: import('@/api/meta.js').Column[], current: string, follows?: string | null) => import('@/composables/useDropMenu.js').MenuItem[],
 *   assigneeItems: (team: import('@/api/meta.js').Member[], current: string) => import('@/composables/useDropMenu.js').MenuItem[],
 *   sprintItems: (sprints: import('@/api/sprints.js').Sprint[], current: string) => import('@/composables/useDropMenu.js').MenuItem[],
 *   epicItems: (tickets: import('@/api/tickets.js').Ticket[], current: string, except?: string) => import('@/composables/useDropMenu.js').MenuItem[],
 * }} The function that marks the item whose key is current as the chosen one, the function that makes each item of a
 *   submenu a radio row, and the functions that list the items
 *   of the type, priority, lane (a hidden column takes no new tickets, and each lane carries its status dot, and a third argument, follows, disables every lane but that one with the hint
 *   Follows its tickets), assignee
 *   (a member without a handle cannot be assigned) and sprint (only a planned or an active sprint takes tickets) menus,
 *   and of the epic menu (every epic but the ticket named by except, then No epic).
 */
export const useFieldMenus = () => {
  const { cap } = useFormat();
  const { columnTitle, columnDot } = useBoard();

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
        { key: '', label: 'Unassigned', nobody: true, pinned: true },
      ],
      current,
    );

  // A hidden column takes no new tickets. Each lane carries its status dot.
  // With follows set, the ticket's column is that lane alone, so every other lane is disabled.
  const laneItems = (columns, current, follows = null) =>
    mark(
      columns
        .filter((c) => !c.hidden)
        .map((c) => ({
          key: c.name,
          label: columnTitle(c.name),
          dot: columnDot(c.name),
          ...(follows && c.name !== follows ? { disabled: true, hint: FOLLOWS_HINT } : {}),
        })),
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

  // Every epic but the ticket named by except (a ticket cannot be its own parent), then No epic.
  const epicItems = (tickets, current, except = '') =>
    mark(
      [
        ...tickets
          .filter((x) => x.type === 'epic' && x.code !== except)
          .map((x) => ({ key: x.code, label: `${x.code} ${x.title}` })),
        { key: '', label: 'No epic', pinned: true },
      ],
      current,
    );

  return { mark, radio, typeItems, priorityItems, laneItems, assigneeItems, sprintItems, epicItems };
};
