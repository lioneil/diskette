import { json, send } from '@/api/client.js';

/**
 * One ticket. `path` is relative to the project folder, with / separators. `comment_count` and `doc_count` are the
 * lengths of the comments and docs a show of the ticket lists; listings and show fill them.
 *
 * @typedef {object} Ticket
 * @property {string} code - The ticket's code.
 * @property {string} column - The column the ticket is in.
 * @property {string} title - The ticket's title.
 * @property {string} type - The ticket's type.
 * @property {string} priority - The ticket's priority.
 * @property {string} [assignee] - The handle of the assignee.
 * @property {string} [reporter] - The handle of the reporter.
 * @property {string[]} labels - The ticket's labels.
 * @property {number} [points] - The ticket's story points.
 * @property {string} [due] - The due date.
 * @property {string} [parent] - The code of the parent ticket.
 * @property {string} [sprint] - The code of the sprint the ticket is in.
 * @property {number} [rank] - The ticket's rank.
 * @property {string} [created] - When the ticket was created.
 * @property {string} [updated] - When the ticket was last updated.
 * @property {string} [resolved] - When the ticket was resolved.
 * @property {string} path - The ticket file's path.
 * @property {string} hash - The hash of the ticket file.
 * @property {string} [body] - The ticket file's text after the front matter.
 * @property {number} [comment_count] - The number of comments.
 * @property {number} [doc_count] - The number of documents.
 * @property {string} [cover] - The source of the first image in the body, as written there.
 * @property {string} [warning] - Set when the code could not be reserved on the git remote.
 */

/**
 * One link of a ticket: its own kinds blocks, relates and duplicates, or the inverses blocked-by, relates and
 * duplicated-by for a link another ticket holds. `title` is empty when the other ticket does not exist.
 *
 * @typedef {object} Link
 * @property {string} kind - The link's kind.
 * @property {string} code - The code of the other ticket.
 * @property {string} [title] - The other ticket's title.
 */

/**
 * One comment file. `id` is the file name after "comment-", without ".md".
 *
 * @typedef {object} Comment
 * @property {string} id - The comment's id.
 * @property {string} author - The handle of the author.
 * @property {string} created - When the comment was written.
 * @property {string} path - The comment file's path.
 * @property {string} body - The comment's text.
 * @property {string} hash - The hash of the comment's file, which an edit starts from.
 * @property {string} [edited] - When the comment was last edited.
 */

/**
 * A document in a ticket's folder other than the ticket file, such as its spec or plan.
 *
 * @typedef {object} DocFile
 * @property {string} kind - The document's kind.
 * @property {string} path - The document file's path.
 */

/**
 * A ticket with its links in both directions, its documents and its comments.
 *
 * @typedef {Ticket & { links: Link[], docs: DocFile[], comments: Comment[] }} Detail
 */

const ticketUrl = (code, rest = '') => `/api/v1/tickets/${encodeURIComponent(code)}${rest}`;

/**
 * Lists the tickets matching a query, without their bodies.
 *
 * @param {string} [q] - The search query, every ticket when omitted.
 * @param {boolean} [all] - Whether to take in the hidden columns.
 * @returns {Promise<Ticket[]>} The matching tickets.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or the query is invalid.
 */
export const listTickets = (q, all) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (all) params.set('all', '1');
  const qs = params.toString();
  return json(`/api/v1/tickets${qs ? `?${qs}` : ''}`);
};

/**
 * Fetches a ticket with its links, documents and comments.
 *
 * @param {string} code - The ticket's code.
 * @returns {Promise<Detail>} The ticket.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or the ticket does not exist.
 */
export const getTicket = (code) => json(ticketUrl(code));

/**
 * One field a history entry changed: its old and new value, or for the body the names of the sections that changed,
 * with an empty name for the text before the first heading.
 *
 * @typedef {object} HistoryChange
 * @property {string} field - The changed field.
 * @property {string | number | string[]} [from] - The value before.
 * @property {string | number | string[]} [to] - The value after.
 * @property {string[]} [sections] - The changed sections of the body.
 */

/**
 * One change of a ticket.
 *
 * @typedef {object} HistoryEntry
 * @property {string} at - When the change was recorded.
 * @property {string} [by] - The handle of the author, unless it is unknown.
 * @property {string} [via] - `web`, `cli` or `mcp`, unless the change was made outside Diskette.
 * @property {string} action - `create`, `edit`, `move`, `renumber` or `document`.
 * @property {string} [document] - The kind of the document a `document` entry added.
 * @property {HistoryChange[]} changes - The changed fields.
 */

/**
 * Fetches a ticket's history, oldest first.
 *
 * @param {string} code - The ticket's code.
 * @returns {Promise<HistoryEntry[]>} The entries.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or the ticket does not exist.
 */
