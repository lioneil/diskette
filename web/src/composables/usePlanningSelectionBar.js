import { computed, nextTick } from 'vue';
import IconArchive from '@/components/icons/IconArchive.vue';
import IconArrowDownToLine from '@/components/icons/IconArrowDownToLine.vue';
import IconArrowUpToLine from '@/components/icons/IconArrowUpToLine.vue';
import IconListChecks from '@/components/icons/IconListChecks.vue';
import IconTrash2 from '@/components/icons/IconTrash2.vue';
import IconUser from '@/components/icons/IconUser.vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningBatch } from '@/composables/usePlanningBatch.js';
import { usePlanningBatchEdits } from '@/composables/usePlanningBatchEdits.js';
import { usePlanningBatchItems } from '@/composables/usePlanningBatchItems.js';
import { usePlanningBatchMoves } from '@/composables/usePlanningBatchMoves.js';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { usePlanningSelection } from '@/composables/usePlanningSelection.js';
import { usePlanningTargets } from '@/composables/usePlanningTargets.js';
import { usePlanningView } from '@/composables/usePlanningView.js';

/**
 * What the Planning selection bar shows and does: whether the viewer can write, the count and whether a batch runs,
 * whether every shown row is selected, the count line, the tooltip of the two edge buttons, the items of the Move to
 * sprint menu with the handler of a picked one, the Priority, Assignee and More actions menus with the handlers of
 * their picks, whether the page is narrow enough to fold some buttons into More actions, and the actions of the
 * buttons.
 *
 * @returns {{
 *   canWrite: import('vue').ComputedRef<boolean>,
 *   count: import('vue').ComputedRef<number>,
 *   isBusy: import('vue').ComputedRef<boolean>,
 *   canReorder: import('vue').ComputedRef<boolean>,
 *   allSelected: import('vue').ComputedRef<boolean>,
 *   countText: import('vue').ComputedRef<string>,
 *   topTitle: import('vue').ComputedRef<string>,
 *   bottomTitle: import('vue').ComputedRef<string>,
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
 *   selectAll: () => void,
 *   clear: () => void,
 *   toEdge: (edge: 'top' | 'bottom') => Promise<void>,
 * }} Whether the viewer can write, how many rows are selected, whether a batch is running, whether the rows may be
 *   reordered, whether every selectable row is selected, the count line (how far a batch is while one runs), the
 *   tooltips of Move to the top and Move to the bottom (the reason while the rows are sorted), the items of the Move to
 *   sprint menu, the handler of a key of that menu, whether the viewport is 760 px or narrower, the items and names of
 *   the Priority, Assignee and More actions menus (More actions also holds Select all, the two edge moves and Assignee
 *   while the viewport is narrow), the handlers of their keys, and the functions that select all rows, clear the
 *   selection and move the selection to an edge of its groups.
 */
export const usePlanningSelectionBar = () => {
  const { canWrite } = useMeta();
  const { count, text, selectAll, clear } = usePlanningSelection();
  const { moveTo, toEdge } = usePlanningBatchMoves();
  const { progress, isBusy } = usePlanningBatch();
  const { setField, archive, remove } = usePlanningBatchEdits();
  const { priorityItems, assigneeItems } = usePlanningBatchItems();
  const isPhone = useMediaQuery('(max-width: 760px)');
  const { targets, groupFor } = usePlanningTargets();
  const { shownCodes } = usePlanningRows();
  const { canReorder, sortedHint } = usePlanningView();

  const allSelected = computed(() => count.value === shownCodes('main').length);
  const countText = computed(() =>
    isBusy.value ? `${progress.value.verb} ${progress.value.done} of ${progress.value.total}` : text.value,
  );
  const priorityLabel = computed(() => `Priority of ${count.value} tickets`);
  const assigneeLabel = computed(() => `Assignee of ${count.value} tickets`);
  const topTitle = computed(() => (canReorder.value ? 'Move to the top' : sortedHint.value));
  const bottomTitle = computed(() => (canReorder.value ? 'Move to the bottom' : sortedHint.value));

  // The menu closes and returns focus to its trigger right after the pick, so the move starts a tick later.
  const onPickTarget = (key) => {
    nextTick(() => {
      const group = groupFor(key);
      if (group) moveTo(group);
    });
  };

  // The picks of the Priority and Assignee menus are keyed `field:value`, and an empty value clears the field.
  const onPickField = (key) => {
    const [field, ...rest] = key.split(':');
    nextTick(() => setField(field, rest.join(':')));
  };

  // While the viewport is narrow the menu also holds the buttons the bar folds away.
  const moreItems = () => [
    ...(isPhone.value
      ? [
          { key: 'select-all', label: 'Select all', icon: IconListChecks, disabled: allSelected.value },
          {
            key: 'top',
            label: 'Move to the top',
            icon: IconArrowUpToLine,
            disabled: !canReorder.value,
            hint: topTitle.value,
          },
          {
            key: 'bottom',
            label: 'Move to the bottom',
            icon: IconArrowDownToLine,
            disabled: !canReorder.value,
            hint: bottomTitle.value,
          },
          {
            key: 'assignee',
            label: 'Assignee',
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
      if (key === 'select-all') selectAll();
      else if (key === 'top' || key === 'bottom') toEdge(key);
      else if (key === 'archive') archive();
      else if (key === 'delete') remove();
      else if (key.startsWith('assignee:')) setField('assignee', key.slice('assignee:'.length));
    });
  };

  return {
    canWrite,
    count,
    isBusy,
    canReorder,
    allSelected,
    countText,
    topTitle,
    bottomTitle,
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
    selectAll,
    clear,
    toEdge,
  };
};
