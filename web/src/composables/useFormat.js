// Small text formatters shared by the views.
export function useFormat() {
  const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;
  return { count };
}
