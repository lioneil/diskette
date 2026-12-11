import IconColumns3 from '@/components/icons/IconColumns3.vue';
import { useBoardBatchMoves } from '@/composables/useBoardBatchMoves.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardTargets } from '@/composables/useBoardTargets.js';
import { useMeta } from '@/composables/useMeta.js';

/**
 * The card menu of a selection: a writer who opens the menu on one of two or more selected cards gets a heading with
 * the count and Move to, which moves the whole selection. Move to is disabled while a batch runs.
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
  const { isSelected, count } = useBoardSelection();
  const { moveTo, isBusy } = useBoardBatchMoves();
  const { targets, columnFor } = useBoardTargets();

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
  ];

  const pick = (code, key) => {
    if (!isBatch(code) || !key.startsWith('lane:')) return false;
    const column = columnFor(key);
    if (column) moveTo(column);
    return true;
  };

  const menuLabel = (code) => (isBatch(code) ? `Actions for ${count.value} tickets` : undefined);

  return { isBatch, items, pick, menuLabel };
};
