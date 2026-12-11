import { computed, nextTick } from 'vue';
import IconArchive from '@/components/icons/IconArchive.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import IconUser from '@/components/icons/IconUser.vue';
import { useBatchItems } from '@/composables/useBatchItems.js';
import { useBoardBatch } from '@/composables/useBoardBatch.js';
import { useBoardBatchEdits } from '@/composables/useBoardBatchEdits.js';
import { useBoardBatchMoves } from '@/composables/useBoardBatchMoves.js';
import { useBoardSelection } from '@/composables/useBoardSelection.js';
import { useBoardTargets } from '@/composables/useBoardTargets.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';

/**
 * What the board selection bar shows and does: whether the viewer can write, the count and whether a batch runs, the
 * count line, the items of the Move to menu with the handler of a picked one, the Priority, Assign to and More actions
 * menus with the handlers of their picks, whether the viewport is narrow enough to fold Assign to into More actions,
 * and the action of Clear selection.
 *
 * @returns {{
 *   canWrite: import('vue').ComputedRef<boolean>,
 *   count: import('vue').ComputedRef<number>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 *   countText: import('vue').ComputedRef<string>,
 *   targets: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   onPickTarget: (key: string) => void,
 *   isPhone: import('vue').Ref<boolean>,
 *   priorityItems: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   assigneeItems: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   moreItems: () => import('@/composables/useDropMenu.js').MenuItem[],
 *   priorityLabel: import('vue').ComputedRef<string>,
 *   assigneeLabel: import('vue').ComputedRef<string>,
 *   onPickField: (key: string) => void,
 *   onPickMore: (key: string) => void,
 *   clear: () => void,
 * }} Whether the viewer can write, how many cards are selected, whether a batch is running, the count line (how far a
 *   batch is while one runs), the items of the Move to menu, the handler of a key of that menu, whether the viewport is
 *   760 px or narrower, the items and names of the Priority, Assign to and More actions menus (More actions also holds
 *   Assign to while the viewport is narrow), the handlers of their keys, and the function that clears the selection.
 */
export const useBoardSelectionBar = () => {
  const { canWrite } = useMeta();
  const { count, text, selected, clear } = useBoardSelection();
  const { moveTo, progress, isBusy } = useBoardBatchMoves();
  const { targets, columnFor } = useBoardTargets();
  const { setField, archive, remove } = useBoardBatchEdits();
  const { priorityItems, assigneeItems } = useBatchItems(selected, useBoardBatch().cardOf);
  const isPhone = useMediaQuery('(max-width: 760px)');

  const countText = computed(() =>
    isBusy.value ? `${progress.value.verb} ${progress.value.done} of ${progress.value.total}` : text.value,
  );

  // The menu closes and returns focus to its trigger right after the pick, so the move starts a tick later.
  const onPickTarget = (key) => {
    nextTick(() => {
      const column = columnFor(key);
      if (column) moveTo(column);
    });
  };

  const priorityLabel = computed(() => `Priority of ${count.value} tickets`);
  const assigneeLabel = computed(() => `Assign ${count.value} tickets to`);

  // The picks of the Priority and Assign to menus are keyed `field:value`, and an empty value clears the field.
  const onPickField = (key) => {
    const [field, ...rest] = key.split(':');
    nextTick(() => setField(field, rest.join(':')));
  };

  // While the viewport is narrow the menu also holds Assign to, which the bar folds away.
  const moreItems = () => [
    ...(isPhone.value
      ? [
          {
            key: 'assignee',
            label: 'Assign to',
            icon: IconUser,
            submenu: assigneeItems(),
            submenuLabel: assigneeLabel.value,
          },
          { separator: true },
        ]
      : []),
    { key: 'archive', label: 'Archive', icon: IconArchive },
    { key: 'delete', label: 'Delete permanently', icon: IconTrash2, danger: true },
  ];

  // The menu closes and returns focus to More actions first, so a dialog a pick opens returns focus there.
  const onPickMore = (key) => {
    nextTick(() => {
      if (key === 'archive') archive();
      else if (key === 'delete') remove();
      else if (key.startsWith('assignee:')) setField('assignee', key.slice('assignee:'.length));
    });
  };

  return {
    canWrite,
    count,
    isBusy,
    countText,
    targets,
    onPickTarget,
    isPhone,
    priorityItems,
    assigneeItems,
    moreItems,
    priorityLabel,
    assigneeLabel,
    onPickField,
    onPickMore,
    clear,
  };
};
