import { send } from '@/api/client.js';

/**
 * The project's settings the board can change.
 *
 * @typedef {object} Settings
 * @property {boolean} sprints - Whether the project uses sprints.
 */

/**
 * Changes the project's settings.
 *
 * @param {{ sprints?: boolean }} fields - Only the settings to change.
 * @returns {Promise<Settings>} The settings after the change.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or refuses the change.
 */
export const updateSettings = (fields) => send('PATCH', '/api/v1/settings', fields);
