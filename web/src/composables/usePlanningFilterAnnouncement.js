import { onScopeDispose, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningView } from '@/composables/usePlanningView.js';

// How long a change pauses before the number of matches or the sort is announced.
const ANNOUNCE_DELAY = 500;

/**
 * Tells a screen reader how many tickets match the Planning filter once typing or a menu change pauses, and how the
 * rows are sorted once the sort changes. One announcement waits at a time. The page calls it once; the wait ends when
 * the page's scope does.
 */
export const usePlanningFilterAnnouncement = () => {
  const { text, isFiltering, countShown } = usePlanningFilter();
  const { filters, sortSaid } = usePlanningView();
  const { closed, groupsInOrder } = usePlanningGroups();
  const { closedOpen } = usePlanningCollapse();
  const { announce } = useAnnounce();
  const { count } = useFormat();
  let timer = 0;

  const announceMatches = () => {
    const groups = [...groupsInOrder(), ...(closedOpen.value ? closed.value : [])];
    const n = countShown(groups);
    if (n === 0) announce('No tickets match');
    else if (n === 1) announce('1 ticket matches');
    else announce(`${count(n, 'ticket')} match`);
  };

  const later = (say) => {
    clearTimeout(timer);
    timer = setTimeout(say, ANNOUNCE_DELAY);
  };

  watch(text, () => {
    clearTimeout(timer);
    if (isFiltering.value) later(announceMatches);
  });
  watch(filters, () => later(announceMatches), { deep: true });
  watch(
    () => sortSaid.value,
    () => later(() => announce(sortSaid.value)),
  );
  onScopeDispose(() => clearTimeout(timer));
};
