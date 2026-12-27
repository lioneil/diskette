import { send } from '@/api/client.js';

const images = (code) => `/api/v1/tickets/${encodeURIComponent(code)}/images`;

/**
 * Adds a file to a ticket's images.
 *
 * @param {string} code - The ticket's code.
 * @param {string} name - What the file is called, empty for a file with no name of its own.
 * @param {globalThis.Blob} file - The file.
 * @returns {Promise<{ name: string, path: string, markdown: string, comment_markdown: string }>} The name the file was
 *   given, its path, and the Markdown that shows it in the ticket file and in a comment.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the file.
 */
export const attachImage = (code, name, file) =>
  /** @type {Promise<{ name: string, path: string, markdown: string, comment_markdown: string }>} */ (
    send('POST', `${images(code)}?name=${encodeURIComponent(name)}`, file)
  );

/**
 * Removes one of a ticket's images, which the server refuses while a text of the ticket names it.
 *
 * @param {string} code - The ticket's code.
 * @param {string} name - The image's file name.
 * @param {boolean} [keepalive] - Whether the browser completes the request while the page goes away.
 * @returns {Promise<object | null>} Null once it is removed.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses.
 */
export const removeImage = (code, name, keepalive) =>
  send('DELETE', `${images(code)}/${encodeURIComponent(name)}`, undefined, keepalive);
