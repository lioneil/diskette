import { onScopeDispose, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningFilter } from '@/composables/usePlanningFilter.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';

// How long typing pauses before the number of matches is announced.
const ANNOUNCE_DELAY = 500;

/**
 * Tells a screen reader how many tickets match the Planning filter once typing pauses. The page calls it once; the
 * wait ends when the page's scope does.
 */
export const usePlanningFilterAnnouncement = () => {
  const { text, isFiltering, shownRowsFor } = usePlanningFilter();
  const { closed, groupsInOrder } = usePlanningGroups();
  const { closedOpen } = usePlanningCollapse();
  const { announce } = useAnnounce();
  const { count } = useFormat();
  let timer = 0;

  const announceMatches = () => {
    const groups = [...groupsInOrder(), ...(closedOpen.value ? closed.value : [])];
    const n = groups.reduce((sum, g) => sum + shownRowsFor(g).length, 0);
    if (n === 0) announce('No tickets match');
    else if (n === 1) announce('1 ticket matches');
    else announce(`${count(n, 'ticket')} match`);
  };

  watch(text, () => {
    clearTimeout(timer);
    if (isFiltering.value) timer = setTimeout(announceMatches, ANNOUNCE_DELAY);
  });
  onScopeDispose(() => clearTimeout(timer));
};
