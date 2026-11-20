import { onMounted, onScopeDispose, watch } from 'vue';
import { usePlanningEpicsSearch } from '@/composables/usePlanningEpicsSearch.js';

/**
 * Wires the Epics card's search header to the page: the side card says whether Shift+F can open a search, the card a
 * request is for opens its field once it has rendered, and Down in the field moves to the first epic the card lists.
 *
 * @param {object} options - The card's state and elements.
 * @param {import('vue').Ref<boolean>} options.sheet - Whether the card is the body of a sheet.
 * @param {import('vue').Ref<boolean>} options.searchable - Whether the card has epics to search.
 * @param {import('vue').Ref<{ open: () => Promise<void> } | null>} options.header - The search header.
 * @param {import('vue').Ref<HTMLElement | null>} options.root - The card's element.
 * @returns {{ onHeaderKeydown: (e: KeyboardEvent) => void }} The header row's keydown handler.
 */
export const usePlanningEpicsSearchHeader = ({ sheet, searchable, header, root }) => {
  const { requested, available, take } = usePlanningEpicsSearch();

  // The side card says whether Shift+F can open a search.
  if (!sheet.value) {
    watch(
      searchable,
      (now) => {
        available.value = now;
      },
      { immediate: true },
    );
    onScopeDispose(() => {
      available.value = false;
    });
  }

  // The card a request is for opens its field once it has rendered: a request that waits as the card mounts, as it
  // does when it opens the sheet, and one that arrives while the card shows.
  const search = () => {
    if (take(sheet.value)) header.value?.open();
  };
  onMounted(search);
  watch(requested, search, { flush: 'post' });

  // Down in the field moves to the first epic the card lists.
  const onHeaderKeydown = (e) => {
    const plain = !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;
    if (e.key !== 'ArrowDown' || !plain || e.target.tagName !== 'INPUT') return;
    const first = /** @type {HTMLElement | null | undefined} */ (root.value?.querySelector('[data-epic]'));
    if (!first) return;
    e.preventDefault();
    first.focus();
  };

  return { onHeaderKeydown };
};
