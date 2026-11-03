// Where a moved card goes in its lane. The board may hide cards with its filters, so a move is worked out against
// every card of the lane in manual order, from the visible card the moved one now follows or precedes, and the
// hidden cards keep their places.

// The 0-based position in lane, every code of the target lane in manual order with the hidden ones, for code put
// right after the card after or, at the top of the visible cards, right before the card before. lane may hold code
// itself. With neither neighbor the card goes to the bottom.
const dropPosition = (lane, code, { after = null, before = null } = {}) => {
  const others = lane.filter((c) => c !== code);
  if (after !== null && others.includes(after)) return others.indexOf(after) + 1;
  if (before !== null && others.includes(before)) return others.indexOf(before);
  return others.length;
};

// The board's tickets with the card code moved into column at position in that lane, every other card in its
// order. The moved card is a copy with its new column, and tickets is left as it was.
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

export const useDropPosition = () => {
  return { dropPosition, placeCard };
};
