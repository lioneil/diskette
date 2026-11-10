import { onScopeDispose, watch } from 'vue';

// How long the arrow keys must be still before a stepped choice is saved, in milliseconds.
const STEP_WAIT = 600;

const VOWELS = ['a', 'e', 'i', 'o', 'u'];
const article = (word) => (VOWELS.includes(word[0]) ? 'an' : 'a');

const SAID = {
  type: (code, key) => `${code} is now ${article(key)} ${key}`,
  priority: (code, key) => `${code} priority set to ${key}`,
  assignee: (code, key) => (key ? `${code} assigned to ${key}` : `${code} unassigned`),
  sprint: (code, key) => (key ? `${code} added to ${key}` : `${code} taken out of its sprint`),
  parent: (code, key) => (key ? `${code} parent set to ${key}` : `${code} has no parent`),
};

/**
 * Provides the saves of a ticket's single-choice fields: a choice picked from a menu is saved at once, and a choice
 * stepped with the arrow keys shows at once and is saved once the keys have been still, so a run of presses makes one
 * write.
 *
 * @param {() => import('@/api/tickets.js').Detail} ticket - Returns the open ticket.
 * @param {ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>} writes - The store bound to
 *   the open ticket.
 * @returns {{
 *   pick: (field: string, key: string) => void,
 *   step: (field: string, key: string) => void,
 *   flushStep: () => void,
 * }} The function that saves a menu choice (pick(field, key)), the function that shows a stepped choice and saves it
 *   once the keys have been still for 600 ms, and the function that saves a stepped choice now.
 */
export const useFieldSave = (ticket, writes) => {
  const pick = (field, key) => {
    const t = ticket();
    if (key === (t[field] || '')) return;
    if (field === 'column') writes.move(t.code, key, null);
    else writes.setFields(t.code, { [field]: key }, SAID[field](t.code, key));
  };

  // queued is { code, field, from, key }: the ticket the steps were made on, so a switch to another ticket cannot send
  // them to it, the value it had, and the value chosen now.
  let queued = null;
  let timer = null;

  const flush = (keepalive) => {
    clearTimeout(timer);
    const q = queued;
    queued = null;
    if (!q) return;
    writes.preview(q.code, { [q.field]: q.from });
    if (q.key === (q.from || '')) return;
    if (q.field === 'column') writes.move(q.code, q.key, null, keepalive);
    else writes.setFields(q.code, { [q.field]: q.key }, SAID[q.field](q.code, q.key), keepalive);
  };

  const flushStep = () => flush(false);

  const step = (field, key) => {
    const t = ticket();
    if (queued && (queued.code !== t.code || queued.field !== field)) flushStep();
    queued ??= { code: t.code, field, from: t[field], key };
    queued.key = key;
    writes.preview(t.code, { [field]: key });
    clearTimeout(timer);
    timer = setTimeout(flushStep, STEP_WAIT);
  };

  // A live update or a save echo during the wait brings the server's value, so the stepped one is shown again and the
  // next press steps from it.
  watch(ticket, (t) => {
    if (queued && t.code === queued.code && t[queued.field] !== queued.key) {
      writes.preview(queued.code, { [queued.field]: queued.key });
    }
  });

  // Steps made on a ticket are sent once another ticket opens.
  watch(() => ticket().code, flushStep);

  // The page going away does not unmount the drawer, so a step still waiting is sent from here.
  const sendStep = () => flush(true);
  window.addEventListener('pagehide', sendStep);
  onScopeDispose(() => {
    window.removeEventListener('pagehide', sendStep);
    flushStep();
  });

  return { pick, step, flushStep };
};