export const getTicketHistory = (code) => json(ticketUrl(code, '/history'));

/**
 * Creates a ticket in the column the fields name, or the first one.
 *
 * @param {{ title: string, type?: string, priority?: string, assignee?: string, parent?: string, points?: number, sprint?: string, column?: string, key?: string, body?: string }} fields - The title and any of the other fields.
 * @returns {Promise<Ticket>} The new ticket.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the ticket.
 */
export const createTicket = (fields) => send('POST', '/api/v1/tickets', fields);

/**
 * Changes the fields of a ticket.
 *
 * @param {string} code - The ticket's code.
 * @param {{ title?: string, type?: string, priority?: string, assignee?: string, due?: string, parent?: string, sprint?: string, points?: number | null, labels?: string[], body?: string, position?: number }} fields - Only the fields to change, where a null points removes them, which may hold position, the 0-based place in the ticket's group after the change.
 * @param {string} expectedHash - The hash of the ticket file the change started from.
 * @param {boolean} [keepalive] - Whether the browser completes the request while the page goes away.
 * @returns {Promise<Ticket>} The changed ticket.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached, refuses the change, or the file changed since the hash, with `hash` and `content` set.
 */
export const editTicket = (code, fields, expectedHash, keepalive) =>
  send('PATCH', ticketUrl(code), { ...fields, ['expected_hash']: expectedHash }, keepalive);

/**
 * Moves a ticket to a column.
 *
 * @param {string} code - The ticket's code.
 * @param {string} column - The column to move to.
 * @param {number | null} [position] - The 0-based place among the column's tickets, or null to keep the ticket's rank.
 * @param {boolean} [keepalive] - Whether the browser completes the request while the page goes away.
 * @returns {Promise<Ticket>} The moved ticket.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the move.
 */
export const moveTicket = (code, column, position, keepalive) =>
  send('POST', ticketUrl(code, '/move'), position == null ? { column } : { column, position }, keepalive);

/**
 * Records a link on a ticket.
 *
 * @param {string} code - The ticket's code.
 * @param {string} kind - The link's kind.
 * @param {string} target - The code of the ticket to link to.
 * @returns {Promise<Ticket>} The ticket.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the link.
 */
export const linkTicket = (code, kind, target) => send('POST', ticketUrl(code, '/links'), { kind, target });

/**
 * Removes a link from a ticket.
 *
 * @param {string} code - The ticket's code.
 * @param {string} kind - The link's kind.
 * @param {string} target - The code of the linked ticket.
 * @returns {Promise<Ticket>} The ticket.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses to remove the link.
 */
export const unlinkTicket = (code, kind, target) => send('DELETE', ticketUrl(code, '/links'), { kind, target });

/**
 * Adds a comment to a ticket.
 *
 * @param {string} code - The ticket's code.
 * @param {string} text - The comment's Markdown.
 * @returns {Promise<Comment>} The new comment.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the comment.
 */
export const addComment = (code, text) => send('POST', ticketUrl(code, '/comments'), { text });

/**
 * Replaces a comment's text.
 *
 * @param {string} code - The ticket's code.
 * @param {string} id - The comment's id.
 * @param {string} text - The new Markdown.
 * @param {string} expectedHash - The hash of the comment's file the edit started from.
 * @returns {Promise<Comment>} The saved comment.
 * @throws {import('@/api/client.js').ApiError} With status 409 when the file changed since that hash.
 */
export const editComment = (code, id, text, expectedHash) =>
  send('PATCH', ticketUrl(code, `/comments/${encodeURIComponent(id)}`), { text, ['expected_hash']: expectedHash });

/**
 * Deletes a comment's file.
 *
 * @param {string} code - The ticket's code.
 * @param {string} id - The comment's id.
 * @returns {Promise<null>} Null, since the answer has no body.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the delete.
 */
export const deleteComment = (code, id) => send('DELETE', ticketUrl(code, `/comments/${encodeURIComponent(id)}`));

/**
 * Adds a document of a kind to a ticket's folder, or returns the one the ticket already has.
 *
 * @param {string} code - The ticket's code.
 * @param {string} kind - The document's kind.
 * @returns {Promise<DocFile>} The document.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the document.
 */
export const addDocument = (code, kind) => send('POST', ticketUrl(code, '/docs'), { kind });

/**
 * Archives a ticket.
 *
 * @param {string} code - The ticket's code.
 * @returns {Promise<Ticket>} The archived ticket.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses to archive the ticket.
 */
export const archiveTicket = (code) => send('DELETE', ticketUrl(code));

/**
 * Deletes a ticket's folder.
 *
 * @param {string} code - The ticket's code.
 * @returns {Promise<null>} Null, as the server answers with no body.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses to delete the ticket.
 */
export const deleteTicket = (code) => send('DELETE', ticketUrl(code, '?hard=1'));
