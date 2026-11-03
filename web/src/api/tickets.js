import { json, send } from '@/api/client.js';

const ticketUrl = (code, rest = '') => `/api/v1/tickets/${encodeURIComponent(code)}${rest}`;

export const listTickets = (q, all) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (all) params.set('all', '1');
  const qs = params.toString();
  return json(`/api/v1/tickets${qs ? `?${qs}` : ''}`);
};

export const getTicket = (code) => json(ticketUrl(code));

// fields holds title and any of type, priority, assignee, points, sprint, column and body.
export const createTicket = (fields) => send('POST', '/api/v1/tickets', fields);

// fields holds only the fields to change, and may hold position, the 0-based place in the ticket's group after the
// change. expectedHash is the hash the change started from.
export const editTicket = (code, fields, expectedHash, keepalive) =>
  send('PATCH', ticketUrl(code), { ...fields, ['expected_hash']: expectedHash }, keepalive);

// position is the 0-based place in the column's lane, or null to leave the order alone.
export const moveTicket = (code, column, position, keepalive) =>
  send('POST', ticketUrl(code, '/move'), position == null ? { column } : { column, position }, keepalive);

export const linkTicket = (code, kind, target) => send('POST', ticketUrl(code, '/links'), { kind, target });

export const unlinkTicket = (code, kind, target) => send('DELETE', ticketUrl(code, '/links'), { kind, target });

export const addDocument = (code, kind) => send('POST', ticketUrl(code, '/docs'), { kind });

export const archiveTicket = (code) => send('DELETE', ticketUrl(code));

export const deleteTicket = (code) => send('DELETE', ticketUrl(code, '?hard=1'));
