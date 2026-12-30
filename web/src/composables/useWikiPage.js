import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRetryButton } from '@/composables/useRetryButton.js';
import { useWikiAddress } from '@/composables/useWikiAddress.js';
import { useWikiFile } from '@/composables/useWikiFile.js';
import { useWikiPages } from '@/composables/useWikiPages.js';
import { useWikiWrites } from '@/composables/useWikiWrites.js';

/**
 * The page the address opens, what there is to show for it, and the ways out of a failed or missing one.
 *
 * @param {() => void} onRetry - Called once Retry has started the load.
 * @returns {{
 *   view: import('vue').ComputedRef<
 *     'loading' | 'page' | 'no-home' | 'no-pages' | 'missing' | 'deleted' | 'error'
 *   >,
 *   page: import('vue').ComputedRef<ReturnType<typeof useWikiFile>['page']['value']>,
 *   isWorking: import('vue').Ref<boolean>,
 *   retry: () => void,
 *   backHome: () => void,
 *   createPage: () => Promise<boolean>,
 * }} What to show, the page on screen (null unless the view is `page`), whether Retry is working, the function that
 *   loads whichever failed again, the function that goes to the wiki home, and the function that creates the page the
 *   view is missing: the one the address names, or else the home page.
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
  watch(
    [() => route.path, current],
    ([address, found], [before]) => {
      if (found) followed.value = found;
      else if (address !== before) followed.value = '';
    },
    { immediate: true },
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
    return state === 'missing' || state === 'deleted' || state === 'error' ? state : 'loading';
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

  return { view, page, isWorking, retry, backHome, createPage };
};
