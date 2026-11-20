import { effectScope, onScopeDispose, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningEpics } from '@/composables/usePlanningEpics.js';

// How long typing pauses before the number of matches is announced.
const ANNOUNCE_DELAY = 500;

/** @type {import('vue').EffectScope | undefined} */
let scope;
let timer = 0;

/**
 * Tells a screen reader how many epics match the Epics card's search once typing pauses. One announcement waits at a
 * time. The page calls it once; the wait ends when the page's scope does.
 *
 * @returns {void}
 */
export const usePlanningEpicsAnnouncement = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(() => {
      const { query, open, done } = usePlanningEpics();
      const { announce } = useAnnounce();
      const { count } = useFormat();

      const announceMatches = () => {
        const n = open.value.length + done.value.length;
        if (n === 0) announce('No epics match');
        else if (n === 1) announce('1 epic matches');
        else announce(`${count(n, 'epic')} match`);
      };

      watch(query, () => {
        clearTimeout(timer);
        if (query.value.trim()) timer = setTimeout(announceMatches, ANNOUNCE_DELAY);
      });
    });
  }
  onScopeDispose(() => clearTimeout(timer));
};
