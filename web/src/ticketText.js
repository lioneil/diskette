/**
 * Whether a ticket's title or code contains the text.
 * @param {{ code?: string, title?: string }} ticket The ticket to test.
 * @param {string} query The text to look for, already trimmed and lowercased; an empty text matches every ticket.
 * @returns {boolean} True when the ticket matches.
 */
export function matchesText(ticket, query) {
  if (!query) return true;
  return `${ticket.title || ''}\n${ticket.code || ''}`.toLowerCase().includes(query);
}
