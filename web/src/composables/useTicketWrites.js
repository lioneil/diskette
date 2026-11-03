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
import { useBoard } from '@/composables/useBoard.js';
import { useDropPosition } from '@/composables/useDropPosition.js';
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
  'order',
  'rank',
  'created',
  'updated',
  'resolved',
  'path',
  'hash',
];

// The kind the other ticket's file holds for a link the drawer shows as an inverse.
const HELD = { 'blocked-by': 'blocks', 'duplicated-by': 'duplicates' };

const { tickets, columns } = useBoard();
const { placeCard } = useDropPosition();
const { rowsFor } = usePlanningGroups();
const { planningRanks } = usePlanningRanks();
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
const without = (fields, ...keys) => Object.fromEntries(Object.entries(fields).filter(([k]) => !keys.includes(k)));

// The ranks an edit of the ticket code is about to write, by code, with undefined for a rank the edit clears. A
// position places the ticket among the rows of its sprint, or of the Backlog when it has no sprint and is not in a
// resolved column; a ticket outside a group's members keeps no rank. A sprint change with no position clears the rank.
const plannedRanks = (code, fields) => {
  const card = tickets.value.find((t) => t.code === code);
  if (!card) return {};
  const target = 'sprint' in fields ? fields.sprint : (card.sprint ?? '');
  if (typeof fields.position !== 'number') return target === (card.sprint ?? '') ? {} : { [code]: undefined };
  const resolved = columns.value.some((c) => c.name === card.column && c.resolved);
  if (target === '' && resolved) return { [code]: undefined };
  return planningRanks(rowsFor({ code: target || 'backlog' }), code, fields.position);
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

const fail = (e) => toast(e.message, 'warning');

// open is the ref of the ticket the drawer shows, or null where no ticket is open.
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
    patchCard(saved.code, pick(saved, CARD_KEYS));
    if (isOpen(saved.code)) open.value = { ...open.value, ...pick(saved, CARD_KEYS), body: saved.body };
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
  // goes on the success toast. Returns { saved }, { conflict } or { error }.
  const saveEdit = async (code, fields, hash, said, action) => {
    const ranks = plannedRanks(code, fields);
    const { [code]: mine, ...neighbors } = ranks;
    const card = patchCard(code, { ...without(fields, 'body', 'position'), ...(code in ranks && { rank: mine }) });
    const shown = patchOpen(code, without(fields, 'position'));
    const others = Object.entries(neighbors).map(([c, rank]) => [c, patchCard(c, { rank })]);
    try {
      const saved = await run(code, () => editTicket(code, fields, hash));
      settle(saved);
      toast(said, 'success', { action });
      return { saved };
    } catch (e) {
      if (card) patchCard(code, card);
      if (shown) patchOpen(code, shown);
      for (const [c, before] of others) if (before) patchCard(c, before);
      if (e.status === 409) return { conflict: e };
      fail(e);
      return { error: e };
    }
  };

  // Moves the card code to position in column's lane, or with a null position to the bottom of it. The card moves
  // at once and goes back when the server refuses. said is the toast on success: the empty string makes none, and the
  // default says where the card went.
  const move = async (code, column, position, keepalive = false, said = undefined) => {
    const card = tickets.value.find((t) => t.code === code);
    if (!card) return null;
    const from = { column: card.column, position: tickets.value.filter((t) => t.column === card.column).indexOf(card) };
    const resolvedLane = (name) => columns.value.find((c) => c.name === name)?.resolved === true;
    const hadResolved = 'resolved' in card;
    const was = card.resolved;
    tickets.value = placeCard(tickets.value, code, column, position ?? Infinity);
    if (resolvedLane(column) !== resolvedLane(from.column)) {
      const at = new Date().toISOString();
      tickets.value = tickets.value.map((t) => {
        if (t.code !== code) return t;
        return resolvedLane(column) ? { ...t, resolved: at } : without(t, 'resolved');
      });
    }
    const shown = patchOpen(code, { column });
    try {
      const saved = await run(code, () => moveTicket(code, column, position, keepalive));
      settle(saved);
      if (said !== '') {
        toast(said ?? (column === from.column ? `Moved ${code} within ${column}` : `Moved ${code} to ${column}`));
      }
      return saved;
    } catch (e) {
      tickets.value = placeCard(tickets.value, code, from.column, from.position).map((t) => {
        if (t.code !== code) return t;
        return hadResolved ? { ...t, resolved: was } : without(t, 'resolved');
      });
      if (shown) patchOpen(code, shown);
      fail(e);
      return null;
    }
  };

  // Creates a ticket from fields and puts its card at the bottom of its lane.
  const create = async (fields) => {
    try {
      const saved = await run('', () => createTicket(fields));
      tickets.value = [...tickets.value, pick(saved, CARD_KEYS)];
      toast(`Created ${saved.code}`);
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

  const archive = async (code) => {
    try {
      await run(code, () => archiveTicket(code));
      tickets.value = tickets.value.filter((t) => t.code !== code);
      toast(`Archived ${code}`);
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  };

  const remove = async (code) => {
    try {
      await run(code, () => deleteTicket(code));
      tickets.value = tickets.value.filter((t) => t.code !== code);
      toast(`Deleted ${code}`);
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  };

  return { preview, setFields, saveEdit, move, create, link, unlink, addDoc, archive, remove, isOwn };
};
