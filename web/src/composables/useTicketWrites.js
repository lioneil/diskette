import {
  addDocument,
  archiveTicket,
  createTicket,
  deleteTicket,
  editTicket,
  getTicket,
  linkTicket,
  moveTicket,
  unlinkTicket,
} from '@/api/tickets.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useEpicProgress } from '@/composables/useEpicProgress.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningRanks } from '@/composables/usePlanningRanks.js';
import { useToast } from '@/composables/useToast.js';

// Every change the board makes to a ticket. A field change shows on the card, and on the open ticket when there is
// one, as soon as it is chosen; when the server refuses it, the old value is shown again and a toast gives the
// reason.

// The fields a card holds, which a saved ticket replaces. A field the answer leaves out is one the change cleared.
const CARD_KEYS = [
  'code',
  'column',
  'title',
  'type',
  'priority',
  'assignee',
  'reporter',
  'labels',
  'points',
  'due',
  'parent',
  'sprint',
  'rank',
  'created',
  'updated',
  'resolved',
  'path',
  'hash',
];

// The kind the other ticket's file holds for a link the drawer shows as an inverse.
const HELD = { 'blocked-by': 'blocks', 'duplicated-by': 'duplicates' };

const { tickets, ordered, columns, columnTitle, isHidden } = useBoard();
const { columnOf } = useEpicProgress();
const { announce } = useAnnounce();
const { rowsFor } = usePlanningGroups();
const { viewRanks } = usePlanningRanks();
const { toast } = useToast();

// The hashes this board's own writes produced, so their echo on the event stream is not taken for a change on disk,
// and the last write waiting on each code.
const own = new Set();
const pending = new Map();

// Runs request for code once the write before it on code has been answered, so the server applies a ticket's writes
// in the order they were made, and keeps the hash of the ticket it returns as this board's own.
const run = async (code, request) => {
  const before = pending.get(code);
  const afterPrevious = async () => {
    await before.catch(() => {});
    return request();
  };
  const sent = before ? afterPrevious() : request();
  pending.set(code, sent);
  try {
    const saved = await sent;
    if (saved?.hash) own.add(saved.hash);
    return saved;
  } finally {
    if (pending.get(code) === sent) pending.delete(code);
  }
};

const pick = (from, keys) => Object.fromEntries(keys.map((k) => [k, from[k]]));

/**
 * Reduces a ticket to the fields a card holds, so a full ticket can be compared with a card.
 *
 * @param {import('@/api/tickets.js').Ticket} ticket - The ticket, which may hold more than a card does.
 * @returns {Partial<import('@/api/tickets.js').Ticket>} The card fields of the ticket, each key present and undefined
 *   when the ticket does not set it.
 */
const toCard = (ticket) => pick(ticket, CARD_KEYS);

/**
 * Copies an object without the named keys.
 *
 * @template {object} T
 * @template {keyof T} K
 * @param {T} fields - The object to copy.
 * @param {...K} keys - The keys to leave out.
 * @returns {Omit<T, K>} The copy.
 */
const without = (fields, ...keys) =>
  /** @type {Omit<T, K>} */ (
    Object.fromEntries(Object.entries(fields).filter(([k]) => !keys.includes(/** @type {K} */ (k))))
  );

// The ranks an edit of the ticket code is about to write, by code. A position places the ticket among the rows of its
// sprint, or of the Backlog when it has no sprint, between the neighbors it will have in the one order. A ticket outside
// a group's members keeps its rank, and so does a sprint change with no position.
const plannedRanks = (code, fields) => {
  const card = tickets.value.find((t) => t.code === code);
  if (!card || typeof fields.position !== 'number') return {};
  const target = 'sprint' in fields ? fields.sprint : (card.sprint ?? '');
  const resolved = columns.value.some((c) => c.name === card.column && c.resolved);
  if (target === '' && resolved) return {};
  const group = rowsFor({ code: target || 'backlog' }).map((t) => t.code);
  return viewRanks(ordered.value, group, code, fields.position);
};

// Copies fields onto the card code and returns what they were, or null when the board has no such card.
const patchCard = (code, fields) => {
  const i = tickets.value.findIndex((t) => t.code === code);
  if (i < 0) return null;
  const before = pick(tickets.value[i], Object.keys(fields));
  tickets.value = tickets.value.with(i, { ...tickets.value[i], ...fields });
  return before;
};

// Whether the event for code carrying hash is the echo of this board's own write, once the write on code settles.
const isOwn = async (code, hash) => {
  await pending.get(code)?.catch(() => {});
  return own.has(hash);
};

// Whether the column named name is one the project marks resolved.
const resolvedLaneOf = (name) => columns.value.find((c) => c.name === name)?.resolved === true;

