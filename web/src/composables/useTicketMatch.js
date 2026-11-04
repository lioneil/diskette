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

/**
 * Provides the rule that decides whether a ticket matches a search text, shared by the board and the Planning page.
 *
 * @returns {{
 *   matchesText: (ticket: { code?: string, title?: string }, query: string) => boolean,
 * }} The function that returns whether a ticket's title or code contains the text, which is already trimmed and
 *   lowercased; an empty text matches every ticket.
 */
export const useTicketMatch = () => {
  return { matchesText };
};
