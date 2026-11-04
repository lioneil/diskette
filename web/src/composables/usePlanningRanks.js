// The gap between the ranks a drop writes, so a row dropped between two others usually fits without renumbering them.
const STEP = 1024;

// A row has a rank when its file holds one.
const ranked = (row) => row.rank != null;

/**
 * Places code at the 0-based position among a group's other rows and returns the new rank of every ticket whose rank
 * changes, code included. rows are the group's rows in planning order and may include code. A position past either end
 * is clamped. The result is empty when code already has that place. The numbers are the ones the server writes.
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
  // Rows with a rank come before rows with none, so every row above the ticket needs a rank.
  for (let j = 0; j < i; j++) {
    if (ranks[j] === null) ranks[j] = j > 0 ? ranks[j - 1] + STEP : STEP;
  }
  const above = i > 0 ? ranks[i - 1] : 0;
  const below = ranks[i + 1];
  if (i + 1 >= ordered.length || below === null) {
    ranks[i] = above + STEP;
  } else if (below - above >= 2) {
    ranks[i] = above + Math.floor((below - above) / 2);
  } else {
    let last = i;
    for (let j = i + 1; j < ordered.length; j++) {
      if (ranks[j] !== null) last = j;
    }
    for (let j = 0; j <= last; j++) ranks[j] = (j + 1) * STEP;
  }
  /** @type {Record<string, number>} */
  const changed = {};
  ordered.forEach((r, j) => {
    if (ranks[j] !== null && (!ranked(r) || r.rank !== ranks[j])) changed[r.code] = ranks[j];
  });
  return changed;
};

/**
 * The placement of a row among its group's rows, as the server works it out.
 *
 * @returns {{ planningRanks: typeof planningRanks }} The function that works out the ranks a drop writes.
 */
export const usePlanningRanks = () => {
  return { planningRanks };
};