const fail = (e) => toast(e.message, 'warning');

/**
 * Provides every change the board makes to a ticket. A field change shows on the card, and on the open ticket when
 * there is one, as soon as it is chosen; when the server refuses it, the old value is shown again and a toast gives the
 * reason.
 *
 * @param {import('vue').Ref<import('@/api/tickets.js').Detail | null>} [open] - The ref of the ticket the drawer shows;
 *   null when omitted, where no ticket is open.
 * @returns {{
 *   preview: (code: string, fields: object) => void,
 *   setFields: (code: string, fields: object, said: string, keepalive?: boolean) => Promise<import('@/api/tickets.js').Ticket | null>,
 *   saveEdit: (code: string, fields: object, hash: string, said: string, action?: { label: string, run: () => void }) => Promise<{ saved?: import('@/api/tickets.js').Ticket, conflict?: import('@/api/client.js').ApiError, error?: import('@/api/client.js').ApiError }>,
 *   move: (code: string, column: string, position: number | null, keepalive?: boolean, said?: string, options?: { isSilent?: boolean }) => Promise<import('@/api/tickets.js').Ticket | null | { error?: import('@/api/client.js').ApiError }>,
 *   create: (fields: object, message?: (saved: import('@/api/tickets.js').Ticket) => string) => Promise<import('@/api/tickets.js').Ticket | null>,
 *   link: (code: string, kind: string, target: string) => Promise<boolean>,
 *   unlink: (code: string, shownLink: import('@/api/tickets.js').Link) => Promise<boolean>,
 *   addDoc: (code: string, kind: string) => Promise<import('@/api/tickets.js').DocFile | null>,
 *   archive: (code: string, options?: { isSilent?: boolean }) => Promise<boolean | { error?: import('@/api/client.js').ApiError }>,
 *   remove: (code: string, options?: { isSilent?: boolean }) => Promise<boolean | { error?: import('@/api/client.js').ApiError }>,
 *   isOwn: (code: string, hash: string) => Promise<boolean>,
 *   toCard: (ticket: import('@/api/tickets.js').Ticket) => Partial<import('@/api/tickets.js').Ticket>,
 * }} The function that shows fields on the card and on the open ticket without saving them (showing the values the
 *   ticket had puts it back), the function that changes fields of a ticket with the hash held for it now (on a 409 it
 *   fetches the ticket and tries once more with the new hash, a keepalive write is completed by the browser even while
 *   the page goes away, and it resolves the saved ticket, or null when the server refused), the function that saves an
 *   edit that started from a hash (the title, the body, or a sprint and a position, with the ranks the server will
 *   write shown on the cards at once; a 409 is handed back for the user to choose what happens next and is neither
 *   retried nor shown as a toast; a toast action goes on the success toast; it resolves { saved }, { conflict } or {
 *   error }), the function that moves a card to a position in a lane, or with a null position into the column keeping
 *   its rank (the card and the neighbors whose ranks change show at once and go back when the server refuses, said is the
 *   toast on success, the empty string makes none, and the default says where the card went; the card's epic moves to the
 *   column its tickets give and is announced once the server accepts, and goes back when it refuses; with
 *   `{ isSilent: true }` a refusal makes no toast and resolves `{ error }`, after the same rollback), the function that
 *   creates a ticket from fields and puts its card at the bottom of its lane (the toast reads message(saved) when the
 *   caller gives one, else Created and the code, and a warning toast replaces it when the server could not reserve the
 *   code on the git remote), the functions that link two tickets,
 *   remove a link the drawer shows (a link the other ticket holds, shown as blocked-by or duplicated-by, is removed from
 *   that ticket's file) and add a document of a
 *   kind (each resolves whether it succeeded, or the document), the functions that archive and delete a ticket and
 *   resolve whether it was done (with `{ isSilent: true }` they make no toast and resolve `{}`, or `{ error }` when the
 *   server refused), and the function that resolves whether the event for a code carrying a hash is the
 *   echo of this board's own write, once the write on that code settles, and the function that reduces a ticket to the
 *   fields a card holds.
 */
