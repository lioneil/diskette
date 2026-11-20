import { onMounted, onScopeDispose, toValue, watch } from 'vue';
import { usePlanningEpicsSearch } from '@/composables/usePlanningEpicsSearch.js';

/**
 * Wires the Epics card's search header to the page: the side card says whether Shift+F can open a search, the card a
 * request is for opens its field once it has rendered, and Down in the field moves to the first epic the card lists.
 *
 * @param {object} options - The card's state and elements.
 * @param {import('vue').MaybeRefOrGetter<boolean>} options.sheet - Whether the card is the body of a sheet.
 * @param {import('vue').MaybeRefOrGetter<boolean>} options.canSearch - Whether the card has epics to search.
 * @param {import('vue').MaybeRefOrGetter<{ open: () => Promise<void> } | null | undefined>} options.header - The search
 *   header.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | null | undefined>} options.root - The card's element.
 * @returns {{ onHeaderKeydown: (e: KeyboardEvent) => void }} The header row's keydown handler.
 */
export const usePlanningEpicsSearchHeader = ({ sheet, canSearch, header, root }) => {
  const { isRequested, canSearch: pageCanSearch, take } = usePlanningEpicsSearch();

  if (!toValue(sheet)) {
    watch(
      () => toValue(canSearch),
      (now) => {
        pageCanSearch.value = now;
      },
      { immediate: true },
    );
    onScopeDispose(() => {
      pageCanSearch.value = false;
    });
  }

  // The card a request is for opens its field once it has rendered: a request that waits as the card mounts, as it
  // does when it opens the sheet, and one that arrives while the card shows. The watcher stays with each card, since
  // each opens its own header.
  const search = () => {
    if (take(toValue(sheet))) toValue(header)?.open();
  };
  onMounted(search);
  watch(isRequested, search, { flush: 'post' });

  // Down in the field moves to the first epic the card lists.
  const onHeaderKeydown = (e) => {
    const isPlain = !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;
    if (e.key !== 'ArrowDown' || !isPlain || e.target.tagName !== 'INPUT') return;
    const first = /** @type {HTMLElement | null | undefined} */ (toValue(root)?.querySelector('[data-epic]'));
    if (!first) return;
    e.preventDefault();
    first.focus();
  };

  return { onHeaderKeydown };
};
