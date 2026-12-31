import { effectScope, shallowRef, watch } from 'vue';
import { listTickets } from '@/api/tickets.js';
import { useDebounce } from '@/composables/useDebounce.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

/** @type {import('vue').ShallowRef<Map<string, string> | null>} Every ticket's title by its code, hidden columns too. */
const titles = shallowRef(null);
let latest = 0;
/** @type {Promise<void> | null} */
let pending = null;

// Only the latest request writes. A failed one keeps the list there was, and the next request asks again.
const fetchTitles = async () => {
  const mine = ++latest;
  try {
    const list = await listTickets(undefined, true);
    if (mine === latest) titles.value = new Map(list.map((ticket) => [ticket.code, ticket.title]));
  } catch {
    // Callers go on with the list there was.
  }
};

/** @type {import('vue').EffectScope | undefined} */
let scope;

/** Reloads the tickets when one changes on disk, and after a gap in the live events. */
const wire = () => {
  const { lastEvent, reloaded } = useLiveUpdates();
  const later = useDebounce(fetchTitles, 150);
  watch(lastEvent, () => later());
  watch(reloaded, () => fetchTitles());
};

// The watchers start with the first request, so until then a live event has nothing to bring up to date.
const load = () => {
  if (!scope) {
    scope = effectScope(true);
    scope.run(wire);
  }
  pending ??= fetchTitles().finally(() => {
    pending = null;
  });
};

/**
 * Every ticket's title by its code, shared by every caller. Once asked for, the list loads again when a ticket changes on
 * disk and after a gap in the live events.
 *
 * @returns {{
 *   titles: import('vue').ShallowRef<Map<string, string> | null>,
 *   load: () => void,
 * }} The titles, null until a request has answered, and the function that asks for them. Calls made while a request is
 *   out share it.
 */
export const useTicketTitles = () => ({ titles, load });
