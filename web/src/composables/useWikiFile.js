import { ref, shallowRef, toValue, watch } from 'vue';
import { getPage } from '@/api/wiki.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

// The page this board saved last, which every follower of its path shows without waiting for the live event.
const saved = shallowRef(null);

/** Puts a saved page on screen wherever its path is followed. */
const show = (page) => {
  saved.value = page;
};

/**
 * One wiki page with its text. It loads when the path changes and again in place when the page changes on disk or after
 * a gap in the live events, keeping the page on screen until the new one arrives, and keeping it when that fetch fails.
 * A page removed from disk is reported as deleted until it comes back.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} path - The page's path, empty to load nothing.
 * @returns {{
 *   page: import('vue').Ref<Awaited<ReturnType<typeof getPage>> | null>,
 *   state: import('vue').Ref<'idle' | 'loading' | 'ready' | 'missing' | 'deleted' | 'error'>,
 *   reload: () => Promise<void>,
 *   show: (page: Awaited<ReturnType<typeof getPage>>) => void,
 *   error: import('vue').Ref<string>,
 * }} The page once loaded, what there is to show, the function that loads the page from the start again, the
 *   function that puts a saved page on screen wherever its path is followed, and the message of the last failed load.
 */
export const useWikiFile = (path) => {
  /** @type {import('vue').Ref<Awaited<ReturnType<typeof getPage>> | null>} */
  const page = ref(null);
  /** @type {import('vue').Ref<'idle' | 'loading' | 'ready' | 'missing' | 'deleted' | 'error'>} */
  const state = ref('idle');
  const error = ref('');
  let turn = 0;

  /** Fetches the page, from the start or in place, and drops an answer that a newer turn overtook. */
  const load = async (again) => {
    const mine = ++turn;
    const wanted = toValue(path);
    if (!again) {
      page.value = null;
      state.value = wanted ? 'loading' : 'idle';
    }
    if (!wanted) return;
    try {
      const got = await getPage(wanted);
      if (mine !== turn) return;
      page.value = got;
      state.value = 'ready';
    } catch (e) {
      if (mine !== turn) return;
      error.value = e.message;
      // A fetch in place can overtake the first one, so the state says whether anything has answered yet.
      if (state.value === 'loading') {
        const isAbsent = e.status === 404 || e.status === 422;
        state.value = isAbsent ? 'missing' : 'error';
      } else if (e.status === 404 && state.value !== 'deleted') {
        state.value = page.value ? 'deleted' : 'missing';
      }
    }
  };

  watch(
    () => toValue(path),
    () => load(false),
    { immediate: true },
  );

  const { lastPage, reloaded } = useLiveUpdates();
  // An editor that saves by replacing the file sends removed and then added at once, so each event is read as it is set.
  watch(
    lastPage,
    (event) => {
      if (!event || event.page !== toValue(path)) return;
      if (event.kind !== 'removed') {
        load(true);
        return;
      }
      // An answer still on its way was read before the removal.
      turn++;
      state.value = 'deleted';
    },
    { flush: 'sync' },
  );
  watch(reloaded, () => load(true));
  watch(
    saved,
    (next) => {
      if (next.path !== toValue(path)) return;
      page.value = next;
      state.value = 'ready';
    },
    { flush: 'sync' },
  );

  const reload = () => load(false);

  return { page, state, reload, show, error };
};
