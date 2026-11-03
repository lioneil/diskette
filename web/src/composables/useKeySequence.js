/**
 * The window after the first key of a two-key sequence such as G then P, in which a second key completes it.
 * @param {number} [wait=1500] - How long the window stays open, in milliseconds.
 * @returns {{ start: () => void, take: () => boolean }} `start` opens the window (again, when it is open), and `take`
 *   closes it and says whether it was open.
 */
export const useKeySequence = (wait = 1500) => {
  let timer = null;

  const clear = () => {
    clearTimeout(timer);
    timer = null;
  };

  const start = () => {
    clear();
    timer = setTimeout(clear, wait);
  };

  const take = () => {
    const open = timer !== null;
    clear();
    return open;
  };

  return { start, take };
};
