// Trailing debounce: a burst of calls runs fn once, with the last arguments.
export const useDebounce = (fn, ms) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};
