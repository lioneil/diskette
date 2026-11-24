import { computed } from 'vue';
import { useMediaQuery } from '@/composables/useMediaQuery.js';

/**
 * Works out which page buttons to draw for a page control. Up to seven pages are all listed. More pages show the
 * first and last page with a window of neighbors around the current one, and an ellipsis for each gap.
 *
 * @param {{ modelValue: number, length: number }} props - The current page, counted from 1, and the page count.
 * @param {(page: number) => void} [onPage] - Called with the page `goTo` is given, unless it is the current page.
 * @returns {{
 *   slots: import('vue').ComputedRef<(number | 'start' | 'end')[]>,
 *   isPhone: import('vue').Ref<boolean>,
 *   goTo: (page: number) => void
 * }} The slots to draw, where `'start'` is the ellipsis before the window and `'end'` the one after it, whether the
 *   window is phone width, and the function that passes a page on. A press on the current page passes nothing.
 */
export const usePagination = (props, onPage = () => {}) => {
  const isPhone = useMediaQuery('(max-width: 760px)');

  const slots = computed(() => {
    /** @type {(number | 'start' | 'end')[]} */
    let result;
    const { modelValue: page, length } = props;
    if (length <= 7) result = Array.from({ length }, (_, i) => i + 1);
    else if (page <= 4) result = [1, 2, 3, 4, 5, 'end', length];
    else if (page >= length - 3) result = [1, 'start', length - 4, length - 3, length - 2, length - 1, length];
    else result = [1, 'start', page - 1, page, page + 1, 'end', length];
    return result;
  });

  const goTo = (page) => {
    if (page !== props.modelValue) onPage(page);
  };

  return { slots, isPhone, goTo };
};
