import { computed, nextTick, toValue } from 'vue';
import { useRouter } from 'vue-router';
import IconColumns3 from '@/components/icons/IconColumns3.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconPencil from '@/components/icons/IconPencil.vue';
import IconZap from '@/components/icons/IconZap.vue';
import { useClipboard } from '@/composables/useClipboard.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprintActions } from '@/composables/useSprintActions.js';
import { useSprintDialog } from '@/composables/useSprintDialog.js';
import { useSprintFilter } from '@/composables/useSprintFilter.js';

/**
 * The menu of a sprint's card, the same from its ⋯ button and from the context menu gestures: Edit, Start (a planned
 * sprint, disabled with its reason while another is active), Show its tickets on the board and Copy code. A viewer
 * without write access gets the last two. There is no Complete item, because the active card's Complete button is
 * always beside the menu.
 *
 * @param {import('vue').MaybeRefOrGetter<import('@/api/sprints.js').Sprint>} sprint - The sprint.
 * @returns {{
 *   items: import('vue').ComputedRef<object[]>,
 *   pick: (key: string) => void,
 * }} The `DropMenu` items and the handler for the key of the picked one.
 */
export const useSprintMenu = (sprint) => {
  const router = useRouter();
  const { canWrite } = useMeta();
  const { copy } = useClipboard();
  const { open: openDialog } = useSprintDialog();
  const { filtering, toggleFilter } = useSprintFilter(sprint);
  const { startReason, busy, start } = useSprintActions(sprint);

  const items = computed(() => {
    const list = [];
    if (canWrite.value) {
      list.push({ key: 'edit', label: 'Edit', icon: IconPencil });
      if (toValue(sprint).state === 'planned') {
        list.push({
          key: 'start',
          label: 'Start',
          icon: IconZap,
          disabled: !!startReason.value || busy.value,
          hint: startReason.value,
        });
      }
    }
    list.push(
      { key: 'filter', label: 'Show its tickets on the board', icon: IconColumns3 },
      { key: 'copy', label: 'Copy code', icon: IconCopy },
    );
    return list;
  });

  const pick = (key) => {
    const current = toValue(sprint);
    // The menu closes and returns focus to its button right after this call, so a dialog opens a tick later to
    // remember that button as the control to return to.
    if (key === 'edit') nextTick(() => openDialog(current));
    else if (key === 'start') nextTick(start);
    else if (key === 'filter') {
      if (!filtering.value) toggleFilter();
      router.push('/board');
    } else if (key === 'copy') copy(current.code, `Copied ${current.code}`);
  };

  return { items, pick };
};
