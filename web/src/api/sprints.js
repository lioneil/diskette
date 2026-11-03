import { json, send } from '@/api/client.js';

const sprintUrl = (code, rest = '') => `/api/v1/sprints/${encodeURIComponent(code)}${rest}`;

export const listSprints = () => json('/api/v1/sprints');

// fields holds name and any of goal, start and end, the dates as YYYY-MM-DD.
export const createSprint = (fields) => send('POST', '/api/v1/sprints', fields);

// fields holds only the fields to change. expectedHash is the hash of the sprint file the change started from.
export const editSprint = (code, fields, expectedHash) =>
  send('PATCH', sprintUrl(code), { ...fields, ['expected_hash']: expectedHash });

export const startSprint = (code) => send('POST', sprintUrl(code, '/start'));

export const completeSprint = (code) => send('POST', sprintUrl(code, '/complete'));
