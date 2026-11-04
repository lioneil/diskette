/**
 * Debounces a function with a trailing delay: a burst of calls runs it once, with the last arguments.
 *
 * @param {(...args: unknown[]) => void} fn - The function to run.
 * @param {number} ms - The quiet time in milliseconds before it runs.
 * @returns {(...args: unknown[]) => void} The debounced function.
 */
export const useDebounce = (fn, ms) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};
