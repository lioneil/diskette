const dropPosition = (lane, code, { after = null, before = null } = {}) => {
  const others = lane.filter((c) => c !== code);
  if (after !== null && others.includes(after)) return others.indexOf(after) + 1;
  if (before !== null && others.includes(before)) return others.indexOf(before);
  return others.length;
};

const placeCard = (tickets, code, column, position) => {
  const card = tickets.find((t) => t.code === code);
  if (!card) return tickets;
  const rest = tickets.filter((t) => t.code !== code);
  const lane = rest.filter((t) => t.column === column);
  let at = rest.length;
  if (position < lane.length) at = rest.indexOf(lane[position]);
  else if (lane.length) at = rest.indexOf(lane[lane.length - 1]) + 1;
  return [...rest.slice(0, at), { ...card, column }, ...rest.slice(at)];
};

/**
 * Provides where a moved card goes in its lane. The board may hide cards with its filters, so a move is worked out
 * against every card of the lane in manual order, from the visible card the moved one now follows or precedes, and
 * the hidden cards keep their places.
 *
 * @returns {{
 *   dropPosition: (lane: string[], code: string, neighbors?: { after?: string | null, before?: string | null }) => number,
 *   placeCard: (tickets: import('@/api/tickets.js').Ticket[], code: string, column: string, position: number) => import('@/api/tickets.js').Ticket[],
 * }} The function that gives the 0-based position, in a lane (every code of the target lane in manual order, the
 *   hidden ones too, which may hold `code` itself), for `code` put right after the card `after` or, at the top of the
 *   visible cards, right before the card `before` (the bottom with neither), and the function that gives the board's
 *   tickets with the card `code` moved into `column` at `position` in that lane, every other card in its order, the
 *   moved card a copy with its new column and the given tickets left as they were.
 */
export const useDropPosition = () => {
  return { dropPosition, placeCard };
};
