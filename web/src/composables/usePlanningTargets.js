import { usePlanningGroups } from '@/composables/usePlanningGroups.js';

/**
 * The Move to sprint items of the Planning page: the open and planned sprints in order, then a separator and the
 * backlog, as radio items with the active sprint badged.
 *
 * @returns {{
 *   targets: (from?: { code: string } | null) => import('@/composables/useDropMenu.js').MenuItem[],
 * }} The items for the groups, with the one named by `from` ticked; none is ticked when `from` is omitted or null, as
 *   for a selection that spans groups.
 */
export const usePlanningTargets = () => {
  const { groupsInOrder } = usePlanningGroups();

  const targets = (from = null) => {
    const list = groupsInOrder().map((g) => ({
      key: `to:${g.code}`,
      label: g.code === 'backlog' ? 'Backlog' : g.code,
      role: 'menuitemradio',
      checked: from ? g.code === from.code : false,
      badge: g.state === 'active' ? 'Active' : undefined,
    }));
    return list.length && list.at(-1).key === 'to:backlog'
      ? [...list.slice(0, -1), { separator: true }, list.at(-1)]
      : list;
  };

  return { targets };
};
