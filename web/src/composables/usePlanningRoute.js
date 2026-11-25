import { useRouter } from 'vue-router';

/**
 * Opens the Planning page.
 *
 * @param {() => void} [after] - Called once the page is asked for, for a caller that closes what it was in.
 * @returns {{ openPlanning: () => void }} The handler that opens the Planning page.
 */
export const usePlanningRoute = (after) => {
  const router = useRouter();

  /**
   * Pushes the Planning page, then calls `after`.
   *
   * @returns {void}
   */
  const openPlanning = () => {
    router.push('/planning');
    after?.();
  };

  return { openPlanning };
};
