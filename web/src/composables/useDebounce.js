import { getCurrentScope, onScopeDispose } from 'vue';

/**
 * Debounces a function with a trailing delay: a burst of calls runs it once, with the last arguments. A pending call
 * is cleared when the calling scope stops, and a call made with no active scope has no scope to end it.
 *
 * @param {(...args: unknown[]) => void} fn - The function to run.
 * @param {number} ms - The quiet time in milliseconds before it runs.
 * @returns {(...args: unknown[]) => void} The debounced function.
 */
export const useDebounce = (fn, ms) => {
  let timer;
  // Called at module scope by a shared module, where no scope is active and there is nothing to end the timer with.
  if (getCurrentScope()) onScopeDispose(() => clearTimeout(timer));
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};
