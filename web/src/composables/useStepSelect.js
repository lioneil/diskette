/**
 * Provides the choice a closed single-value dropdown moves to when an arrow key, Home or End is pressed, as a native
 * select does. Rows that are not choices (a role other than menuitemradio) and disabled rows and rows marked skipStep are skipped, and the ends
 * do not wrap.
 *
 * @returns {{
 *   stepTarget: (items: import('@/composables/useDropMenu.js').MenuItem[], key: string) => import('@/composables/useDropMenu.js').MenuItem | null,
 * }} The function that returns the item to choose for a key, or null when the key moves nowhere.
 */
export const useStepSelect = () => {
  const stepTarget = (items, key) => {
    const choices = items.filter(
      (it) => (it.role || 'menuitemradio') === 'menuitemradio' && !it.disabled && !it.skipStep,
    );
    const at = choices.findIndex((it) => it.checked);
    let to;
    if (key === 'Home') to = 0;
    else if (key === 'End') to = choices.length - 1;
    else if (key === 'ArrowDown') to = at < 0 ? 0 : at + 1;
    else if (key === 'ArrowUp') to = at < 0 ? choices.length - 1 : at - 1;
    else return null;
    return to === at ? null : (choices[to] ?? null);
  };

  return { stepTarget };
};
