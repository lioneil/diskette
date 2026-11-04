import { nextTick } from 'vue';

/**
 * Where focus goes after a change on the Planning page.
 *
 * @returns {{ focusGroup: (code: string) => Promise<void> }} A call that focuses the chevron of a group, once the page
 *   has drawn the change. A group is a sprint's code, or `backlog`.
 */
export const usePlanningFocus = () => {
  const focusGroup = async (code) => {
    await nextTick();
    /** @type {HTMLElement | null} */ (document.querySelector(`[data-group="${code}"] [data-chevron]`))?.focus();
  };
  return { focusGroup };
};
