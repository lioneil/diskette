import { useSprintDialog } from '@/composables/useSprintDialog.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';

/**
 * Gives the buttons of the No active sprint banner their actions.
 *
 * @param {() => void} onOff - Called as sprints are turned off, so the board can place focus.
 * @returns {{ plan: () => void, turnOff: () => void }} The handler that opens the Plan a sprint dialog, and the one that
 *   turns sprints off with the banner's toast and calls `onOff`.
 */
export const useBoardSprintBanner = (onOff) => {
  const { open } = useSprintDialog();
  const { setUsingSprints } = useSprintsSetting();

  /**
   * Opens the Plan a sprint dialog.
   *
   * @returns {void}
   */
  const plan = () => open();

  /**
   * Turns sprints off and calls `onOff` at once, without waiting for the server.
   *
   * @returns {void}
   */
  const turnOff = () => {
    setUsingSprints(false, 'Sprints turned off. Turn them on again in Settings.');
    onOff();
  };

  return { plan, turnOff };
};
