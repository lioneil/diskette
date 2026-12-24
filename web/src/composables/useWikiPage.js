import { computed, nextTick, useTemplateRef, watch } from 'vue';
import { useWikiAddress } from '@/composables/useWikiAddress.js';
import { useWikiFile } from '@/composables/useWikiFile.js';

/**
 * The page the address opens, and the way to move the focus to its heading.
 *
 * @returns {{
 *   page: import('vue').ComputedRef<ReturnType<typeof useWikiFile>['page']['value']>,
 *   focusHeading: () => void,
 * }} The page on screen, null until the one the address names has loaded, and the function that focuses its heading,
 *   once it has loaded when it has not yet. The component's root must carry the template ref `root`.
 */
export const useWikiPage = () => {
  /** @type {import('vue').Ref<{ $el: HTMLElement } | null>} */
  const root = useTemplateRef('root');
  const { current } = useWikiAddress();
  const file = useWikiFile(current);
  // The page before stays loaded for a moment after the address changes.
  const page = computed(() => (file.page.value?.path === current.value ? file.page.value : null));
  let isWanted = false;

  const tryFocus = async () => {
    if (!isWanted || !page.value) return;
    isWanted = false;
    // The text is painted after the page arrives, and a closing sheet leaves the page inert until the next draw.
    await nextTick();
    const element = root.value?.$el;
    const heading = element?.querySelector('h1') ?? element;
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };

  watch(page, tryFocus, { flush: 'post' });

  const focusHeading = () => {
    isWanted = true;
    tryFocus();
  };

  return { page, focusHeading };
};
