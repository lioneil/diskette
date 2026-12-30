import { json, send } from '@/api/client.js';

/**
 * One page of the wiki without its text.
 *
 * @typedef {object} WikiPage
 * @property {string} path - The file's path under docs/wiki without .md, such as coding/vue/README.
 * @property {string} title - The page's title.
 * @property {string} updated - When the file last changed.
 * @property {boolean} reserved - Whether the name is one kept for the wiki's home page, sidebar or footer.
 */

// Each segment is encoded on its own, so a name holding a space, # or ? stays part of the path and its / stay.
const pageUrl = (path) => `/api/v1/wiki/pages/${path.split('/').map(encodeURIComponent).join('/')}`;

/**
 * Lists the wiki's pages.
 *
 * @returns {Promise<WikiPage[]>} The pages.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or answers a status that is not ok.
 */
export const listPages = () => json('/api/v1/wiki/pages');

/**
 * Fetches one page with its text.
 *
 * @param {string} path - The page's path, with / separators.
 * @returns {Promise<WikiPage & { hash: string, content: string }>} The page, its text and the hash of its file.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached, has no such page or does not allow the
 *   path.
 */
export const getPage = (path) => json(pageUrl(path));

/**
 * Writes a page: with no hash it creates the page, or writes back a removed one, and with the hash it was read with it
 * replaces it.
 *
 * @param {string} path - The page's path, with / separators.
 * @param {string} content - The page's whole text.
 * @param {string} [hash] - The hash of the file the text was read from, empty or left out for a page with no file.
 * @param {boolean} [isRestore] - Whether the page had a file that was removed, so its path is kept even if a new page
 *   could not have it.
 * @returns {Promise<WikiPage & { hash: string, content: string }>} The page as it was written.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the write. A conflict
 *   carries the file's hash and content, and an empty hash when the page is gone.
 */
export const writePage = (path, content, hash = '', isRestore = false) =>
  send('PUT', pageUrl(path), { content, ['expected_hash']: hash, ...(isRestore && { restore: true }) });

/**
 * Renames or moves a page, and rewrites the links to it.
 *
 * @param {string} from - The page's path, with / separators.
 * @param {string} to - The new path.
 * @returns {Promise<{
 *   from: string,
 *   page: WikiPage & { hash: string, content: string },
 *   links: number,
 *   updated: string[],
 *   failed: { path: string, error: string }[],
 *   retargeted: { path: string, link: string, opens: string }[],
 * }>} The old path, the page as it is now, the number of links rewritten, the files that were rewritten, those that
 *   could not be, and the links that now open another page or a ticket.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the rename.
 */
export const renamePage = (from, to) => send('POST', '/api/v1/wiki/rename', { from, to });

/**
 * Removes a page's file.
 *
 * @param {string} path - The page's path, with / separators.
 * @returns {Promise<null>} Once the page is removed.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the removal.
 */
export const deletePage = (path) => send('DELETE', pageUrl(path));
