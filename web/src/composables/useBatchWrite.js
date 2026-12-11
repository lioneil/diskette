import { getTicket } from '@/api/tickets.js';
import { useTicketWrites } from '@/composables/useTicketWrites.js';

// The three fields another ticket's write changes without this ticket's writer having changed them.
const NEIGHBOR_FIELDS = new Set(['hash', 'rank', 'updated']);

// Whether two field values are equal, comparing lists by their items.
const same = (a, b) => {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => v === b[i]);
  return a === b;
};

// Whether the ticket the server has differs from the card only in the fields a neighbor's write changes. fresh holds
// the card fields of the server's ticket, each key present, so a field the card lacks reads as undefined and a field
// the server sets since shows as a difference.
const isUnchanged = (card, fresh) =>
  Object.keys(fresh)
    .filter((k) => !NEIGHBOR_FIELDS.has(k))
    .every((k) => same(card[k], fresh[k]));

/**
 * The write of one ticket in a batch, shared by the Planning page and the board.
 *
 * @returns {{
 *   write: (
 *     code: string,
 *     fields: object,
 *     outcome: { moved: string[], refused: { code: string, conflict?: boolean, message?: string }[] },
 *     options: {
 *       cardOf: (code: string) => object | undefined,
 *       onConflict: (code: string, fresh: object | null) => Promise<void> | void,
 *     },
 *   ) => Promise<object | null>,
 * }} The function that writes fields for one ticket and records the result in outcome. It sends the hash the card
 *   holds, and a 409 is retried once with the fresh hash when the ticket differs from the card only where an earlier
 *   write of the batch changed it. Another 409 calls onConflict with the code and the server's ticket (null when it
 *   could not be read) and refuses the ticket as a conflict. It resolves the saved ticket, or null when the server
 *   refused.
 */
export const useBatchWrite = () => {
  const { saveEdit, toCard } = useTicketWrites();

  const write = async (code, fields, outcome, { cardOf, onConflict }) => {
    let result = await saveEdit(code, fields, cardOf(code).hash, '');
    if (result.conflict) {
      const fresh = await getTicket(code).catch(() => null);
      const card = cardOf(code);
      if (fresh && card && isUnchanged(card, toCard(fresh))) result = await saveEdit(code, fields, fresh.hash, '');
      if (result.conflict) {
        await onConflict(code, fresh);
        outcome.refused.push({ code, conflict: true });
        return null;
      }
    }
    if (result.error) {
      outcome.refused.push({ code, message: result.error.message });
      return null;
    }
    outcome.moved.push(code);
    return result.saved;
  };

  return { write };
};
