// The choice a closed single-value dropdown moves to when an arrow key, Home or End is pressed, as a native select
// does. Rows that are not choices (a role other than menuitemradio) and disabled rows are skipped, and the ends do not
// wrap. stepTarget(items, key) returns the item to choose, or null when the key moves nowhere.
export const useStepSelect = () => {
  const stepTarget = (items, key) => {
    const choices = items.filter((it) => (it.role || 'menuitemradio') === 'menuitemradio' && !it.disabled);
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
