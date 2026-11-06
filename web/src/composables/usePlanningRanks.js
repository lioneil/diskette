// The gap between the ranks a drop writes, so a row dropped between two others usually fits without renumbering them.
const STEP = 1024;

// The smallest spacing between ranks that a renumbered window may have.
const MIN_SPACING = 64;

// A row has a rank when its file holds one.
const ranked = (row) => row.rank != null;

/**
 * Compares two tickets in the one order: tickets with a rank come first, by rank and then by code, and tickets with no
 * rank follow, by code. Codes compare as numbers, so ABC-0009 comes before ABC-0010.
 *
 * @param {{ code: string, rank?: number | null }} a - The first ticket.
 * @param {{ code: string, rank?: number | null }} b - The second ticket.
 * @returns {number} A negative number when a comes first, a positive one when b comes first.
 */
const byRank = (a, b) => {
  if (ranked(a) !== ranked(b)) return ranked(a) ? -1 : 1;
  const byRankValue = ranked(a) ? a.rank - b.rank : 0;
  return byRankValue || a.code.localeCompare(b.code, undefined, { numeric: true });
};

// Numbers the window [lo, hi] of ordered rows when the spot at i has no whole number free between its neighbors. The
// window starts at i and widens one row per side until the span between its outer neighbors holds it at MIN_SPACING
// or more per row. A side with no ranked neighbor is open and always fits, at STEP per row. It sets ranks in place and
// returns the first and last row of the window.
const renumber = (ranks, i) => {
  let lo = i;
  let hi = i;
  for (;;) {
    const left = lo > 0 ? ranks[lo - 1] : 0;
    const n = hi - lo + 1;
    if (hi + 1 >= ranks.length || ranks[hi + 1] === null) {
      for (let k = lo; k <= hi; k++) ranks[k] = left + (k - lo + 1) * STEP;
      return { lo, hi };
    }
    const right = ranks[hi + 1];
    if (right - left >= (n + 1) * MIN_SPACING) {
      for (let k = lo; k <= hi; k++) ranks[k] = left + Math.floor(((k - lo + 1) * (right - left)) / (n + 1));
      return { lo, hi };
    }
    if (lo > 0) lo--;
    hi++;
  }
};

/**
 * Places code at the 0-based position among a group's other rows and returns the new rank of every ticket whose rank
 * changes, code included. rows are the group's rows in planning order and may include code. A position past either end
 * is clamped. The result is empty when code already has that place. When no whole number fits between the neighbors, a
 * local window of rows around the spot is renumbered. The numbers are the ones the server writes.
 *
 * @param {{ code: string, rank?: number | null }[]} rows - The group's rows in planning order.
 * @param {string} code - The ticket being placed.
 * @param {number} position - The 0-based place of the ticket in the group after the move.
 * @returns {Record<string, number>} The new rank of each ticket whose rank changes.
 */
const planningRanks = (rows, code, position) => {
  const cur = rows.findIndex((r) => r.code === code);
  const others = rows.filter((r) => r.code !== code);
  const i = Math.min(Math.max(position, 0), others.length);
  if (cur === i) return {};
  const moving = cur >= 0 ? rows[cur] : { code };
  const ordered = [...others.slice(0, i), moving, ...others.slice(i)];
  const ranks = ordered.map((r) => (ranked(r) ? r.rank : null));
  const done = ranks.map((r) => r !== null);
  // Rows with a rank come before rows with none, so every row above the ticket needs a rank.
  for (let j = 0; j < i; j++) {
    if (ranks[j] === null) {
      ranks[j] = j > 0 ? ranks[j - 1] + STEP : STEP;
      done[j] = true;
    }
  }
  const above = i > 0 ? ranks[i - 1] : 0;
  const below = ranks[i + 1];
  if (i + 1 >= ordered.length || below === null) {
    ranks[i] = above + STEP;
    done[i] = true;
  } else if (below - above >= 2) {
    ranks[i] = above + Math.floor((below - above) / 2);
    done[i] = true;
  } else {
    const { lo, hi } = renumber(ranks, i);
    for (let k = lo; k <= hi; k++) done[k] = true;
  }
  /** @type {Record<string, number>} */
  const changed = {};
  ordered.forEach((r, j) => {
    if (done[j] && (!ranked(r) || r.rank !== ranks[j])) changed[r.code] = ranks[j];
  });
  return changed;
};

/**
 * Works out the ranks that give code the 0-based place position in a view of the one order. all lists every ticket in
 * order and may include code, and view lists the view's codes in order and may include code. The ticket goes right
 * before the view member now at position, else right after the last view member, else at the end, so the tickets of
 * other views keep their places. A position past either end is clamped. The result is empty when exactly position view
 * members already come before code in all.
 *
 * @param {{ code: string, rank?: number | null }[]} all - Every ticket in order.
 * @param {string[]} view - The codes of the view in order.
 * @param {string} code - The ticket being placed.
 * @param {number} position - The 0-based place of the ticket in the view after the move.
 * @returns {Record<string, number>} The new rank of each ticket whose rank changes, empty when code already has that place.
 */
const viewRanks = (all, view, code, position) => {
  const others = all.filter((r) => r.code !== code).map((r) => r.code);
  const inView = view.filter((c) => c !== code);
  const p = Math.min(Math.max(position, 0), inView.length);
  if (view.indexOf(code) === p) return {};
  const cur = all.findIndex((r) => r.code === code);
  if (cur >= 0 && all.slice(0, cur).filter((r) => inView.includes(r.code)).length === p) return {};
  let place = others.length;
  if (p < inView.length) place = Math.max(others.indexOf(inView[p]), 0);
  else if (inView.length > 0) place = others.indexOf(inView[inView.length - 1]) + 1;
  return planningRanks(all, code, place);
};

/**
 * The order of the tickets and the placement of a ticket in it, as the server works them out.
 *
 * @returns {{
 *   planningRanks: typeof planningRanks,
 *   viewRanks: typeof viewRanks,
 *   byRank: typeof byRank,
 * }} The function that works out the ranks a drop writes among a group's rows, the function that works them out for a
 *   place in a view of the whole order, and the comparison that sorts tickets into the order.
 */
export const usePlanningRanks = () => {
  return { planningRanks, viewRanks, byRank };
};
