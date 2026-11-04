import { onBeforeUnmount } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router';

/**
 * Keeps an open edit of the title or the description from being dropped without a word. Opening another ticket,
 * following a link or closing the drawer changes the route, which first waits for any save in flight and then, while
 * `changed` holds, asks the session's Discard confirm; keeping the edit cancels the change. A reload or a closed tab
 * while `changed` holds gets the browser's own prompt.
 *
 * @param {ReturnType<typeof import('@/composables/useEditSession.js').useEditSession>} session - The edit session.
 * @param {() => boolean} changed - Returns whether the edit holds changes.
 */
export const useEditGuard = (session, changed) => {
  const mayLeave = async () => {
    await session.settled();
    return !changed() || session.confirmDiscard();
  };

  onBeforeRouteUpdate((to, from) => to.params.code === from.params.code || mayLeave());
  onBeforeRouteLeave(mayLeave);

  const unload = (e) => {
    if (!changed()) return;
    e.preventDefault();
    e.returnValue = true;
  };
  window.addEventListener('beforeunload', unload);
  onBeforeUnmount(() => window.removeEventListener('beforeunload', unload));
};
