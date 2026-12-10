import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningBatch } from '@/composables/usePlanningBatch.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';

// Prefixes the key of each item with the field it sets, so a pick says which field it is for.
const prefixed = (kind) => (it) => ({ ...it, key: `${kind}:${it.key}` });

/**
 * The items of the Priority and Assignee submenus of the Planning selection, shown by the selection bar and by the row
 * menu of a selected row. Each is a list of radio rows keyed `priority:` or `assignee:`, with the row checked that
 * every selected ticket shares, and none checked when they differ.
 *
 * @returns {{
 *   priorityItems: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   assigneeItems: () => import('@/composables/useDropMenu.js').MenuItem[],
 * }} The functions that list the items of the Priority and the Assignee menus for the selection.
 */
export const usePlanningBatchItems = () => {
  const { meta } = useMeta();
  const { selected } = usePlanningSelection();
  const { cardOf } = usePlanningBatch();
  const fieldMenus = useFieldMenus();

  // The value every selected ticket shares for field, or null when they differ, so no item is checked.
  const shared = (field) => {
    const values = new Set(selected.value.map((code) => cardOf(code)?.[field] ?? ''));
    return values.size === 1 ? [...values][0] : null;
  };

  const priorityItems = () => fieldMenus.radio(fieldMenus.priorityItems(shared('priority'))).map(prefixed('priority'));
  const assigneeItems = () =>
    fieldMenus.radio(fieldMenus.assigneeItems(meta.value?.team ?? [], shared('assignee'))).map(prefixed('assignee'));

  return { priorityItems, assigneeItems };
};
