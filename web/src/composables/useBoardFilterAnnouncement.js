import { effectScope, onScopeDispose, watch } from 'vue';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoardFilters } from '@/composables/useBoardFilters.js';
import { useBoardView } from '@/composables/useBoardView.js';
import { useFormat } from '@/composables/useFormat.js';

// How long typing pauses before the number of matches is announced.
const ANNOUNCE_DELAY = 500;

/** @type {import('vue').EffectScope | undefined} */
let scope;
let timer = 0;

/**
 * Tells a screen reader how many tickets match the Board's search once typing pauses. One announcement waits at a
 * time. The page calls it once; the wait ends when the page's scope does.
 */
export const useBoardFilterAnnouncement = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(() => {
      const { text } = useBoardView();
      const { shown } = useBoardFilters();
      const { announce } = useAnnounce();
      const { count } = useFormat();

      const announceMatches = () => {
        const n = shown.value;
        if (n === 0) announce('No tickets match');
        else if (n === 1) announce('1 ticket matches');
        else announce(`${count(n, 'ticket')} match`);
      };

      watch(text, () => {
        clearTimeout(timer);
        if (text.value.trim()) timer = setTimeout(announceMatches, ANNOUNCE_DELAY);
      });
    });
  }
  onScopeDispose(() => clearTimeout(timer));
};
