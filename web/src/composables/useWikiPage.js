import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';
import { useRetryButton } from '@/composables/useRetryButton.js';
import { useWikiAddress } from '@/composables/useWikiAddress.js';
import { useWikiFile } from '@/composables/useWikiFile.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiRename } from '@/composables/useWikiRename.js';
import { useWikiWrites } from '@/composables/useWikiWrites.js';

/**
 * The page the address opens, what there is to show for it, and the ways out of a failed or missing one.
 *
 * @param {() => void} onRetry - Called once Retry has started the load.
 * @returns {{
 *   view: import('vue').ComputedRef<
 *     'loading' | 'page' | 'no-home' | 'no-pages' | 'missing' | 'deleted' | 'moved' | 'error'
 *   >,
 *   movedTo: import('vue').Ref<string>,
 *   page: import('vue').ComputedRef<ReturnType<typeof useWikiFile>['page']['value']>,
 *   isWorking: import('vue').Ref<boolean>,
 *   retry: () => void,
 *   backHome: () => void,
 *   createPage: () => Promise<boolean>,
 * }} What to show, the new path of the followed page (empty unless it was renamed), the page on screen (null unless
 *   the view is `page`), whether Retry is working, the function that loads whichever failed again, the function that
 *   goes to the wiki home, and the function that creates the page the view is missing: the one the address names, or
 *   else the home page.
 */
export const useWikiPage = (onRetry) => {
  const route = useRoute();
  const router = useRouter();
  const { current } = useWikiAddress();
  const { state: list, load } = useWikiPages();
  const { create, deleted } = useWikiWrites();
  // The path of the file that is followed. A deleted page leaves the list, so its address no longer resolves, and the
  // path is kept until the address changes or resolves to another page.
  const followed = ref('');
  // Where a rename took the followed page.
  const movedTo = ref('');
  const { renaming } = useWikiRename();
  watch(
    [() => route.path, current],
    ([address, found], [before]) => {
      if (address !== before) movedTo.value = '';
      if (found) followed.value = found;
      else if (address !== before) followed.value = '';
    },
    { immediate: true },
  );
  const { lastPage } = useLiveUpdates();
  // Events come in bursts, so each one is read as it is set. A page that moved can move again.
  watch(
    lastPage,
    (event) => {
      if (event?.kind !== 'removed') return;
      if (event.page === followed.value) movedTo.value = event.to ?? '';
      // With no new path the page it moved to is deleted, so the reader is no longer sent there.
      else if (event.page === movedTo.value) movedTo.value = event.to ?? '';
    },
    { flush: 'sync' },
  );
  const file = useWikiFile(followed);
  // A page deleted from this board is not kept on screen as one removed from disk is.
  watch(deleted, () => {
    followed.value = current.value;
  });
  // The page before stays loaded for a moment after the address changes.
  const page = computed(() =>
    file.state.value === 'ready' && file.page.value?.path === current.value ? file.page.value : null,
  );

  const view = computed(() => {
    if (list.value === 'empty') return 'no-pages';
    if (list.value !== 'ready') return list.value;
    if (!followed.value) return /^\/wiki\/?$/.test(route.path) ? 'no-home' : 'missing';
    if (page.value) return 'page';
    const state = file.state.value;
    // The board that renames a page hears of its removal before it has followed the page.
    if (state === 'deleted') {
      if (renaming.value === followed.value) return 'loading';
      return movedTo.value ? 'moved' : 'deleted';
    }
    return state === 'missing' || state === 'error' ? state : 'loading';
  });

  const { isWorking, retry } = useRetryButton(() => {
    if (list.value === 'error') load();
    else file.reload();
    onRetry();
  });

  const backHome = () => {
    // On the wiki's own address the push changes nothing, so a deleted home page is let go of here.
    followed.value = current.value;
    router.push('/wiki');
  };

  const createPage = () =>
    create(view.value === 'missing' ? [route.params.path].flat().filter(Boolean).join('/') : 'home');

  return { view, movedTo, page, isWorking, retry, backHome, createPage };
};
