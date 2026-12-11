import IconArchive from '@/components/icons/IconArchive.vue';
import IconColumns3 from '@/components/icons/IconColumns3.vue';
import IconSignal from '@/components/icons/IconSignal.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import IconUser from '@/components/icons/IconUser.vue';
import { useBatchItems } from '@/composables/useBatchItems.js';
import { useBoardBatch } from '@/composables/useBoardBatch.js';
import { useBoardBatchEdits } from '@/composables/useBoardBatchEdits.js';
import { useBoardBatchMoves } from '@/composables/useBoardBatchMoves.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardTargets } from '@/composables/useBoardTargets.js';
import { useMeta } from '@/composables/useMeta.js';

/**
 * The card menu of a selection: a writer who opens the menu on one of two or more selected cards gets a heading with
 * the count, Move to, Priority and Assign to (submenus that set the field of the whole selection), and Archive and
 * Delete permanently, which ask first and act on the whole selection. All of them are disabled while a batch runs.
 *
 * @returns {{
 *   isBatch: (code: string) => boolean,
 *   items: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   pick: (code: string, key: string) => boolean,
 *   menuLabel: (code: string) => string | undefined,
 * }} Whether the menu opened on a card acts on the whole selection, the items of that menu, the handler that takes a
 *   picked key for the selection and says whether it did, and the accessible name of the menu (undefined when it is
 *   not the selection's).
 */
export const useBoardSelectionMenu = () => {
  const { canWrite } = useMeta();
  const { isSelected, count, selected } = useBoardSelection();
  const { moveTo, isBusy } = useBoardBatchMoves();
  const { targets, columnFor } = useBoardTargets();
  const { setField, archive, remove } = useBoardBatchEdits();
  const { priorityItems, assigneeItems } = useBatchItems(selected, useBoardBatch().cardOf);

  const isBatch = (code) => canWrite.value && isSelected(code) && count.value >= 2;

  const items = () => [
    { heading: true, label: `${count.value} tickets` },
    {
      key: 'move-to',
      label: 'Move to',
      icon: IconColumns3,
      submenu: targets(),
      submenuLabel: `Move ${count.value} tickets to`,
      disabled: isBusy.value,
    },
    { separator: true },
    {
      key: 'priority',
      label: 'Priority',
      icon: IconSignal,
      submenu: priorityItems(),
      submenuLabel: `Priority of ${count.value} tickets`,
      disabled: isBusy.value,
    },
    {
      key: 'assignee',
      label: 'Assign to',
      icon: IconUser,
      submenu: assigneeItems(),
      submenuLabel: `Assign ${count.value} tickets to`,
      disabled: isBusy.value,
    },
    { separator: true },
    { key: 'archive', label: 'Archive', icon: IconArchive, disabled: isBusy.value },
    { key: 'delete', label: 'Delete permanently', icon: IconTrash2, danger: true, disabled: isBusy.value },
  ];

  const pick = (code, key) => {
    if (!isBatch(code)) return false;
    if (key.startsWith('lane:')) {
      const column = columnFor(key);
      if (column) moveTo(column);
    } else if (key === 'archive') archive();
    else if (key === 'delete') remove();
    else {
      const [field, ...rest] = key.split(':');
      if (field === 'priority' || field === 'assignee') setField(field, rest.join(':'));
    }
    return true;
  };

  const menuLabel = (code) => (isBatch(code) ? `Actions for ${count.value} tickets` : undefined);

  return { isBatch, items, pick, menuLabel };
};
