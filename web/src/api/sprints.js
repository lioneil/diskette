import { json, send } from '@/api/client.js';

/**
 * A ticket in one of a sprint's lists. `at` is set on added and removed entries, and `to` on a moved entry whose
 * ticket went to another sprint.
 *
 * @typedef {object} SprintEntry
 * @property {string} code - The ticket's code.
 * @property {number} [points] - The ticket's points.
 * @property {string} [at] - When the ticket was added or removed.
 * @property {string} [to] - The sprint a moved ticket went to.
 */

/**
 * One sprint. `done_points` and `scope_points` are the done and total points: for a closed sprint from its completed
 * and moved lists, otherwise from the tickets in it now. `body` and `tickets` are filled by a show only. `hash` is the
 * hash of the sprint file, which an edit sends back as its expected hash.
 *
 * @typedef {object} Sprint
 * @property {string} code - The sprint's code.
 * @property {string} name - The sprint's name.
 * @property {string} state - The sprint's state.
 * @property {string} [start] - The start date.
 * @property {string} [end] - The end date.
 * @property {string} [closed] - The date the sprint was closed.
 * @property {string} [goal] - The sprint's goal.
 * @property {SprintEntry[]} committed - The tickets the sprint started with.
 * @property {SprintEntry[]} added - The tickets added after the start.
 * @property {SprintEntry[]} removed - The tickets removed after the start.
 * @property {SprintEntry[]} completed - The tickets completed.
 * @property {SprintEntry[]} moved - The tickets moved out unfinished.
 * @property {number} done_points - The points done.
 * @property {number} scope_points - The points in scope.
 * @property {string} path - The sprint file's path, relative to the project folder.
 * @property {string} hash - The hash of the sprint file.
 * @property {string} [body] - The sprint file's text after the front matter.
 * @property {import('@/api/tickets.js').Ticket[]} [tickets] - The tickets in the sprint.
 */

const sprintUrl = (code, rest = '') => `/api/v1/sprints/${encodeURIComponent(code)}${rest}`;

/**
 * Lists the sprints.
 *
 * @returns {Promise<Sprint[]>} The sprints.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or answers a status that is not ok.
 */
export const listSprints = () => json('/api/v1/sprints');

/**
 * Plans a sprint.
 *
 * @param {{ name: string, goal?: string, start?: string, end?: string }} fields - The name and any of goal, start and end, the dates as YYYY-MM-DD.
 * @returns {Promise<Sprint>} The new sprint.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the sprint.
 */
export const createSprint = (fields) => send('POST', '/api/v1/sprints', fields);

/**
 * Changes the fields of a sprint.
 *
 * @param {string} code - The sprint's code.
 * @param {{ name?: string, goal?: string, start?: string, end?: string }} fields - Only the fields to change.
 * @param {string} expectedHash - The hash of the sprint file the change started from.
 * @returns {Promise<Sprint>} The changed sprint.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached, refuses the change, or the file changed since the hash, with `hash` and `content` set.
 */
export const editSprint = (code, fields, expectedHash) =>
  send('PATCH', sprintUrl(code), { ...fields, ['expected_hash']: expectedHash });

/**
 * Makes a planned sprint active.
 *
 * @param {string} code - The sprint's code.
 * @returns {Promise<Sprint>} The started sprint.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses to start the sprint.
 */
export const startSprint = (code) => send('POST', sprintUrl(code, '/start'));

/**
 * Closes the active sprint.
 *
 * @param {string} code - The sprint's code, or `current` for the active sprint.
 * @returns {Promise<Sprint>} The closed sprint.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses to close the sprint.
 */
export const completeSprint = (code) => send('POST', sprintUrl(code, '/complete'));
