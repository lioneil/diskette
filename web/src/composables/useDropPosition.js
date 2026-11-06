const dropPosition = (lane, code, { after = null, before = null } = {}) => {
  const others = lane.filter((c) => c !== code);
  if (after !== null && others.includes(after)) return others.indexOf(after) + 1;
  if (before !== null && others.includes(before)) return others.indexOf(before);
  return others.length;
};

/**
 * Provides where a moved card goes in its lane. The board may hide cards with its filters, so a move is worked out
 * against every card of the lane in manual order, from the visible card the moved one now follows or precedes, and
 * the hidden cards keep their places.
 *
 * @returns {{
 *   dropPosition: (lane: string[], code: string, neighbors?: { after?: string | null, before?: string | null }) => number,
 * }} The function that gives the 0-based position, in a lane (every code of the target lane in manual order, the
 *   hidden ones too, which may hold `code` itself), for `code` put right after the card `after` or, at the top of the
 *   visible cards, right before the card `before` (the bottom with neither).
 */
export const useDropPosition = () => {
  return { dropPosition };
};
