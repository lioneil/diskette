import { computed, nextTick, toValue } from 'vue';
import IconChevronsLeftRight from '@/components/icons/IconChevronsLeftRight.vue';
import IconFoldHorizontal from '@/components/icons/IconFoldHorizontal.vue';
import IconPlus from '@/components/icons/IconPlus.vue';
import IconUnfoldHorizontal from '@/components/icons/IconUnfoldHorizontal.vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoardFocus } from '@/composables/useBoardFocus.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useMediaQuery } from '@/composables/useMediaQuery.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicketModal } from '@/composables/useNewTicketModal.js';

/**
 * The menu of a board lane, the same from its ⋯ button and from the context menu gestures: Collapse other lanes (Show
 * every lane while this one is the only one open, and left out on a board with a single lane), Collapse or Expand lane
 * and, for a viewer with write access, New ticket.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} name - The lane's column name.
 * @param {import('vue').MaybeRefOrGetter<string>} title - The lane's shown title.
 * @returns {{
 *   items: import('vue').ComputedRef<import('@/composables/useDropMenu.js').MenuItem[]>,
 *   pick: (key: string) => void,
 *   isCollapsed: import('vue').ComputedRef<boolean>,
 * }} The `DropMenu` items, the handler for the key of the picked one and whether the lane is collapsed.
 */
export const useLaneMenu = (name, title) => {
  const { canWrite } = useMeta();
  const { announce } = useAnnounce();
  const { viewColumns, collapsed, isolated, isolateColumn, toggleColumn } = useBoardView();
  const { focusToggle, focusLaneActions } = useBoardFocus();
  const { open: openNewTicket } = useNewTicketModal();
  const isMotionReduced = useMediaQuery('(prefers-reduced-motion: reduce)');

  const isCollapsed = computed(() => collapsed.has(toValue(name)));

  const items = computed(() => {
    const column = toValue(name);
    /** @type {import('@/composables/useDropMenu.js').MenuItem[]} */
    const list = [
      { key: 'fold', label: isCollapsed.value ? 'Expand lane' : 'Collapse lane', icon: IconChevronsLeftRight },
    ];
    // A board with a single lane has no other lanes to collapse.
    if (viewColumns.value.length > 1) {
      list.unshift(
        isolated(column)
          ? { key: 'others', label: 'Show every lane', icon: IconUnfoldHorizontal }
          : { key: 'others', label: 'Collapse other lanes', icon: IconFoldHorizontal },
      );
    }
    if (canWrite.value) list.push({ separator: true }, { key: 'new', label: 'New ticket', icon: IconPlus });
    return list;
  });

  /** Focuses the button the lane now draws, since the one that had focus may be gone with the change. */
  const focusLane = (column) => (collapsed.has(column) ? focusToggle(column) : focusLaneActions(column));

  /** Collapses every lane but this one, or opens them all again, then announces it and moves focus. */
  const toggleOthers = async (column) => {
    // Read before the change: a lane that is already alone opens every lane again.
    const isShowingEvery = isolated(column);
    isolateColumn(column);
    announce(isShowingEvery ? 'Showing every lane' : `Showing only ${toValue(title)}`);
    if (!isShowingEvery) {
      await nextTick();
      // A behavior set here overrides the stylesheet, so reduced motion is read in script.
      const behavior = isMotionReduced.value ? 'auto' : 'smooth';
      document.getElementById(`col-${column}`)?.scrollIntoView({ inline: 'start', block: 'nearest', behavior });
    }
    await focusLane(column);
  };

  const pick = (key) => {
    const column = toValue(name);
    // The menu returns focus to its opener right after this call, so the pick runs a tick later: the focus it moves
    // then stays, and the New ticket modal remembers the opener as the control to return to.
    nextTick(() => {
      if (key === 'others') toggleOthers(column);
      else if (key === 'fold') {
        toggleColumn(column);
        focusLane(column);
      } else if (key === 'new') openNewTicket(column);
    });
  };

  return { items, pick, isCollapsed };
};
