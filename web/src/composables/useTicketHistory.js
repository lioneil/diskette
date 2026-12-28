import { computed, inject, provide, ref, shallowRef, toValue, watch } from 'vue';
import { getTicketHistory } from '@/api/tickets.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

const KEY = Symbol('ticket-history');

/**
 * What the comments and history section shares with its tabs and its history list.
 *
 * @typedef {object} TicketHistory
 * @property {import('vue').ComputedRef<import('@/api/tickets.js').HistoryEntry[] | null>} entries - The entries, oldest
 *   first; null until they load.
 * @property {import('vue').Ref<import('@/api/client.js').ApiError | null>} error - The error that left the ticket with
 *   no entries to show.
 * @property {() => Promise<void>} load - Loads the entries again.
 */

/**
 * Shares the history of one ticket. Given a code, it loads that ticket's history, loads it again when the ticket
 * changes on disk or an entry is added or removed, and provides it to the components below; called with none, it returns
 * the one the enclosing section provided. A load that finishes after a newer one began is dropped, so following a link
 * quickly never shows the earlier ticket's entries.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} [code] - The ticket's code.
 * @param {() => globalThis.HTMLElement | null | undefined} [panel] - Returns the element that shows the history, which
 *   takes the focus when a load removes the focused Retry button.
 * @returns {TicketHistory} The ticket's history.
 */
export const useTicketHistory = (code, panel) => {
  if (code === undefined) return /** @type {TicketHistory} */ (inject(KEY));

  /** @type {import('vue').ShallowRef<{ code: string, entries: import('@/api/tickets.js').HistoryEntry[] } | null>} */
  const loaded = shallowRef(null);
  /** @type {import('vue').Ref<import('@/api/client.js').ApiError | null>} */
  const error = ref(null);
  let turn = 0;

  const entries = computed(() => (loaded.value?.code === toValue(code) ? loaded.value.entries : null));

  const load = async () => {
    const mine = ++turn;
    const asked = toValue(code);
    try {
      const list = await getTicketHistory(asked);
      if (mine !== turn) return;
      if (error.value && panel()?.contains(document.activeElement)) panel().focus({ preventScroll: true });
      loaded.value = { code: asked, entries: list };
      error.value = null;
    } catch (e) {
      // A failed refresh keeps the entries already on screen.
      if (mine === turn && !entries.value) error.value = e;
    }
  };

  watch(
    () => toValue(code),
    () => {
      error.value = null;
      load();
    },
    { immediate: true },
  );
  const { refreshed } = useLiveUpdates();
  watch(refreshed, () => load());

  const history = { entries, error, load };
  provide(KEY, history);

  return history;
};
