/**
 * Whether a ticket's title or code contains the text.
 *
 * @param {{ code?: string, title?: string }} ticket - The ticket to test.
 * @param {string} query - The text to look for, already trimmed and lowercased; an empty text matches every ticket.
 * @returns {boolean} True when the ticket matches.
 */
const matchesText = (ticket, query) => {
  if (!query) return true;
  return `${ticket.title || ''}\n${ticket.code || ''}`.toLowerCase().includes(query);
};

// Splits text around each occurrence of the search text, so the matches can be marked.
const parts = (text, q) => {
  if (!q) return [{ text }];
  const low = text.toLowerCase();
  const find = q.toLowerCase();
  const out = [];
  let pos = 0;
  for (let at = low.indexOf(find); at >= 0; at = low.indexOf(find, pos)) {
    if (at > pos) out.push({ text: text.slice(pos, at) });
    out.push({ text: text.slice(at, at + find.length), mark: true });
    pos = at + find.length;
  }
  if (pos < text.length) out.push({ text: text.slice(pos) });
  return out;
};

/**
 * Provides the rules that decide whether a ticket matches a search text and where the matches are marked, shared by the board, the
 * Planning page and the search.
 *
 * @returns {{
 *   matchesText: (ticket: { code?: string, title?: string }, query: string) => boolean,
 *   parts: (text: string, query: string) => { text: string, mark?: boolean }[],
 * }} The function that returns whether a ticket's title or code contains the text, which is already trimmed and
 *   lowercased, an empty text matching every ticket; and the function that splits a text around each match of the
 *   query, ignoring case, into parts with the matches marked, or into the whole text when the query is empty.
 */
export const useTicketMatch = () => {
  return { matchesText, parts };
};
