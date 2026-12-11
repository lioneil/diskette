import { toValue } from 'vue';
import IconArchive from '@/components/icons/IconArchive.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import { useFieldMenus } from '@/composables/useFieldMenus.js';
import { useMeta } from '@/composables/useMeta.js';

// Prefixes the key of each item with the field it sets, so a pick says which field it is for.
const prefixed = (kind) => (it) => ({ ...it, key: `${kind}:${it.key}` });

/**
 * The items of the Priority and Assign to submenus of a selection of tickets, shown by a selection bar and by the card
 * or row menu of a selected ticket. Each is a list of radio rows keyed `priority:` or `assignee:`, with the row checked
 * that every selected ticket shares, and none checked when they differ.
 *
 * @param {import('vue').MaybeRefOrGetter<string[]>} selected - The codes of the selected tickets.
 * @param {(code: string) => object | undefined} cardOf - The lookup of a ticket's card, undefined when it is gone.
 * @returns {{
 *   priorityItems: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   assigneeItems: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   removalItems: (options?: { disabled?: boolean }) => import('@/composables/useDropMenu.js').MenuItem[],
 *   pickOf: (key: string) => { field: 'priority' | 'assignee', value: string } | null,
 * }} The functions that list the items of the Priority and the Assign to menus for the selection, the Archive and
 *   Delete permanently rows (disabled while a batch runs), and the split of a `priority:` or `assignee:` key into its
 *   field and value (null for any other key).
 */
export const useBatchItems = (selected, cardOf) => {
  const { meta } = useMeta();
  const fieldMenus = useFieldMenus();

  // The value every selected ticket shares for field, or null when they differ, so no item is checked.
  const shared = (field) => {
    const values = new Set(toValue(selected).map((code) => cardOf(code)?.[field] ?? ''));
    return values.size === 1 ? [...values][0] : null;
  };

  const priorityItems = () => fieldMenus.radio(fieldMenus.priorityItems(shared('priority'))).map(prefixed('priority'));
  const assigneeItems = () =>
    fieldMenus.radio(fieldMenus.assigneeItems(meta.value?.team ?? [], shared('assignee'))).map(prefixed('assignee'));

  const removalItems = ({ disabled = false } = {}) => [
    { key: 'archive', label: 'Archive', icon: IconArchive, disabled },
    { key: 'delete', label: 'Delete permanently', icon: IconTrash2, danger: true, disabled },
  ];

  // Splits a key at its first colon, so a value that holds one stays whole.
  const pickOf = (key) => {
    const [field, ...rest] = key.split(':');
    return field === 'priority' || field === 'assignee' ? { field, value: rest.join(':') } : null;
  };

  return { priorityItems, assigneeItems, removalItems, pickOf };
};
