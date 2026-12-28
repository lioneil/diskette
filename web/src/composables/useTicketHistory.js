import { computed, ref, shallowRef, toValue, watch } from 'vue';
import { getTicketHistory } from '@/api/tickets.js';
import { useLiveUpdates } from '@/composables/useLiveUpdates.js';

/**
 * Provides the history of one ticket, loaded again whenever the ticket changes on disk. A load that finishes after a
 * newer one began is dropped, so following a link quickly never shows the earlier ticket's entries.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} code - The ticket's code.
 * @param {() => globalThis.HTMLElement | null | undefined} panel - Returns the element that shows the history, which
 *   takes the focus when a load removes the focused Retry button.
 * @returns {{
 *   entries: import('vue').ComputedRef<import('@/api/tickets.js').HistoryEntry[] | null>,
 *   error: import('vue').Ref<import('@/api/client.js').ApiError | null>,
 *   load: () => Promise<void>,
 * }} The entries, oldest first (null until they load), the error that left the ticket with no entries to show, and the
 *   function that loads them again.
 */
export const useTicketHistory = (code, panel) => {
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

  return { entries, error, load };
};
