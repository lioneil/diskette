import { json } from '@/api/client.js';

/**
 * A person or agent on the team. `kind` is "agent" for an agent and empty for a person.
 *
 * @typedef {object} Member
 * @property {string} handle - The member's handle.
 * @property {string} name - The member's name.
 * @property {string} [email] - The member's email.
 * @property {string} [kind] - "agent" for an agent, empty for a person.
 */

/**
 * The member this clone acts as. `source` is "set" when local.yml names it, "team" when a member's email or name
 * matches git's, "git" when the handle is made from git's user.email or user.name, "machine" when it is made from the
 * operating system login, and "as" when the process was given the handle to act as.
 *
 * @typedef {Member & { source: string }} Me
 */

/**
 * One workflow column as the web board shows it.
 *
 * @typedef {object} Column
 * @property {string} name - The column's name.
 * @property {boolean} resolved - Whether a ticket in the column counts as resolved.
 * @property {boolean} hidden - Whether the board hides the column.
 * @property {boolean} started - Whether a ticket in the column counts as work under way.
 */

/**
 * The project as the web board is told about it.
 *
 * @typedef {object} Meta
 * @property {string} name - The project's name.
 * @property {string} key - The default key, which a new ticket's code starts with unless another is picked.
 * @property {string[]} keys - The project's keys, in the order config.yml lists them, the default among them.
 * @property {string} dir - The project folder's absolute path, which the board joins to a ticket's path to copy it.
 * @property {Column[]} columns - The workflow columns.
 * @property {Member[]} team - The team's members.
 * @property {Me | null} me - The member this clone acts as, null when this clone has no handle.
 * @property {string[]} doc_kinds - The kinds of the documents the project's tickets have, which the board offers when adding one.
 * @property {boolean} sprints - Whether the project uses sprints: config.yml's sprints key, true when it is missing.
 * @property {boolean} can_write - Whether the board asking may change tickets.
 * @property {string} today - The server's date as YYYY-MM-DD, the day a sprint start fills in.
 * @property {string} [version] - The release version diskette --version prints, "dev" in a build without one, and missing from an older server.
 * @property {string} [newer_version] - The latest release when it is newer than the running one, empty when none is known, and missing from an older server.
 */

/**
 * Fetches the project's description.
 *
 * @returns {Promise<Meta>} The project's description.
 * @throws {import('@/api/client.js').ApiError} When the server cannot be reached or answers a status that is not ok.
 */
export const getMeta = () => json('/api/v1/meta');
