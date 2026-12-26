import { onScopeDispose } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router';
import { useTicketOf } from '@/composables/useTicketOf.js';

/**
 * Keeps an open edit of the title, the description or a comment from being dropped without a word. Opening another ticket,
 * closing the drawer, moving to another wiki page or following a link changes the route, which first waits for any save
 * in flight and then, while `changed` holds, asks the session's Discard confirm; keeping the edit cancels the change. A
 * change of the address that keeps the ticket and the wiki page, such as opening a document in the drawer, asks
 * nothing. A reload or a closed tab while `changed` holds gets the browser's own prompt.
 *
 * @param {ReturnType<typeof import('@/composables/useEditSession.js').useEditSession>} session - The edit session.
 * @param {() => boolean} changed - Returns whether the edit holds changes.
 */
export const useEditGuard = (session, changed) => {
  const mayLeave = async () => {
    await session.settled();
    return !changed() || session.confirmDiscard();
  };

  const { isWiki, ticketOf } = useTicketOf();
  onBeforeRouteUpdate((to, from) => {
    const isNewPage = isWiki(to) && isWiki(from) && to.path !== from.path;
    return (!isNewPage && ticketOf(to) === ticketOf(from)) || mayLeave();
  });
  onBeforeRouteLeave(mayLeave);

  const unload = (e) => {
    if (!changed()) return;
    e.preventDefault();
    e.returnValue = true;
  };
  window.addEventListener('beforeunload', unload);
  onScopeDispose(() => window.removeEventListener('beforeunload', unload));
};
