import { useBoard } from '@/composables/useBoard.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useFieldMenus } from '@/composables/useFieldMenus.js';

// The start of the key of each lane item, so a picked key can be told from the menu's other keys.
const PREFIX = 'lane:';

/**
 * The lanes a batch of selected cards can move to: the lanes the board shows and does not collapse, as radio rows of a
 * menu with none checked.
 *
 * @returns {{
 *   targets: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   columnFor: (key: string) => string | undefined,
 * }} The function that lists the lanes as menu items keyed `lane:` and the column name, and the function that gives
 *   the column name of a picked key (undefined for any other key).
 */
export const useBoardTargets = () => {
  const { columns } = useBoard();
  const { openColumns } = useBoardView();
  const { laneItems, radio } = useFieldMenus();

  const targets = () => {
    const shown = new Set(openColumns.value.map((c) => c.name));
    return radio(
      laneItems(
        columns.value.filter((c) => shown.has(c.name)),
        '',
        null,
      ),
    ).map((it) => ({ ...it, key: `${PREFIX}${it.key}` }));
  };

  const columnFor = (key) => (key.startsWith(PREFIX) ? key.slice(PREFIX.length) : undefined);

  return { targets, columnFor };
};