export const useTicketWrites = (open = null) => {
  const isOpen = (code) => open?.value?.code === code;

  // Copies fields onto the open ticket when it is code, and returns what they were.
  const patchOpen = (code, fields) => {
    if (!isOpen(code)) return null;
    const before = pick(open.value, Object.keys(fields));
    open.value = { ...open.value, ...fields };
    return before;
  };

  // Puts a saved ticket on its card and on the open ticket, which keeps its links, documents and comments.
  const settle = (saved) => {
    patchCard(saved.code, toCard(saved));
    if (isOpen(saved.code)) open.value = { ...open.value, ...toCard(saved), body: saved.body };
  };

  // Fetches the open ticket again after a change to its links or documents, which a saved ticket does not hold. The
  // change is already saved, so a failed fetch leaves what is shown until the next live update.
  const reload = async (code) => {
    if (!isOpen(code)) return;
    try {
      open.value = await getTicket(code);
    } catch {
      // Nothing to undo: the write succeeded.
    }
  };

  // Shows fields on the card and on the open ticket without saving them. Showing the values the ticket had puts it back.
  const preview = (code, fields) => {
    patchCard(code, fields);
    patchOpen(code, fields);
  };

  // Changes fields of the ticket code with the hash held for it now. On a 409 it fetches the ticket and tries once
  // more with the new hash, so another writer's change to some other field never stops the user. A keepalive write is
  // completed by the browser even while the page goes away.
  const setFields = async (code, fields, said, keepalive = false) => {
    const hash = isOpen(code) ? open.value.hash : tickets.value.find((t) => t.code === code)?.hash;
    const card = patchCard(code, fields);
    const shown = patchOpen(code, fields);
    try {
      let saved;
      try {
        saved = await run(code, () => editTicket(code, fields, hash, keepalive));
      } catch (e) {
        if (e.status !== 409) throw e;
        const fresh = await getTicket(code);
        saved = await run(code, () => editTicket(code, fields, fresh.hash, keepalive));
      }
      settle(saved);
      toast(said);
      return saved;
    } catch (e) {
      if (card) patchCard(code, card);
      if (shown) patchOpen(code, shown);
      fail(e);
      return null;
    }
  };

  // Saves an edit that started from hash: the title, the body, or a sprint and a position. The ranks the server will
  // write show on the cards at once and go back with the rest when the edit is not saved. A 409 is handed back for the
  // user to choose what happens next, so it is neither retried nor shown as a toast. A toast action, { label, run },
  // goes on the success toast. The empty string makes no toast, on success or failure, so the caller reports. Returns
  // { saved }, { conflict } or { error }.
  const saveEdit = async (code, fields, hash, said, action) => {
    const ranks = plannedRanks(code, fields);
    const { [code]: mine, ...neighbors } = ranks;
    const card = patchCard(code, { ...without(fields, 'body', 'position'), ...(code in ranks && { rank: mine }) });
    const shown = patchOpen(code, without(fields, 'position'));
    const others = Object.entries(neighbors).map(([c, rank]) => [c, patchCard(c, { rank })]);
    try {
      const saved = await run(code, () => editTicket(code, fields, hash));
      settle(saved);
      if (said !== '') toast(said, 'success', { action });
      return { saved };
    } catch (e) {
      if (card) patchCard(code, card);
      if (shown) patchOpen(code, shown);
      for (const [c, before] of others) if (before) patchCard(c, before);
      if (e.status === 409) return { conflict: e };
      if (said !== '') fail(e);
      return { error: e };
    }
  };

  // Puts the card code in column, and stamps or clears its resolved time as the lane is or is not resolved.
  const stampResolved = (code, column) => {
    const at = new Date().toISOString();
    tickets.value = tickets.value.map((t) => {
      if (t.code !== code) return t;
      return resolvedLaneOf(column) ? { ...t, resolved: at } : without(t, 'resolved');
    });
  };

  // Moves the epic named by parent to the column its tickets now give, and returns what it was and where it went, or
  // null when the epic is not on the board, is in a hidden column or already is there.
  const followingEpic = (parent) => {
    const epic = tickets.value.find((t) => t.code === parent);
    if (!epic || isHidden(epic.column)) return null;
    const follows = columnOf(epic.code);
    if (!follows || follows === epic.column) return null;
    const was = { column: epic.column, hadResolved: 'resolved' in epic, resolved: epic.resolved };
    patchCard(epic.code, { column: follows });
    patchOpen(epic.code, { column: follows });
    if (resolvedLaneOf(follows) !== resolvedLaneOf(was.column)) stampResolved(epic.code, follows);
    return { code: epic.code, column: follows, was };
  };

  // Puts the epic back in the column and with the resolved time it had before followingEpic moved it.
  const restoreEpic = ({ code, was }) => {
    patchCard(code, { column: was.column });
    patchOpen(code, { column: was.column });
    tickets.value = tickets.value.map((t) => {
      if (t.code !== code) return t;
      return was.hadResolved ? { ...t, resolved: was.resolved } : without(t, 'resolved');
    });
  };

  // Moves the card code to position in column's lane, or with a null position into the column with the rank it has. The
  // card and the neighbors whose ranks change show at once, and go back when the server refuses. said is the toast on
  // success: the empty string makes none, and the default says where the card went. With isSilent a refusal makes no
  // toast and resolves { error }, after the same rollback.
  const move = async (code, column, position, keepalive = false, said = undefined, { isSilent = false } = {}) => {
    const card = tickets.value.find((t) => t.code === code);
    if (!card) return null;
    const from = { column: card.column };
    const hadResolved = 'resolved' in card;
    const was = card.resolved;
    const lane = ordered.value.filter((t) => t.column === column).map((t) => t.code);
    const ranks = typeof position === 'number' ? viewRanks(ordered.value, lane, code, position) : {};
    const { [code]: mine, ...neighbors } = ranks;
    const shownCard = patchCard(code, { column, ...(code in ranks && { rank: mine }) });
    const others = Object.entries(neighbors).map(([c, rank]) => [c, patchCard(c, { rank })]);
    if (resolvedLaneOf(column) !== resolvedLaneOf(from.column)) {
      stampResolved(code, column);
    }
    const shown = patchOpen(code, { column });
    const epic = followingEpic(card.parent);
    try {
      const saved = await run(code, () => moveTicket(code, column, position, keepalive));
      settle(saved);
      if (epic) announce(`${epic.code} moved to ${columnTitle(epic.column)}`);
      if (said !== '') {
        toast(said ?? (column === from.column ? `Moved ${code} within ${column}` : `Moved ${code} to ${column}`));
      }
      return saved;
    } catch (e) {
      patchCard(code, shownCard);
      for (const [c, before] of others) if (before) patchCard(c, before);
      tickets.value = tickets.value.map((t) => {
        if (t.code !== code) return t;
        return hadResolved ? { ...t, resolved: was } : without(t, 'resolved');
      });
      if (shown) patchOpen(code, shown);
      if (epic) restoreEpic(epic);
      if (isSilent) return { error: e };
      fail(e);
      return null;
    }
  };

  // Creates a ticket from fields and puts its card at the bottom of its lane; the toast is message(saved) when given,
  // and a warning toast replaces it when the server could not reserve the code.
  const create = async (fields, message) => {
    try {
      const saved = await run('', () => createTicket(fields));
      // CARD_KEYS lists every required field of a ticket.
      tickets.value = [...tickets.value, /** @type {import('@/api/tickets.js').Ticket} */ (pick(saved, CARD_KEYS))];
      if (saved.warning) {
        toast(
          `Created ${saved.code}, but its code isn't reserved on the remote, so a teammate's ticket may share it.`,
          'warning',
          { long: true },
        );
      } else {
        toast(message ? message(saved) : `Created ${saved.code}`);
      }
      return saved;
    } catch (e) {
      fail(e);
      return null;
    }
  };

  const link = async (code, kind, target) => {
    try {
      await run(code, () => linkTicket(code, kind, target));
    } catch (e) {
      fail(e);
      return false;
    }
    await reload(code);
    toast(`Linked ${code} to ${target}`);
    return true;
  };

  // Removes a link the drawer of code shows. A link the other ticket holds, shown here as blocked-by or
  // duplicated-by, is removed from that ticket's file.
  const unlink = async (code, shownLink) => {
    const held = HELD[shownLink.kind];
    const [from, kind, target] = held ? [shownLink.code, held, code] : [code, shownLink.kind, shownLink.code];
    try {
      await run(from, () => unlinkTicket(from, kind, target));
    } catch (e) {
      fail(e);
      return false;
    }
    await reload(code);
    toast(`Unlinked ${code} and ${shownLink.code}`);
    return true;
  };

  const addDoc = async (code, kind) => {
    let doc;
    try {
      doc = await run(code, () => addDocument(code, kind));
    } catch (e) {
      fail(e);
      return null;
    }
    await reload(code);
    toast(`Added a ${kind} to ${code}`);
    return doc;
  };

  const archive = async (code, { isSilent = false } = {}) => {
    try {
      await run(code, () => archiveTicket(code));
      tickets.value = tickets.value.filter((t) => t.code !== code);
      if (isSilent) return {};
      toast(`Archived ${code}`);
      return true;
    } catch (e) {
      if (isSilent) return { error: e };
      fail(e);
      return false;
    }
  };

  const remove = async (code, { isSilent = false } = {}) => {
    try {
      await run(code, () => deleteTicket(code));
      tickets.value = tickets.value.filter((t) => t.code !== code);
      if (isSilent) return {};
      toast(`Deleted ${code}`);
      return true;
    } catch (e) {
      if (isSilent) return { error: e };
      fail(e);
      return false;
    }
  };

  return { preview, setFields, saveEdit, move, create, link, unlink, addDoc, archive, remove, isOwn, toCard };
};
