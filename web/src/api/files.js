import { request } from '@/api/client.js';

/**
 * Fetches a project file as text. The path is relative to the project folder.
 *
 * @param {string} path - The file's path, with / separators.
 * @returns {Promise<string>} The file's text.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or the file cannot be read.
 */
export const getFile = async (path) => {
  const url = `/files/${path.split('/').map(encodeURIComponent).join('/')}`;
  return (await request(url)).text();
};
