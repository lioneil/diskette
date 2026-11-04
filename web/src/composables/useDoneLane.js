import { computed, toValue } from 'vue';
import { useAnnounce } from './useAnnounce.js';
import { useDoneWindow } from './useDoneWindow.js';

// What a lane says about the window of recent done tickets: its count, its empty copy and its show all toggle.

/**
 * The words and the toggle for one lane.
 *
 * @param {() => { total: number, hidden: number, tickets: object[] }} getColumn - The lane's column.
 * @param {() => boolean} getFiltering - Whether the board is filtering.
 * @param {import('vue').Ref<string>} title - The lane's title.
 * @returns {{
 *   isShowingAll: import('vue').Ref<boolean>,
 *   lane: import('vue').ComputedRef<string>,
 *   windowed: import('vue').ComputedRef<boolean>,
 *   emptyText: import('vue').ComputedRef<string>,
 *   toggle: () => void,
 * }} The show all flag, the lowercased title, whether tickets are hidden now, the empty copy, and the toggle.
 */
export const useDoneLane = (getColumn, getFiltering, title) => {
  const { announce } = useAnnounce();
  const { isShowingAll, source } = useDoneWindow();

  const lane = computed(() => toValue(title).toLowerCase());
  const windowed = computed(() => getColumn().hidden > 0 && !isShowingAll.value);

  const emptyText = computed(() => {
    if (getFiltering()) return 'No tickets match the filters.';
    if (getColumn().hidden > 0) {
      return source.value === 'sprint' ? 'Nothing done this sprint yet.' : 'Nothing done in the last 14 days.';
    }
    return 'Nothing here.';
  });

  // Shows every ticket of the lane, or only the recent ones, and announces the change.
  const toggle = () => {
    const column = getColumn();
    isShowingAll.value = !isShowingAll.value;
    announce(
      isShowingAll.value
        ? `Showing all ${column.total} ${lane.value} tickets`
        : `Showing ${column.total - column.hidden} recent ${lane.value} tickets`,
    );
  };

  return { isShowingAll, lane, windowed, emptyText, toggle };
};
