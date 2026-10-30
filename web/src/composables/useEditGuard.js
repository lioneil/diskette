import { onBeforeUnmount } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router';

// Keeps an open edit of the title or the description from being dropped without a word. Opening another ticket,
// following a link or closing the drawer changes the route, which first waits for any save in flight and then, while
// changed() holds, asks the session's Discard confirm; keeping the edit cancels the change. A reload or a closed tab
// while changed() holds gets the browser's own prompt.
export function useEditGuard(session, changed) {
  async function mayLeave() {
    await session.settled();
    return !changed() || session.confirmDiscard();
  }

  onBeforeRouteUpdate((to, from) => to.params.code === from.params.code || mayLeave());
  onBeforeRouteLeave(mayLeave);

  function unload(e) {
    if (!changed()) return;
    e.preventDefault();
    e.returnValue = true;
  }
  window.addEventListener('beforeunload', unload);
  onBeforeUnmount(() => window.removeEventListener('beforeunload', unload));
}
