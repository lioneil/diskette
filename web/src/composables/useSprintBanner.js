import { useSprintDialog } from '@/composables/useSprintDialog.js';
import { useSprintsSetting } from '@/composables/useSprintsSetting.js';

/**
 * Gives the buttons of the No active sprint banner their actions.
 *
 * @param {(e: 'off') => void} emit - Called with `off` as sprints are turned off, so the board can place focus.
 * @returns {{ plan: () => void, turnOff: () => void }} The handler that opens the Plan a sprint dialog, and the one that
 *   turns sprints off with the banner's toast and emits `off`.
 */
export const useSprintBanner = (emit) => {
  const { open } = useSprintDialog();
  const { setUsingSprints } = useSprintsSetting();

  /**
   * Opens the Plan a sprint dialog.
   *
   * @returns {void}
   */
  const plan = () => open();

  /**
   * Turns sprints off and emits `off` at once, without waiting for the server.
   *
   * @returns {void}
   */
  const turnOff = () => {
    setUsingSprints(false, 'Sprints turned off. Turn them on again in Settings.');
    emit('off');
  };

  return { plan, turnOff };
};
