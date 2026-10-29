import { json } from '@/api/client.js';

export function listTickets(q, all) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (all) params.set('all', '1');
  const qs = params.toString();
  return json(`/api/v1/tickets${qs ? `?${qs}` : ''}`);
}

export const getTicket = (code) => json(`/api/v1/tickets/${encodeURIComponent(code)}`);
